import { testsById } from './data'
import { newId } from './storage'
import type { Profile, SavedResult } from './types'

export const BACKUP_FORMAT = 'auto-test-psy-backup'

export interface BackupFile {
  app: 'auto-test-psy'
  format: typeof BACKUP_FORMAT
  version: 1
  exportedAt: string
  profiles: Profile[]
  activeProfileId?: string | null
  results: SavedResult[]
}

export function buildBackup(
  profiles: Profile[],
  results: SavedResult[],
  activeProfileId?: string | null,
): BackupFile {
  return {
    app: 'auto-test-psy',
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    profiles: profiles.map((p) => ({ ...p })),
    activeProfileId: activeProfileId ?? null,
    results: results.map((r) => ({ ...r, answers: [...r.answers] })),
  }
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function asDate(value: unknown): string {
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) return new Date(parsed).toISOString()
  }
  return new Date().toISOString()
}

export function parseBackupText(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON')
  }
  if (!raw || typeof raw !== 'object') throw new Error('Invalid backup')
  const data = raw as Record<string, unknown>
  if (data.app !== 'auto-test-psy' || data.format !== BACKUP_FORMAT || data.version !== 1) {
    throw new Error('Not an auto-test-psy backup file (version 1)')
  }
  if (!Array.isArray(data.profiles) || !Array.isArray(data.results)) {
    throw new Error('Backup is missing profiles or results')
  }
  const profiles: Profile[] = []
  const usedProfileIds = new Set<string>()
  for (const item of data.profiles) {
    if (!item || typeof item !== 'object') continue
    const p = item as Record<string, unknown>
    let id = asString(p.id) ?? newId()
    while (usedProfileIds.has(id)) id = newId()
    usedProfileIds.add(id)
    const name = asString(p.name) ?? 'Profil importé'
    const profile: Profile = {
      id,
      name: name.slice(0, 80),
      createdAt: asDate(p.createdAt),
    }
    const note = asString(p.note)
    if (note) profile.note = note.slice(0, 500)
    profiles.push(profile)
  }
  const results: SavedResult[] = []
  for (const item of data.results) {
    if (!item || typeof item !== 'object') continue
    const r = item as Record<string, unknown>
    const testId = asString(r.testId)
    if (!testId || !testsById.has(testId)) continue
    const test = testsById.get(testId)!
    const score = typeof r.score === 'number' && Number.isFinite(r.score) ? Math.trunc(r.score) : NaN
    if (!Number.isFinite(score) || score < 0 || score > test.max) continue
    const profileId = asString(r.profileId) ?? ''
    const answers = Array.isArray(r.answers)
      ? r.answers.filter((a): a is number => typeof a === 'number' && Number.isFinite(a)).map((a) => Math.trunc(a))
      : []
    results.push({
      id: asString(r.id) ?? newId(),
      profileId,
      testId,
      score,
      max: test.max,
      bandLabelFr: typeof r.bandLabelFr === 'string' ? r.bandLabelFr : '',
      bandLabelEn: typeof r.bandLabelEn === 'string' ? r.bandLabelEn : '',
      answers,
      date: asDate(r.date),
    })
  }
  return {
    app: 'auto-test-psy',
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: asDate(data.exportedAt),
    profiles,
    activeProfileId: asString(data.activeProfileId),
    results,
  }
}

export function downloadBackup(backup: BackupFile) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `auto-test-psy-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export type ImportChoice =
  | { type: 'merge'; targetProfileId: string }
  | { type: 'new' }
  | { type: 'skip' }

export type Decisions = Record<string, ImportChoice>

function norm(name: string): string {
  return name.trim().toLocaleLowerCase()
}

/** Default choice per incoming profile: merge with same id/name, otherwise create. */
export function suggestDecisions(current: Profile[], backup: BackupFile): Decisions {
  const decisions: Decisions = {}
  for (const incoming of backup.profiles) {
    const byId = current.find((p) => p.id === incoming.id)
    if (byId) {
      decisions[incoming.id] = { type: 'merge', targetProfileId: byId.id }
      continue
    }
    const byName = current.find((p) => norm(p.name) === norm(incoming.name))
    if (byName) {
      decisions[incoming.id] = { type: 'merge', targetProfileId: byName.id }
    } else {
      decisions[incoming.id] = { type: 'new' }
    }
  }
  return decisions
}

function uniqueName(base: string, taken: Set<string>): string {
  if (!taken.has(norm(base))) return base
  let n = 2
  while (taken.has(norm(`${base} (${n})`))) n++
  return `${base} (${n})`
}

export interface MergeSummary {
  profiles: Profile[]
  results: SavedResult[]
  addedProfiles: number
  addedResults: number
  skippedProfiles: number
  skippedResults: number
}

export function mergeBackup(
  currentProfiles: Profile[],
  currentResults: SavedResult[],
  backup: BackupFile,
  decisions: Decisions,
): MergeSummary {
  const profiles = currentProfiles.map((p) => ({ ...p }))
  const results = currentResults.map((r) => ({ ...r, answers: [...r.answers] }))
  const profileIdMap = new Map<string, string | null>()
  const takenNames = new Set(profiles.map((p) => norm(p.name)))
  let addedProfiles = 0
  let skippedProfiles = 0

  for (const incoming of backup.profiles) {
    const decision = decisions[incoming.id] ?? { type: 'new' as const }
    if (decision.type === 'skip') {
      profileIdMap.set(incoming.id, null)
      skippedProfiles++
      continue
    }
    if (decision.type === 'merge') {
      const target = profiles.find((p) => p.id === decision.targetProfileId)
      if (target) {
        profileIdMap.set(incoming.id, target.id)
        continue
      }
    }
    const name = uniqueName(incoming.name, takenNames)
    takenNames.add(norm(name))
    const created: Profile = { ...incoming, id: newId(), name }
    profiles.push(created)
    profileIdMap.set(incoming.id, created.id)
    addedProfiles++
  }

  const existingIds = new Set(results.map((r) => r.id))
  const existingKeys = new Set(
    results.map((r) => `${r.profileId}|${r.testId}|${r.score}|${r.date}`),
  )
  let addedResults = 0
  let skippedResults = 0

  for (const incoming of backup.results) {
    const mappedProfileId = profileIdMap.get(incoming.profileId) ?? null
    if (!mappedProfileId) {
      skippedResults++
      continue
    }
    if (!testsById.has(incoming.testId)) {
      skippedResults++
      continue
    }
    const key = `${mappedProfileId}|${incoming.testId}|${incoming.score}|${incoming.date}`
    if (existingIds.has(incoming.id) || existingKeys.has(key)) {
      skippedResults++
      continue
    }
    const id = existingIds.has(incoming.id) ? newId() : incoming.id
    existingIds.add(id)
    existingKeys.add(key)
    results.push({ ...incoming, id, profileId: mappedProfileId, answers: [...incoming.answers] })
    addedResults++
  }

  return { profiles, results, addedProfiles, addedResults, skippedProfiles, skippedResults }
}
