import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  loadActiveProfileId,
  loadLang,
  loadProfiles,
  loadResults,
  newId,
  saveActiveProfileId,
  saveLang,
  saveProfiles,
  saveResults,
} from './storage'
import { t as translate, type StringKey } from './strings'
import type { Lang, Profile, SavedResult } from './types'

interface AppContextValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: StringKey) => string
  profiles: Profile[]
  activeProfile: Profile | null
  activeProfileId: string | null
  setActiveProfile: (id: string) => void
  addProfile: (name: string, note?: string) => Profile
  updateProfile: (id: string, patch: Partial<Pick<Profile, 'name' | 'note'>>) => void
  deleteProfile: (id: string) => void
  results: SavedResult[]
  addResult: (input: Omit<SavedResult, 'id' | 'date' | 'profileId'> & { profileId?: string }) => SavedResult
  deleteResult: (id: string) => void
  deleteResults: (ids: string[]) => void
  importResults: (rows: SavedResult[]) => number
  applyBackup: (data: { profiles: Profile[]; results: SavedResult[] }) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function initialProfiles(): Profile[] {
  const saved = loadProfiles()
  if (saved.length) return saved
  const first: Profile = { id: newId(), name: 'Moi', createdAt: new Date().toISOString() }
  saveProfiles([first])
  return [first]
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang)
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles)
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => {
    const saved = loadActiveProfileId()
    const list = loadProfiles()
    return saved && list.some((p) => p.id === saved) ? saved : (list[0]?.id ?? null)
  })
  const [results, setResults] = useState<SavedResult[]>(loadResults)

  useEffect(() => saveProfiles(profiles), [profiles])
  useEffect(() => saveActiveProfileId(activeProfileId), [activeProfileId])
  useEffect(() => saveResults(results), [results])
  useEffect(() => saveLang(lang), [lang])

  const value = useMemo<AppContextValue>(() => {
    const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null
    return {
      lang,
      setLang: setLangState,
      t: (key) => translate(lang, key),
      profiles,
      activeProfile,
      activeProfileId,
      setActiveProfile: (id) => setActiveProfileId(id),
      addProfile: (name, note) => {
        const profile: Profile = { id: newId(), name: name.trim() || 'Moi', note, createdAt: new Date().toISOString() }
        setProfiles((prev) => [...prev, profile])
        setActiveProfileId(profile.id)
        return profile
      },
      updateProfile: (id, patch) =>
        setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p))),
      deleteProfile: (id) => {
        setProfiles((prev) => {
          const next = prev.filter((p) => p.id !== id)
          if (!next.length) {
            const fallback: Profile = { id: newId(), name: 'Moi', createdAt: new Date().toISOString() }
            setActiveProfileId(fallback.id)
            return [fallback]
          }
          if (activeProfileId === id) setActiveProfileId(next[0].id)
          return next
        })
        setResults((prev) => prev.filter((r) => r.profileId !== id))
      },
      results,
      addResult: (input) => {
        const result: SavedResult = {
          ...input,
          id: newId(),
          profileId: input.profileId ?? activeProfileId ?? profiles[0]?.id ?? '',
          date: new Date().toISOString(),
        }
        setResults((prev) => [result, ...prev])
        return result
      },
      deleteResult: (id) => setResults((prev) => prev.filter((r) => r.id !== id)),
      deleteResults: (ids) => setResults((prev) => prev.filter((r) => !ids.includes(r.id))),
      importResults: (rows) => {
        const valid = rows.filter(
          (r) => r && typeof r.testId === 'string' && typeof r.score === 'number' && Array.isArray(r.answers),
        )
        if (!valid.length) return 0
        const existingProfileIds = new Set(profiles.map((p) => p.id))
        const fallback = activeProfileId ?? profiles[0]?.id ?? ''
        const imported = valid.map((r) => ({
          ...r,
          id: newId(),
          profileId: existingProfileIds.has(r.profileId) ? r.profileId : fallback,
          date: r.date || new Date().toISOString(),
        }))
        setResults((prev) => [...imported, ...prev])
        return imported.length
      },
      applyBackup: (data) => {
        setProfiles(data.profiles)
        setResults(data.results)
        setActiveProfileId((current) =>
          current && data.profiles.some((p) => p.id === current) ? current : (data.profiles[0]?.id ?? null),
        )
      },
    }
  }, [lang, profiles, activeProfileId, results])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
