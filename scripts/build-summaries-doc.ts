/**
 * Generates docs/test-summaries.md from the catalogue and the bilingual
 * summaries, further-reading links and NSS guide in src/data.
 *
 *   bun run docs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { categories, nssGuide, summaries, tests, txt } from '../src/lib/data.ts'

const lines: string[] = []
const push = (...s: string[]) => lines.push(...s)

push(
  '# Résumés des 90 auto-tests / Summaries of the 90 self-tests',
  '',
  '> Document généré depuis `src/data/summaries.json` et `src/data/nss-guide.json` par `bun run docs`.',
  '> Les résumés sont éducatifs et ne constituent pas un diagnostic. / Educational summaries, not a diagnosis.',
  '',
  `**${tests.length} tests** · **${categories.length} thèmes** · résumé FR/EN et liens « pour aller plus loin » dans chaque langue.`,
  '',
  '## Le spectre narcissique de Craig Malkin (NSS) / Craig Malkin\'s narcissism spectrum',
  '',
  `**${txt(nssGuide.title, 'fr')}** — ${txt(nssGuide.intro, 'fr')}`,
  '',
  `**${txt(nssGuide.title, 'en')}** — ${txt(nssGuide.intro, 'en')}`,
  '',
  '### Les trois types / The three types',
  '',
  '| Code | Type (FR) | Type (EN) | Items | Moyenne / Mean | Repère FR | Repère EN |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...nssGuide.types.map(
    (t) =>
      `| **${t.code}** | ${t.name.fr} | ${t.name.en} | ${t.items} | ${t.average} | ${t.threshold.fr} | ${t.threshold.en} |`,
  ),
  '',
  ...nssGuide.types.flatMap((t) => [
    `#### ${t.code} — ${t.name.fr} / ${t.name.en}`,
    '',
    `- **FR :** ${t.body.fr}`,
    `- **EN :** ${t.body.en}`,
    '',
  ]),
  '### Les degrés du spectre (0–10) / Spectrum degrees (0–10)',
  '',
  '| Degré / Degree | FR | EN |',
  '| --- | --- | --- |',
  ...nssGuide.degrees.map((d) => `| ${d.range} · ${d.label.fr} / ${d.label.en} | ${d.body.fr} | ${d.body.en} |`),
  '',
  `> ${nssGuide.note.fr}`,
  '',
  `> ${nssGuide.note.en}`,
  '',
  '---',
  '',
  '## Mentions copyright et permissions / Copyright and permission notes',
  '',
  'Ces tests reproduisent des items dont la fiche signale une protection ou une condition d\'usage.',
  'À vérifier avant toute diffusion publique du dépôt ou du site. / These tests reproduce items whose entry notes copyright or usage conditions. Review before any public release.',
  '',
  ...tests
    .filter(
      (t) =>
        t.items.length > 0 &&
        /retirez|publication publique|public release|remove them|remove the items|autorisation|permission|reproduction|non commercial|non-commercial|usage non commercial|usage gratuit|copyright|©/i.test(
          `${txt(t.limit, 'fr')} ${txt(t.limit, 'en')}`,
        ),
    )
    .map((t) => `- \`${t.id}\` — ${txt(t.name, 'fr')} : ${txt(t.limit, 'fr')}`),
  '',
  '---',
  '',
  '## Tous les tests / All tests',
  '',
)

for (const category of categories) {
  const inCat = tests.filter((t) => t.cat === category.id)
  if (!inCat.length) continue
  push(`### ${category.fr} / ${category.en}`, '')
  for (const test of inCat) {
    const s = summaries[test.id]
    push(
      `#### ${txt(test.name, 'fr')} / ${txt(test.name, 'en')}`,
      '',
      `\`${test.id}\` · ${test.items.length ? `${test.items.length} items` : 'fiche / information sheet'}`,
      '',
      `**FR —** ${s?.summary.fr ?? ''}`,
      '',
      `**EN —** ${s?.summary.en ?? ''}`,
      '',
      `**Limite (FR) —** ${txt(test.limit, 'fr')}`,
      '',
      `**Limit (EN) —** ${txt(test.limit, 'en')}`,
      '',
    )
    if (s) {
      push(
        '- **Pour aller plus loin (FR) :** ' +
          s.links.fr.map((l) => `[${l.label}](${l.url})`).join(' · '),
        '- **Further reading (EN):** ' +
          s.links.en.map((l) => `[${l.label}](${l.url})`).join(' · '),
        '',
      )
    }
  }
}

mkdirSync(new URL('../docs', import.meta.url), { recursive: true })
writeFileSync(new URL('../docs/test-summaries.md', import.meta.url), lines.join('\n'))
console.log(`✓ wrote docs/test-summaries.md (${tests.length} tests)`)
