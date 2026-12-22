import { testsById } from './data'
import type { SavedResult } from './types'

/**
 * Compact reversible URL codec (v3, with v2 decoding for older links).
 *
 * Bit layout (MSB first):
 *   2 bits  version (3; version 2 links are still decoded)
 *   2 bits  mode: 0 = single (test id comes from the route), 1 = list,
 *                 2 = bitmap (one result per test, sorted by index),
 *                 3 = all shareable tests (80)
 *   1 bit   hasDate (then each result stores a raw Unix timestamp in seconds, 32 bits)
 *   mode 0: score (n bits)
 *   mode 1: 8-bit count, then per result: 7-bit test index, score (n bits), [timestamp]
 *   mode 2: 80-bit bitmap, then for each set bit in index order: score (n bits), [timestamp]
 *   mode 3: for each of the 80 shareable tests in order: score (n bits), [timestamp]
 *
 * `n = ceil(log2(max + 1))` for integer-score tests. Tests whose scoring can
 * return decimals use a fixed scale (10 or 100) so scores round-trip exactly.
 * No checksum: this is a reversible encoding, not an integrity or
 * authentication mechanism.
 */

/** Frozen order of the 80 shareable tests (tests with items). Never reorder. */
export const SHAREABLE_ORDER = [
  'asrs', 'wurs25', 'aq10', 'aq50', 'raads-r', 'msibpd', 'npi16', 'npdcheck', 'nss', 'hsns',
  'narq', 'sd3n', 'asrs5', 'raads14', 'bsl23', 'phq9', 'gad7', 'dass21', 'pcl5', 'itq',
  'mdq', 'isi', 'scoff', 'who5', 'pss10', 'phq15', 'cage', 'dast10', 'ess', 'spin3',
  'ocir', 'desii', 'tas20', 'cbi', 'rses', 'swls', 'ucla3', 'pgsi', 'aces', 'k10',
  'mspss', 'brs', 'fs', 'nss9', 'catq', 'iesr', 'audit', 'cfq11', 'cpq', 'dar5',
  'ftnd', 'igds9sf', 'pdsssr', 'scs', 'shai', 'bfi10', 'cuditr', 'eq10', 'mlq', 'sassv',
  'crt', 'eq40', 'teiquesf', 'wleis', 'bpaq', 'bsq8', 'csi4', 'ecrr', 'eds21', 'gq6',
  'hfs', 'hope', 'indecision', 'pbi', 'pcs', 'pps', 'scsc', 'sir', 'tai', 'zbi12',
] as const

export const VERSION = 3
const LEGACY_VERSION = 2
const INDEX = new Map<string, number>(SHAREABLE_ORDER.map((id, i) => [id, i]))

/** Scaling for tests whose scoring returns decimal values. */
const SCORE_SCALE: Record<string, number> = {
  bfi10: 10,
  desii: 10,
  narq: 10,
  brs: 100,
  bsl23: 100,
  ecrr: 100,
  scsc: 100,
  sd3n: 100,
  teiquesf: 100,
  wleis: 100,
}

function scaleFor(testId: string): number {
  return SCORE_SCALE[testId] ?? 1
}

export interface ShareResult {
  testId: string
  score: number
  /** ISO date/time (seconds precision is enough). */
  date?: string
}

export interface DecodedShare {
  mode: 'single' | 'list' | 'bitmap' | 'all'
  results: ShareResult[]
}

export function scoreBits(max: number): number {
  return Math.max(1, Math.ceil(Math.log2(max + 1)))
}

function maxFor(testId: string): number {
  const test = testsById.get(testId)
  if (!test) throw new Error(`Unknown test "${testId}"`)
  return test.max
}

function bitsFor(testId: string): number {
  return scoreBits(maxFor(testId) * scaleFor(testId))
}

const B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function toBase64Url(bytes: number[]): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = bytes[i + 1]
    const b2 = bytes[i + 2]
    out += B64URL[b0 >> 2]
    out += B64URL[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)]
    if (b1 !== undefined) out += B64URL[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)]
    if (b2 !== undefined) out += B64URL[b2 & 63]
  }
  return out
}

function fromBase64Url(code: string): number[] {
  if (!/^[A-Za-z0-9_-]+$/.test(code)) throw new Error('Invalid share code characters')
  const bytes: number[] = []
  let buffer = 0
  let bits = 0
  for (const ch of code) {
    const value = B64URL.indexOf(ch)
    if (value < 0) throw new Error('Invalid share code')
    buffer = (buffer << 6) | value
    bits += 6
    while (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
      buffer &= bits ? (1 << bits) - 1 : 0
    }
  }
  return bytes
}

