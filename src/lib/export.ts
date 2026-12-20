import { bandLabel, categoriesById, itemText, optionsFor, optionsFrFor, summaries, tests, testsById } from './data'
import type { Lang, LinkItem, SavedResult } from './types'

function stamp(): string {
  return new Date().toISOString().slice(0, 10)
}

export function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return ''
  const headers = Object.keys(rows[0])
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))]
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

/* ---------------------------------------------------------------- catalogue */

export interface CatalogQuestion {
  n: number
  section?: string
  group?: string
  question: { fr: string; en: string }
  options: { fr?: string[]; en?: string[] }
  scoring: number[]
}

export interface CatalogTest {
  id: string
  name: { fr: string; en: string }
  category: string
  itemCount: number
  max: number
  restricted: boolean
  credit: { fr: string; en: string } | null
  summary: { fr: string; en: string }
  furtherReading: { fr: LinkItem[]; en: LinkItem[] }
  links: [string, string][]
  questions: CatalogQuestion[]
}

export function catalog(): CatalogTest[] {
  return tests.map((test) => ({
    id: test.id,
    name: { fr: textOf(test.name, 'fr'), en: textOf(test.name, 'en') },
    category: test.cat,
    itemCount: test.items.length,
    max: test.max,
    restricted: test.restricted === true,
    credit: test.credit ? { fr: textOf(test.credit, 'fr'), en: textOf(test.credit, 'en') } : null,
    summary: summaries[test.id]?.summary ?? { fr: '', en: '' },
    furtherReading: summaries[test.id]?.links ?? { fr: [], en: [] },
    links: test.links,
    questions: test.items.map((item, i) => ({
      n: i + 1,
      section: item.section,
      group: item.group,
      question: { fr: itemText(test, i, 'fr'), en: itemText(test, i, 'en') },
      options: { fr: optionsFrFor(test, i) ?? optionsFor(test, i), en: optionsFor(test, i) },
      scoring: test.values[i] ?? [],
    })),
  }))
}

function textOf(v: string | { fr: string; en: string } | undefined, lang: Lang): string {
  if (!v) return ''
  return typeof v === 'string' ? v : v[lang] || v.fr || v.en || ''
}

export function exportCatalogJson() {
  download(`auto-test-psy-catalogue-${stamp()}.json`, JSON.stringify(catalog(), null, 2), 'application/json')
}

