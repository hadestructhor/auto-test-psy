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
  links: [string, string][]
}

export interface Category {
  id: string
  fr: string
  en: string
  descFr: string
  descEn: string
}

/** [French text, English text] */
export type Meaning = [string, string]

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