class BitWriter {
  private bits: number[] = []

  write(value: number, count: number) {
    for (let i = count - 1; i >= 0; i--) this.bits.push((value >>> i) & 1)
  }

  get length() {
    return this.bits.length
  }

  toBytes(): number[] {
    const bytes: number[] = []
    for (let i = 0; i < this.bits.length; i += 8) {
      let byte = 0
      for (let j = 0; j < 8; j++) byte = (byte << 1) | (this.bits[i + j] ?? 0)
      bytes.push(byte)
    }
    return bytes
  }
}

class BitReader {
  private bitIndex = 0
  private bytes: number[]

  constructor(bytes: number[]) {
    this.bytes = bytes
  }

  read(count: number): number {
    if (this.bitIndex + count > this.bytes.length * 8) throw new Error('Truncated share code')
    let value = 0
    for (let i = 0; i < count; i++) {
      const byte = this.bytes[this.bitIndex >> 3]
      const bit = (byte >> (7 - (this.bitIndex & 7))) & 1
      value = (value * 2 + bit) >>> 0
      this.bitIndex++
    }
    return value
  }
}

function timestampOf(date: string | undefined): number {
  if (!date) throw new Error('Date required')
  const ms = Date.parse(date)
  if (!Number.isFinite(ms)) throw new Error('Invalid date')
  const seconds = Math.floor(ms / 1000)
  if (seconds < 0 || seconds > 0xffffffff) throw new Error('Date out of range')
  return seconds
}

function isoFromTimestamp(seconds: number): string {
  return new Date(seconds * 1000).toISOString()
}

function writeDate(writer: BitWriter, date: string | undefined) {
  writer.write(timestampOf(date), 32)
}

function readDate(reader: BitReader): string {
  return isoFromTimestamp(reader.read(32))
}

function encodedScore(testId: string, score: number): number {
  const max = maxFor(testId)
  if (!Number.isFinite(score) || score < 0 || score > max) {
    throw new Error(`Invalid score for ${testId}: ${score}`)
  }
  const scale = scaleFor(testId)
  const scaled = Math.round(score * scale)
  if (Math.abs(score * scale - scaled) > 1e-6 || scaled > max * scale) {
    throw new Error(`Invalid score for ${testId}: ${score}`)
  }
  return scaled
}

function header(mode: number, hasDate: boolean): BitWriter {
  const writer = new BitWriter()
  writer.write(VERSION, 2)
  writer.write(mode, 2)
  writer.write(hasDate ? 1 : 0, 1)
  return writer
}

function encodeWithMode(
  mode: 0 | 1 | 2 | 3,
  results: ShareResult[],
  includeDate: boolean,
): string {
  const writer = header(mode, includeDate)
  if (mode === 0) {
    const result = results[0]
    writer.write(encodedScore(result.testId, result.score), bitsFor(result.testId))
    if (includeDate) writeDate(writer, result.date)
  } else if (mode === 1) {
    if (results.length > 255) throw new Error('Too many results for one URL')
    writer.write(results.length, 8)
    for (const result of results) {
      const index = INDEX.get(result.testId)
      if (index === undefined) throw new Error(`Unknown shareable test "${result.testId}"`)
      writer.write(index, 7)
      writer.write(encodedScore(result.testId, result.score), bitsFor(result.testId))
      if (includeDate) writeDate(writer, result.date)
    }
  } else if (mode === 2) {
    const byIndex = new Map<number, ShareResult>()
    for (const result of results) {
      const index = INDEX.get(result.testId)
      if (index === undefined) throw new Error(`Unknown shareable test "${result.testId}"`)
      if (byIndex.has(index)) throw new Error('Bitmap mode requires one result per test')
      byIndex.set(index, result)
    }
    if (!byIndex.size) throw new Error('No results to encode')
    for (let i = 0; i < SHAREABLE_ORDER.length; i++) writer.write(byIndex.has(i) ? 1 : 0, 1)
    for (let i = 0; i < SHAREABLE_ORDER.length; i++) {
      const result = byIndex.get(i)
      if (!result) continue
      writer.write(encodedScore(result.testId, result.score), bitsFor(result.testId))
      if (includeDate) writeDate(writer, result.date)
    }
  } else {
    const byIndex = new Map<number, ShareResult>()
    for (const result of results) {
      const index = INDEX.get(result.testId)
      if (index === undefined) throw new Error(`Unknown shareable test "${result.testId}"`)
      byIndex.set(index, result)
    }
    for (let i = 0; i < SHAREABLE_ORDER.length; i++) {
      const testId = SHAREABLE_ORDER[i]
      const result = byIndex.get(i)
      if (!result) throw new Error('All mode requires every shareable test')
      writer.write(encodedScore(testId, result.score), bitsFor(testId))
      if (includeDate) writeDate(writer, result.date)
    }
  }
  return toBase64Url(writer.toBytes())
}

