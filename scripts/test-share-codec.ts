import assert from 'node:assert/strict'
import { tests, testsById } from '../src/lib/data.ts'
import {
  SHAREABLE_ORDER,
  decodeShareCode,
  encodeResults,
  encodeSingleResult,
  scoreBits,
  type ShareResult,
} from '../src/lib/share-codec.ts'
import { parseShareHash } from '../src/lib/share-url.ts'

const itemIds = tests.filter((t) => t.items.length > 0).map((t) => t.id)
assert.deepEqual([...SHAREABLE_ORDER], itemIds, 'stable shareable test order must match tests.json')

let checked = 0
for (const id of itemIds) {
  const test = testsById.get(id)!
  for (const score of [0, test.max, Math.floor(test.max / 2)]) {
    for (const includeDate of [false, true]) {
      const input: ShareResult = { testId: id, score }
      if (includeDate) input.date = '2026-12-20T15:42:07.000Z'
      const code = encodeSingleResult(input, includeDate)
      const decoded = decodeShareCode(code, id)
      assert.equal(decoded.mode, 'single')
      assert.deepEqual(decoded.results, [input])
      checked++
    }
  }
}

// Decimal scores (tests whose scoring returns means/ratios) round-trip exactly.
const decimalInput: ShareResult[] = [
  { testId: 'brs', score: 3.67, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'ecrr', score: 4.25, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'sd3n', score: 2.67, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'desii', score: 12.3, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'bfi10', score: 3.5, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'bsl23', score: 1.23, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'narq', score: 2.4, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'scsc', score: 3.21, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'teiquesf', score: 4.23, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'wleis', score: 3.8, date: '2026-06-15T12:34:56.000Z' },
  { testId: 'phq9', score: 10, date: '2026-06-15T12:34:56.000Z' },
]
const decimalDecoded = decodeShareCode(encodeResults(decimalInput, true))
assert.deepEqual(decimalDecoded.results, decimalInput)
assert.equal(decimalDecoded.mode, 'list')

// Legacy v2 links (all integer scores) still decode.
assert.deepEqual(decodeShareCode('iprKo4_A', 'phq9'), {
  mode: 'single',
  results: [{ testId: 'phq9', score: 10, date: '2026-12-22T14:50:39.000Z' }],
})

// Score widths stay within each test's max.
for (const id of itemIds) {
  const test = testsById.get(id)!
  assert.ok(scoreBits(test.max) >= 1)
  assert.ok(2 ** scoreBits(test.max) > test.max)
}

// Global list with duplicate tests (history attempts).
const listInput: ShareResult[] = [
  { testId: 'phq9', score: 5, date: '2026-01-01T10:00:00.000Z' },
  { testId: 'phq9', score: 12, date: '2026-06-01T10:00:00.000Z' },
  { testId: 'raads-r', score: 147, date: '2026-06-02T11:30:05.000Z' },
  { testId: 'nss9', score: 27, date: '2026-06-02T12:00:00.000Z' },
]
for (const includeDate of [false, true]) {
  const withDates = includeDate ? listInput : listInput.map(({ date: _date, ...r }) => r)
  const code = encodeResults(listInput, includeDate)
  const decoded = decodeShareCode(code)
  assert.equal(decoded.mode, 'list')
  assert.deepEqual(decoded.results, withDates)
}

// Bitmap / all modes.
const unique20 = itemIds.slice(0, 20).map((id, i) => ({
  testId: id,
  score: i % (testsById.get(id)!.max + 1),
  date: '2026-06-15T12:34:56.000Z',
}))
const bitmap = decodeShareCode(encodeResults(unique20, true))
assert.equal(bitmap.mode, 'bitmap')
assert.deepEqual(bitmap.results, unique20)

const all = itemIds.map((id, i) => ({
  testId: id,
  score: i % (testsById.get(id)!.max + 1),
  date: '2026-06-15T12:34:56.000Z',
}))
const allDecoded = decodeShareCode(encodeResults(all, true))
assert.equal(allDecoded.mode, 'all')
assert.deepEqual(allDecoded.results, all)

// Invalid inputs / truncated codes fail cleanly.
assert.throws(() => encodeSingleResult({ testId: 'phq9', score: 28 }, false))
assert.throws(() => encodeSingleResult({ testId: 'phq9', score: 1.5 }, false))
assert.throws(() => decodeShareCode('AAAA', 'phq9'))
const validCode = encodeSingleResult({ testId: 'phq9', score: 12 }, false)
assert.throws(() => decodeShareCode(validCode.slice(0, -1), 'phq9'))
assert.throws(() => decodeShareCode('!!!', 'phq9'))

// Hash parsing.
assert.deepEqual(parseShareHash('#/r/phq9/' + validCode + '?name=Sophie%20Martinez'), {
  scope: 'single',
  testId: 'phq9',
  code: validCode,
  name: 'Sophie Martinez',
})
assert.deepEqual(parseShareHash('#/r/all/abc'), { scope: 'all', code: 'abc' })
assert.equal(parseShareHash('#/other'), null)

console.log(
  `✓ share codec OK (${checked} single round-trips; list=${encodeResults(listInput, true).length} chars, bitmap20=${encodeResults(unique20, true).length} chars, all80=${encodeResults(all, true).length} chars)`,
)
