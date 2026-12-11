import type { Lang, Profile, SavedResult } from './types'

const PROFILE_KEY = 'atp_profiles'
const ACTIVE_KEY = 'atp_active_profile'
const RESULT_KEY = 'atp_results'
const LANG_KEY = 'atp_lang'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or disabled: the app keeps working for the session.
  }
}

export function newId(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function loadProfiles(): Profile[] {
  return read<Profile[]>(PROFILE_KEY, [])
}

export function saveProfiles(profiles: Profile[]) {
  write(PROFILE_KEY, profiles)
}

export function loadActiveProfileId(): string | null {
  return read<string | null>(ACTIVE_KEY, null)
}

export function saveActiveProfileId(id: string | null) {
  write(ACTIVE_KEY, id)
}

export function loadResults(): SavedResult[] {
  return read<SavedResult[]>(RESULT_KEY, [])
}

export function saveResults(results: SavedResult[]) {
  write(RESULT_KEY, results)
}

export function loadLang(): Lang {
  return read<Lang>(LANG_KEY, 'fr')
}

export function saveLang(lang: Lang) {
  write(LANG_KEY, lang)
}
