export type Lang = 'fr' | 'en'

/** A string that may exist in both languages. */
export type Localized = string | { fr: string; en: string }

export interface TestItem {
  text: string
  textFr: string
  section?: string
  group?: string
}

export interface Band {
  /** Upper bound of the band (inclusive). */
  u: number
  labelFr?: string
  labelEn?: string
  tFr: string
  tEn: string
}

/** Either one set of options for every question, or one set per question. */
export type OptionSet = string[] | string[][]

export interface Test {
  id: string
  name: Localized
  family?: string
  subtitle?: string
  items: TestItem[]
  options: OptionSet
  optionsFr?: OptionSet
  /** Scoring key, one row per item. */
  values: number[][]
  max: number
  bands?: Band[]
  source?: string
  sub?: Localized
  cat: string
  desc: Localized
  what: Localized
  limit: Localized
  /** Legal / attribution notice shown on the test sheet. */
  credit?: Localized
  /** Copyrighted or permission-only test: reference sheet in public build, full items kept in local dev. */
  restricted?: boolean
  /**
   * Set to true once written permission / a public licence is obtained for a
   * restricted test: its items then stay interactive in the public build too.
   */
  publicAllowed?: boolean
  links: [string, string][]
}

export interface Category {
  id: string
  fr: string
  en: string
  descFr: string
  descEn: string
}

export interface LinkItem {
  label: string
  url: string
}

/** Short bilingual summary and further-reading links for a test. */
export interface TestSummary {
  summary: { fr: string; en: string }
  links: { fr: LinkItem[]; en: LinkItem[] }
}

export type Summaries = Record<string, TestSummary>

export interface SpectrumGuideType {
  code: string
  name: { fr: string; en: string }
  items: string
  average: string
  threshold: { fr: string; en: string }
  body: { fr: string; en: string }
}

export interface SpectrumGuideDegree {
  range: string
  label: { fr: string; en: string }
  body: { fr: string; en: string }
}

/** Explanation of Craig Malkin's Narcissism Spectrum Scale (NSS). */
export interface SpectrumGuide {
  title: { fr: string; en: string }
  intro: { fr: string; en: string }
  note: { fr: string; en: string }
  types: SpectrumGuideType[]
  degrees: SpectrumGuideDegree[]
}

/** [French text, English text] */
export type Meaning = [string, string]

/** Where and how to take a restricted test without reproducing its items. */
export interface OfficialLink extends LinkItem {
  kind: 'official-online' | 'official-pdf' | 'free-online' | 'free-pdf' | 'paid-info'
}

export interface TestOfficialLinks {
  fr: OfficialLink[]
  en: OfficialLink[]
  note?: { fr: string; en: string }
}

export type OfficialLinks = Record<string, TestOfficialLinks>

export type UiStrings = Record<string, Localized>

export interface Profile {
  id: string
  name: string
  note?: string
  createdAt: string
}

export interface SavedResult {
  id: string
  profileId: string
  testId: string
  score: number
  max: number
  bandLabelFr: string
  bandLabelEn: string
  /** Chosen option index for each question. */
  answers: number[]
  date: string
}
