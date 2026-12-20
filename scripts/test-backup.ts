import assert from 'node:assert/strict'
import { buildBackup, mergeBackup, parseBackupText, suggestDecisions } from '../src/lib/backup.ts'
import type { Profile, SavedResult } from '../src/lib/types.ts'

const existing: Profile[] = [{ id: 'p1', name: 'Sophie', createdAt: '2026-01-01T00:00:00.000Z' }]
const incomingProfiles: Profile[] = [
  { id: 'p1', name: 'Sophie', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'p2', name: 'sophie', createdAt: '2026-02-01T00:00:00.000Z' },
  { id: 'p3', name: 'Camille', createdAt: '2026-03-01T00:00:00.000Z' },
]
const result = (id: string, profileId: string, score: number): SavedResult => ({
  id,
  profileId,
  testId: 'phq9',
  score,
  max: 27,
  bandLabelFr: 'Léger',
  bandLabelEn: 'Mild',
  answers: [1, 2, 3],
  date: '2026-04-01T12:00:00.000Z',
})
const backup = buildBackup(
  incomingProfiles,
  [result('r1', 'p1', 5), result('r2', 'p2', 9), result('r3', 'p3', 12), result('r4', 'p9', 7)],
  'p3',
)
const text = JSON.stringify(backup)
const parsed = parseBackupText(text)
assert.equal(parsed.profiles.length, 3)
assert.equal(parsed.results.length, 4)

const decisions = suggestDecisions(existing, parsed)
assert.deepEqual(decisions.p1, { type: 'merge', targetProfileId: 'p1' })
assert.deepEqual(decisions.p2, { type: 'merge', targetProfileId: 'p1' })
assert.deepEqual(decisions.p3, { type: 'new' })

const merged = mergeBackup(existing, [result('r1', 'p1', 5)], parsed, decisions)
assert.equal(merged.profiles.length, 2)
assert.equal(merged.addedProfiles, 1)
// r1 already exists; r2 merges into p1; r3 creates Camille; r4 has unknown profile -> skipped
assert.equal(merged.addedResults, 2)
assert.equal(merged.skippedResults, 2)
assert.equal(merged.results.filter((r) => r.profileId === 'p1').length, 2)
assert.ok(merged.profiles.some((p) => p.name === 'Camille'))

// Conflict resolved as new profile with unique name; skip option.
const mergeIntoNew = mergeBackup(existing, [], parsed, {
  p1: { type: 'new' },
  p2: { type: 'new' },
  p3: { type: 'skip' },
})
assert.equal(mergeIntoNew.profiles.length, 3)
assert.ok(mergeIntoNew.profiles.some((p) => p.name === 'Sophie (2)'))
assert.ok(mergeIntoNew.profiles.some((p) => p.name === 'sophie (3)'))
assert.equal(mergeIntoNew.results.length, 2)

// Re-import is idempotent for merged results (re-suggesting decisions).
const again = mergeBackup(merged.profiles, merged.results, parsed, suggestDecisions(merged.profiles, parsed))
assert.equal(again.addedResults, 0)
assert.equal(again.addedProfiles, 0)

assert.throws(() => parseBackupText('{}'))
assert.throws(() => parseBackupText('not json'))

console.log('✓ backup format OK (profile conflicts, merge, skip, dedupe, re-import)')
