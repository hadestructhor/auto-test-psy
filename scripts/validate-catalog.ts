/**
 * Validates the embedded test catalogue.
 *
 *   bun run check
 *
 * Checks ids, categories, bilingual items, option/scoring-key alignment,
 * band ordering, metadata, links, and that every scored test produces a
 * finite score with a maximum answer key.
 */
import { categoriesById, meanings, tests, time } from '../src/lib/data.ts'
import { computeScore } from '../src/lib/scoring.ts'

const issues: string[] = []
const fail = (msg: string) => issues.push(msg)

const ids = new Set<string>()
for (const test of tests) {
  if (ids.has(test.id)) fail(`duplicate id: ${test.id}`)
  ids.add(test.id)
  if (!categoriesById.has(test.cat)) fail(`${test.id}: unknown category "${test.cat}"`)
  if (!time[test.id]) fail(`${test.id}: missing time`)
  if (!meanings[test.id]) fail(`${test.id}: missing meaning`)
  if (!Array.isArray(test.links)) fail(`${test.id}: links must be an array`)
  for (const [label, url] of test.links ?? []) {
    if (typeof label !== 'string' || !/^https?:\/\//.test(url)) fail(`${test.id}: bad link ${label} -> ${url}`)
  }
  for (const key of ['name', 'desc', 'what', 'limit'] as const) {
    const v = test[key] as string | { fr?: string; en?: string }
    if (!v) fail(`${test.id}: missing ${key}`)
    else if (typeof v === 'object' && (!v.fr || !v.en)) fail(`${test.id}: ${key} not bilingual`)
  }

  if (test.items.length === 0) continue

  if (test.values.length !== test.items.length) fail(`${test.id}: values rows != items`)
  if (!(test.max > 0)) fail(`${test.id}: max must be positive`)

  const perQuestion = Array.isArray(test.options[0])
  test.items.forEach((item, i) => {
    if (!item.text) fail(`${test.id} q${i + 1}: missing English text`)
    if (!item.textFr) fail(`${test.id} q${i + 1}: missing French text`)
    const opts = perQuestion ? test.options[i] : test.options
    if (!opts?.length) fail(`${test.id} q${i + 1}: no options`)
    if (test.values[i]?.length !== opts?.length) {
      fail(`${test.id} q${i + 1}: scoring key has ${test.values[i]?.length} values for ${opts?.length} options`)
    }
    if (test.optionsFr) {
      const fr = Array.isArray(test.optionsFr[0]) ? test.optionsFr[i] : test.optionsFr
      if (fr?.length !== opts?.length) fail(`${test.id} q${i + 1}: French options count differs`)
    }
  })

  if (test.bands) {
    for (let i = 1; i < test.bands.length; i++) {
      if (test.bands[i].u <= test.bands[i - 1].u) fail(`${test.id}: bands not strictly ascending`)
    }
    for (const band of test.bands) {
      if (!band.tFr || !band.tEn) fail(`${test.id}: band ${band.u} missing bilingual text`)
    }
  }

  // Best answer per item must yield a finite score and some explanation.
  const best = test.values.map((row) => row.indexOf(Math.max(...row)))
  try {
    const result = computeScore(test, best, 'fr')
    if (!Number.isFinite(result.score)) fail(`${test.id}: score not finite (${result.score})`)
    if (!result.detail) fail(`${test.id}: empty scoring detail`)
  } catch (error) {
    fail(`${test.id}: scoring threw ${(error as Error).message}`)
  }
}

if (issues.length) {
  console.error(`✗ ${issues.length} issue(s):`)
  for (const issue of issues) console.error('  - ' + issue)
  process.exit(1)
}
console.log(`✓ catalogue OK: ${tests.length} tests, ${categoriesById.size} categories`)
