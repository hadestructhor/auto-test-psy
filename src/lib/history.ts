import type { SavedResult } from './types'

export function byNewest(a: Pick<SavedResult, 'date'>, b: Pick<SavedResult, 'date'>): number {
  return Date.parse(b.date) - Date.parse(a.date)
}

/** Latest saved result for each test, newest tests first. */
export function latestPerTest(results: SavedResult[]): SavedResult[] {
  const latest = new Map<string, SavedResult>()
  for (const result of results) {
    const current = latest.get(result.testId)
    if (!current || byNewest(result, current) < 0) latest.set(result.testId, result)
  }
  return [...latest.values()].sort(byNewest)
}

export interface TestHistory {
  testId: string
  attempts: SavedResult[]
}

/** Group results by test (newest test first, attempts newest first). */
export function groupHistory(results: SavedResult[]): TestHistory[] {
  const groups = new Map<string, SavedResult[]>()
  for (const result of results) {
    const list = groups.get(result.testId) ?? []
    list.push(result)
    groups.set(result.testId, list)
  }
  return [...groups.entries()]
    .map(([testId, attempts]) => ({ testId, attempts: attempts.sort(byNewest) }))
    .sort((a, b) => byNewest(a.attempts[0], b.attempts[0]))
}