/** Encode a single test result (test id is carried by the route). */
export function encodeSingleResult(result: ShareResult, includeDate: boolean): string {
  encodedScore(result.testId, result.score)
  if (!INDEX.has(result.testId)) throw new Error(`Test "${result.testId}" is not shareable`)
  return encodeWithMode(0, [result], includeDate)
}

/** Encode one or more results, automatically choosing list vs bitmap/all. */
export function encodeResults(results: ShareResult[], includeDate: boolean): string {
  if (!results.length) throw new Error('No results to encode')
  for (const r of results) encodedScore(r.testId, r.score)
  const list = encodeWithMode(1, results, includeDate)
  const unique = new Set(results.map((r) => r.testId)).size === results.length
  if (!unique) return list
  const bitmap = encodeWithMode(2, results, includeDate)
  let best = bitmap.length < list.length ? bitmap : list
  if (results.length === SHAREABLE_ORDER.length) {
    const all = encodeWithMode(3, results, includeDate)
    if (all.length < best.length) best = all
  }
  return best
}

function readScore(reader: BitReader, testId: string, legacy: boolean): number {
  const max = maxFor(testId)
  const scale = legacy ? 1 : scaleFor(testId)
  const raw = reader.read(scoreBits(max * scale))
  if (raw > max * scale) throw new Error(`Invalid score for ${testId}: ${raw / scale}`)
  return raw / scale
}

/** Decode a share code. `routeTestId` is required for single-result codes. */
export function decodeShareCode(code: string, routeTestId?: string): DecodedShare {
  const bytes = fromBase64Url(code)
  const reader = new BitReader(bytes)
  const version = reader.read(2)
  if (version !== VERSION && version !== LEGACY_VERSION) throw new Error('Unsupported share link version')
  const legacy = version === LEGACY_VERSION
  const mode = reader.read(2)
  const hasDate = reader.read(1) === 1

  const results: ShareResult[] = []
  if (mode === 0) {
    if (!routeTestId || !INDEX.has(routeTestId)) throw new Error('Missing test id for single result')
    const score = readScore(reader, routeTestId, legacy)
    results.push({ testId: routeTestId, score, ...(hasDate ? { date: readDate(reader) } : {}) })
  } else if (mode === 1) {
    const count = reader.read(8)
    if (count < 1) throw new Error('Empty share code')
    for (let i = 0; i < count; i++) {
      const index = reader.read(7)
      if (index >= SHAREABLE_ORDER.length) throw new Error('Bad test index')
      const testId = SHAREABLE_ORDER[index]
      const score = readScore(reader, testId, legacy)
      results.push({ testId, score, ...(hasDate ? { date: readDate(reader) } : {}) })
    }
  } else if (mode === 2) {
    const included: number[] = []
    for (let i = 0; i < SHAREABLE_ORDER.length; i++) if (reader.read(1) === 1) included.push(i)
    if (!included.length) throw new Error('Empty share code')
    for (const index of included) {
      const testId = SHAREABLE_ORDER[index]
      const score = readScore(reader, testId, legacy)
      results.push({ testId, score, ...(hasDate ? { date: readDate(reader) } : {}) })
    }
  } else {
    for (const testId of SHAREABLE_ORDER) {
      const score = readScore(reader, testId, legacy)
      results.push({ testId, score, ...(hasDate ? { date: readDate(reader) } : {}) })
    }
  }
  const modeName = (['single', 'list', 'bitmap', 'all'] as const)[mode]
  return { mode: modeName, results }
}

/** Turn saved results into share inputs. */
export function toShareResults(
  rows: Pick<SavedResult, 'testId' | 'score' | 'date'>[],
): ShareResult[] {
  return rows.map((r) => ({ testId: r.testId, score: r.score, date: r.date }))
}
