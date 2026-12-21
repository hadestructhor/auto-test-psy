/**
 * Validates the embedded test catalogue.
 *
 *   bun run check
 *
 * Checks ids, categories, bilingual items, option/scoring-key alignment,
 * band ordering, metadata, links, and that every scored test produces a
 * finite score with a maximum answer key.
 */
import { categoriesById, meanings, nssGuide, officialLinks, summaries, tests, time, ui } from '../src/lib/data.ts'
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

  const summary = summaries[test.id]
  if (!summary) fail(`${test.id}: missing summary`)
  else {
    if (!summary.summary?.fr?.trim() || !summary.summary?.en?.trim()) {
      fail(`${test.id}: summary must be bilingual`)
    }
    for (const lang of ['fr', 'en'] as const) {
      const links = summary.links?.[lang]
      if (!Array.isArray(links) || links.length === 0) {
        fail(`${test.id}: no ${lang} further-reading link`)
      } else {
        for (const link of links) {
          if (!link.label?.trim()) fail(`${test.id}: empty ${lang} link label`)
          if (!/^https?:\/\//.test(link.url ?? '')) fail(`${test.id}: bad ${lang} link ${link.url}`)
        }
      }
    }
  }

  if (!Array.isArray(test.links)) fail(`${test.id}: links must be an array`)
  for (const [label, url] of test.links ?? []) {
    if (typeof label !== 'string' || !/^https?:\/\//.test(url)) fail(`${test.id}: bad link ${label} -> ${url}`)
  }
  for (const key of ['name', 'desc', 'what', 'limit'] as const) {
    const v = test[key] as string | { fr?: string; en?: string }
    if (!v) fail(`${test.id}: missing ${key}`)
    else if (typeof v === 'object' && (!v.fr || !v.en)) fail(`${test.id}: ${key} not bilingual`)
  }
  if (test.credit) {
    if (typeof test.credit === 'object' && (!test.credit.fr || !test.credit.en)) {
      fail(`${test.id}: credit not bilingual`)
    }
  }
  if (test.publicAllowed && !test.restricted) {
    fail(`${test.id}: publicAllowed only applies to restricted tests`)
  }
  if (test.restricted) {
    if (test.items.length === 0) fail(`${test.id}: info-only sheets should not be restricted`)
    if (!test.credit) fail(`${test.id}: restricted test needs a credit/permission notice`)
  }
  if (test.restricted && !test.publicAllowed) {
    const links = officialLinks[test.id]
    if (!links) fail(`${test.id}: reference sheet needs official FR/EN links`)
    else {
      for (const lang of ['fr', 'en'] as const) {
        const list = links[lang]
        if (!Array.isArray(list) || list.length === 0) {
          fail(`${test.id}: no ${lang} official test link`)
        } else {
          for (const link of list) {
            if (!link.label?.trim()) fail(`${test.id}: empty ${lang} official link label`)
            if (!/^https?:\/\//.test(link.url ?? '')) fail(`${test.id}: bad ${lang} official link ${link.url}`)
            if (!['official-online', 'official-pdf', 'free-online', 'free-pdf', 'paid-info'].includes(link.kind)) {
              fail(`${test.id}: bad ${lang} official link kind ${link.kind}`)
            }
          }
        }
      }
      if (links.note && (!links.note.fr?.trim() || !links.note.en?.trim())) {
        fail(`${test.id}: official-links note must be bilingual`)
      }
    }
  }
  if (test.items.length > 0 && !test.credit) {
    const rights = JSON.stringify({ limit: test.limit, desc: test.desc, source: test.source ?? '' })
    if (/©|retirez|remove before|not licensed|reproduction (autorisée|interdite)/i.test(rights)) {
      fail(`${test.id}: copyright notice found but no credit field`)
    }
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

const legacyCopy =
  /auto-test\.html|plus haut dans cette page|déjà présent|disponibilités et tarifs|tarifs des professionnels|page non médicale/i
for (const test of tests) {
  for (const key of ['desc', 'what', 'limit', 'credit', 'sub'] as const) {
    const value = test[key]
    if (value && legacyCopy.test(JSON.stringify(value))) fail(`${test.id}: legacy page copy in ${key}`)
  }
  const summary = summaries[test.id]?.summary
  if (summary && legacyCopy.test(JSON.stringify(summary))) fail(`${test.id}: legacy page copy in summary`)
}
if (legacyCopy.test(JSON.stringify(ui))) fail('legacy page copy in ui.json')

for (const id of Object.keys(summaries)) {
  if (!ids.has(id)) fail(`summary for unknown test id: ${id}`)
}
for (const id of Object.keys(officialLinks)) {
  if (!ids.has(id)) fail(`official links for unknown test id: ${id}`)
  const test = tests.find((t) => t.id === id)
  if (test && !test.restricted) fail(`${id}: official links are only used for restricted tests`)
}
if (!nssGuide?.types?.length || !nssGuide?.degrees?.length) fail('nss guide is incomplete')

if (issues.length) {
  console.error(`✗ ${issues.length} issue(s):`)
  for (const issue of issues) console.error('  - ' + issue)
  process.exit(1)
}
const restricted = tests.filter((t) => t.restricted)
const cleared = restricted.filter((t) => t.publicAllowed)
const interactive = tests.filter((t) => (t.restricted ? t.publicAllowed : t.items.length > 0))
const infoSheets = tests.filter((t) => t.items.length === 0 && !t.restricted)
console.log(
  `✓ catalogue OK: ${tests.length} tests (${restricted.length} restricted: ${cleared.length} authorized public, ${restricted.length - cleared.length} reference sheets; ${interactive.length} public interactive; ${infoSheets.length} info sheets), ${categoriesById.size} categories, ${Object.keys(summaries).length} summaries`,
)