export function exportCatalogCsv() {
  const rows: Record<string, unknown>[] = []
  for (const test of catalog()) {
    const linkList = (items: LinkItem[]) => items.map((l) => `${l.label} <${l.url}>`).join(' | ')
    if (!test.questions.length) {
      rows.push({
        test_id: test.id,
        test_name_fr: test.name.fr,
        test_name_en: test.name.en,
        category: test.category,
        q: '',
        section: '',
        question_fr: '',
        question_en: '',
        options_fr: '',
        options_en: '',
        max: test.max,
        restricted: test.restricted,
        credit_fr: test.credit?.fr ?? '',
        credit_en: test.credit?.en ?? '',
        summary_fr: test.summary.fr,
        summary_en: test.summary.en,
        links_fr: linkList(test.furtherReading.fr),
        links_en: linkList(test.furtherReading.en),
      })
      continue
    }
    for (const q of test.questions) {
      rows.push({
        test_id: test.id,
        test_name_fr: test.name.fr,
        test_name_en: test.name.en,
        category: test.category,
        q: q.n,
        section: q.section ?? '',
        question_fr: q.question.fr,
        question_en: q.question.en,
        options_fr: (q.options.fr ?? []).join(' | '),
        options_en: (q.options.en ?? []).join(' | '),
        max: test.max,
        restricted: test.restricted,
        credit_fr: test.credit?.fr ?? '',
        credit_en: test.credit?.en ?? '',
        summary_fr: test.summary.fr,
        summary_en: test.summary.en,
        links_fr: linkList(test.furtherReading.fr),
        links_en: linkList(test.furtherReading.en),
      })
    }
  }
  download(`auto-test-psy-catalogue-${stamp()}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
}

/* ------------------------------------------------------------------ results */

export interface ResultRow {
  id: string
  date: string
  profile: string
  testId: string
  test: { fr: string; en: string }
  category: string
  score: number
  max: number
  band: { fr: string; en: string }
}

export function resultRows(results: SavedResult[], profileName: (id: string) => string): ResultRow[] {
  return results.map((r) => {
    const test = testsById.get(r.testId)
    return {
      id: r.id,
      date: r.date,
      profile: profileName(r.profileId),
      testId: r.testId,
      test: {
        fr: test ? textOf(test.name, 'fr') : r.testId,
        en: test ? textOf(test.name, 'en') : r.testId,
      },
      category: test?.cat ?? '',
      score: r.score,
      max: r.max,
      band: { fr: r.bandLabelFr, en: r.bandLabelEn },
    }
  })
}

/** Results only: no answers, no questions. */
export function exportResultsJson(results: SavedResult[], profileName: (id: string) => string) {
  download(`auto-test-psy-resultats-${stamp()}.json`, JSON.stringify(resultRows(results, profileName), null, 2), 'application/json')
}

export function exportResultsCsv(results: SavedResult[], profileName: (id: string) => string) {
  const rows = resultRows(results, profileName).map((r) => ({
    date: r.date,
    profile: r.profile,
    test_id: r.testId,
    test_fr: r.test.fr,
    test_en: r.test.en,
    category: r.category,
    score: r.score,
    max: r.max,
    band_fr: r.band.fr,
    band_en: r.band.en,
  }))
  download(`auto-test-psy-resultats-${stamp()}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
}

/** Questions + given answers + scores, per saved result. */
export function answerRows(results: SavedResult[], profileName: (id: string) => string) {
  return results.map((r) => {
    const test = testsById.get(r.testId)
    return {
      id: r.id,
      date: r.date,
      profile: profileName(r.profileId),
      testId: r.testId,
      test: {
        fr: test ? textOf(test.name, 'fr') : r.testId,
        en: test ? textOf(test.name, 'en') : r.testId,
      },
      score: r.score,
      max: r.max,
      band: { fr: r.bandLabelFr, en: r.bandLabelEn },
      answers: r.answers.map((choice, i) => {
        const opts = test ? optionsFor(test, i) : []
        const optsFr = test ? (optionsFrFor(test, i) ?? opts) : []
        return {
          n: i + 1,
          question: { fr: test ? itemText(test, i, 'fr') : '', en: test ? itemText(test, i, 'en') : '' },
          choice,
          answer: { fr: optsFr[choice] ?? '', en: opts[choice] ?? '' },
        }
      }),
    }
  })
}

export function exportAnswersJson(results: SavedResult[], profileName: (id: string) => string) {
  download(`auto-test-psy-questions-et-reponses-${stamp()}.json`, JSON.stringify(answerRows(results, profileName), null, 2), 'application/json')
}

export function exportAnswersCsv(results: SavedResult[], profileName: (id: string) => string) {
  const rows: Record<string, unknown>[] = []
  for (const r of answerRows(results, profileName)) {
    for (const a of r.answers) {
      rows.push({
        date: r.date,
        profile: r.profile,
        test_id: r.testId,
        test_fr: r.test.fr,
        test_en: r.test.en,
        score: r.score,
        max: r.max,
        band_fr: r.band.fr,
        band_en: r.band.en,
        q: a.n,
        question_fr: a.question.fr,
        question_en: a.question.en,
        answer_fr: a.answer.fr,
        answer_en: a.answer.en,
      })
    }
  }
  download(`auto-test-psy-questions-et-reponses-${stamp()}.csv`, toCsv(rows), 'text/csv;charset=utf-8')
}

/* --------------------------------------------------------------- helpers UI */

export function categoryLabel(id: string, lang: Lang): string {
  const c = categoriesById.get(id)
  return c ? (lang === 'fr' ? c.fr : c.en) : id
}

export function bandFor(score: number, bands: { u: number; labelFr?: string; labelEn?: string; tFr: string; tEn: string }[] | undefined, lang: Lang) {
  if (!bands?.length) return { label: '', text: '' }
  const band = bands.find((b) => score <= b.u) ?? bands[bands.length - 1]
  return { label: bandLabel(band, lang), text: lang === 'fr' ? band.tFr : band.tEn }
}

export { textOf }
