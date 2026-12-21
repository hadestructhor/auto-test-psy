import { officialLinks } from './data'
import type { Lang, Test } from './types'

export interface ExternalAction {
  url: string
  kind: 'official' | 'resource'
  label: string
}

/**
 * Best external link for a test that cannot be taken in-app (reference sheet
 * or information sheet): first official/free link for the language, otherwise
 * the first source link of the test.
 */
export function externalActionFor(test: Test, lang: Lang): ExternalAction | null {
  const official = officialLinks[test.id]?.[lang] ?? []
  const chosen =
    official.find((l) => l.kind === 'official-online') ??
    official.find((l) => l.kind === 'free-online') ??
    official.find((l) => l.kind !== 'paid-info') ??
    official[0]
  if (chosen) return { url: chosen.url, kind: 'official', label: chosen.label }
  const first = test.links[0]
  if (first) return { url: first[1], kind: 'resource', label: first[0] }
  return null
}
