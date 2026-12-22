/**
 * Generates docs/test-summaries.md from the catalogue, English summaries,
 * further-reading links and the NSS guide in src/data.
 *
 *   bun run docs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { categories, nssGuide, officialLinks, summaries, tests, txt } from '../src/lib/data.ts'

const lines: string[] = []
const push = (...s: string[]) => lines.push(...s)

push(
  '# Summaries of the 90 self-tests',
  '',
  '> Generated from `src/data/summaries.json` and `src/data/nss-guide.json` by `bun run docs`.',
  '> Educational summaries, not a diagnosis.',
  '',
  `**${tests.length} tests** · **${categories.length} themes** · English summaries and further-reading links.`,
  '',
  '## Craig Malkin\'s narcissism spectrum',
  '',
  `**${txt(nssGuide.title, 'en')}** — ${txt(nssGuide.intro, 'en')}`,
  '',
  '### The three types',
  '',
  '| Code | Type | Items | Mean | Threshold |',
  '| --- | --- | --- | --- | --- |',
  ...nssGuide.types.map(
    (t) => `| **${t.code}** | ${t.name.en} | ${t.items} | ${t.average} | ${t.threshold.en} |`,
  ),
  '',
  ...nssGuide.types.flatMap((t) => [
    `#### ${t.code} — ${t.name.en}`,
    '',
    t.body.en,
    '',
  ]),
  '### Spectrum degrees (0–10)',
  '',
  '| Degree | Meaning |',
  '| --- | --- |',
  ...nssGuide.degrees.map((d) => `| ${d.range} · ${d.label.en} | ${d.body.en} |`),
  '',
  `> ${nssGuide.note.en}`,
  '',
  '---',
  '',
  '## Credits and permissions',
  '',
  '### Restricted tests: public reference sheets',
  '',
  'These tests reproduce copyrighted or permission-only items. In the public build (GitHub Pages), they remain listed as reference sheets (description, summary, credits, official links) with **no items reproduced**. The full interactive questionnaire is available locally with `bun dev` (and `VITE_SHOW_RESTRICTED_TESTS=true`).',
  '',
  ...tests
    .filter((t) => t.restricted && !t.publicAllowed)
    .map((t) => {
      const o = officialLinks[t.id]
      const linkText = (o?.en ?? []).map((l) => `[${l.label}](${l.url})`).join(' · ')
      return `- \`${t.id}\` — ${txt(t.name, 'en')}: ${txt(t.credit, 'en')}\n  - **Test link:** ${linkText}${
        o?.note ? `\n  - **Note:** ${o.note.en}` : ''
      }`
    }),
  '',
  '### Public tests with a credit notice',
  '',
  ...tests
    .filter((t) => t.credit && (!t.restricted || t.publicAllowed))
    .map((t) => `- \`${t.id}\` — ${txt(t.name, 'en')}: ${txt(t.credit, 'en')}`),
  '',
  '---',
  '',
  '## All tests',
  '',
)

for (const category of categories) {
  const inCat = tests.filter((t) => t.cat === category.id)
  if (!inCat.length) continue
  push(`### ${category.en}`, '')
  for (const test of inCat) {
    const s = summaries[test.id]
    push(
      `#### ${txt(test.name, 'en')}`,
      '',
      `\`${test.id}\` · ${test.items.length ? `${test.items.length} items` : 'information sheet'}${
        test.restricted
          ? test.publicAllowed
            ? ' · **cleared for public build**'
            : ' · **public reference sheet, no items**'
          : ''
      }`,
      '',
      `**Summary —** ${s?.summary.en ?? ''}`,
      '',
      `**Limit —** ${txt(test.limit, 'en')}`,
      '',
    )
    if (test.credit) {
      push(`**Credits —** ${txt(test.credit, 'en')}`, '')
    }
    if (test.restricted && !test.publicAllowed) {
      const o = officialLinks[test.id]
      if (o) {
        push(
          '- **Take the test:** ' +
            o.en.map((l) => `[${l.label}](${l.url})`).join(' · '),
          ...(o.note ? [`- **Note:** ${o.note.en}`] : []),
          '',
        )
      }
    }
    if (s) {
      push(
        '- **Further reading:** ' +
          s.links.en.map((l) => `[${l.label}](${l.url})`).join(' · '),
        '',
      )
    }
  }
}

mkdirSync(new URL('../docs', import.meta.url), { recursive: true })
writeFileSync(new URL('../docs/test-summaries.md', import.meta.url), lines.join('\n'))
console.log(`✓ wrote docs/test-summaries.md (${tests.length} tests)`)
