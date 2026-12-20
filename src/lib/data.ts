import categoriesJson from '@/data/categories.json'
import meaningsJson from '@/data/meanings.json'
import nssGuideJson from '@/data/nss-guide.json'
import officialLinksJson from '@/data/official-links.json'
import summariesJson from '@/data/summaries.json'
import testsJson from '@/data/tests.json'
import timeJson from '@/data/time.json'
import uiJson from '@/data/ui.json'
import type {
  Category,
  Lang,
  Localized,
  Meaning,
  OfficialLinks,
  SpectrumGuide,
  Summaries,
  Test,
  TestSummary,
  UiStrings,
} from './types'

export const tests = testsJson as unknown as Test[]
export const categories = categoriesJson as Category[]
export const time = timeJson as Record<string, string>
export const meanings = meaningsJson as unknown as Record<string, Meaning>
export const ui = uiJson as UiStrings
export const summaries = summariesJson as Summaries
export const nssGuide = nssGuideJson as SpectrumGuide
export const officialLinks = officialLinksJson as OfficialLinks

export function summaryFor(id: string): TestSummary | undefined {
  return summaries[id]
}

export const testsById = new Map(tests.map((t) => [t.id, t]))
export const categoriesById = new Map(categories.map((c) => [c.id, c]))

/** Resolve a possibly-bilingual value to the current language. */
export function txt(value: Localized | undefined, lang: Lang): string {
  if (value == null) return ''
  if (typeof value === 'string') return value
  return value[lang] || value.fr || value.en || ''
}

export function categoryName(id: string, lang: Lang): string {
  const c = categoriesById.get(id)
  if (!c) return id
  return lang === 'fr' ? c.fr : c.en
}

export function categoryDescription(id: string, lang: Lang): string {
  const c = categoriesById.get(id)
  if (!c) return ''
  return lang === 'fr' ? c.descFr : c.descEn
}

export function optionsFor(test: Test, index: number): string[] {
  const o = test.options
  return Array.isArray(o[0]) ? (o as string[][])[index] : (o as string[])
}

export function optionsFrFor(test: Test, index: number): string[] | undefined {
  const o = test.optionsFr
  if (!o) return undefined
  return Array.isArray(o[0]) ? (o as string[][])[index] : (o as string[])
}

export function optionsForLang(test: Test, index: number, lang: Lang): string[] {
  if (lang === 'fr') return optionsFrFor(test, index) ?? optionsFor(test, index)
  return optionsFor(test, index)
}

export function itemText(test: Test, index: number, lang: Lang): string {
  const item = test.items[index]
  if (!item) return ''
  return lang === 'fr' ? item.textFr || item.text : item.text
}

export function bandLabel(band: { labelFr?: string; labelEn?: string } | undefined, lang: Lang): string {
  if (!band) return ''
  return (lang === 'fr' ? band.labelFr : band.labelEn) ?? band.labelFr ?? band.labelEn ?? ''
}
