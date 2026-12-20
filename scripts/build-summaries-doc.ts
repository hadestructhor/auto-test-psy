/**
 * Generates docs/test-summaries.md from the catalogue and the bilingual
 * summaries, further-reading links and NSS guide in src/data.
 *
 *   bun run docs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { categories, nssGuide, officialLinks, summaries, tests, txt } from '../src/lib/data.ts'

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
  '## Mentions et droits / Credits and permissions',
  '',
  '### Tests protégés : fiches de référence publiques / Restricted tests: public reference sheets',
  '',
  'Ces tests reproduisent des items protégés ou soumis à autorisation. Dans le build public (GitHub Pages), ils restent référencés en fiches de référence (description, résumé, mentions, liens officiels) mais **aucun item n\'est reproduit**. Le questionnaire interactif complet est disponible en local avec `bun dev` (et `VITE_SHOW_RESTRICTED_TESTS=true`). / These tests reproduce copyrighted or permission-only items. In the public build (GitHub Pages) they remain listed as reference sheets (description, summary, credits, official links) with **no items reproduced**. The full interactive questionnaire is available locally with `bun dev` (and `VITE_SHOW_RESTRICTED_TESTS=true`).',
  '',
  ...tests
    .filter((t) => t.restricted && !t.publicAllowed)
    .map((t) => {
      const o = officialLinks[t.id]
      const linkText = (lang: 'fr' | 'en') =>
        (o?.[lang] ?? []).map((l) => `[${l.label}](${l.url})`).join(' · ')
      return `- \`${t.id}\` — ${txt(t.name, 'fr')} : ${txt(t.credit, 'fr')}\n  - **Lien de test (FR) :** ${linkText('fr')}\n  - **Test link (EN):** ${linkText('en')}${
        o?.note ? `\n  - **Note :** ${o.note.fr} / ${o.note.en}` : ''
      }`
    }),
  '',
  '### Tests publics avec mention / Public tests with a credit notice',
  '',
  ...tests
    .filter((t) => t.credit && (!t.restricted || t.publicAllowed))
    .map((t) => `- \`${t.id}\` — ${txt(t.name, 'fr')} : ${txt(t.credit, 'fr')}`),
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
      `\`${test.id}\` · ${test.items.length ? `${test.items.length} items` : 'fiche / information sheet'}${
        test.restricted
          ? test.publicAllowed
            ? ' · **autorisé publiquement / cleared for public build**'
            : ' · **fiche de référence publique sans items / public reference sheet, no items**'
          : ''
      }`,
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
    if (test.credit) {
      push(`**Mentions (FR) —** ${txt(test.credit, 'fr')}`, '', `**Credits (EN) —** ${txt(test.credit, 'en')}`, '')
    }
    if (test.restricted && !test.publicAllowed) {
      const o = officialLinks[test.id]
      if (o) {
        push(
          '- **Passer le test (FR) :** ' +
            o.fr.map((l) => `[${l.label}](${l.url})`).join(' · '),
          '- **Take the test (EN):** ' +
            o.en.map((l) => `[${l.label}](${l.url})`).join(' · '),
          ...(o.note ? [`- **Note :** ${o.note.fr} / ${o.note.en}`] : []),
          '',
        )
      }
    }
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
