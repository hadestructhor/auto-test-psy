import {
  decodeShareCode,
  encodeResults,
  encodeSingleResult,
  type DecodedShare,
  type ShareResult,
} from './share-codec'

export interface ShareRoute {
  scope: 'single' | 'all'
  testId?: string
  code: string
  name?: string
}

/** Parse `#/r/<test-id|all>/<code>?name=...` (also accepts no leading #). */
export function parseShareHash(hash: string): ShareRoute | null {
  const raw = hash.replace(/^#/, '')
  if (!raw.startsWith('/r/')) return null
  const [pathPart, queryPart = ''] = raw.split('?')
  const parts = pathPart.split('/').filter(Boolean)
  if (parts.length !== 3 || parts[0] !== 'r') return null
  const [, scopePart, code] = parts
  let name: string | undefined
  if (queryPart) {
    const params = new URLSearchParams(queryPart)
    const value = params.get('name')?.trim()
    if (value) name = value
  }
  return scopePart === 'all'
    ? { scope: 'all', code, ...(name ? { name } : {}) }
    : { scope: 'single', testId: scopePart, code, ...(name ? { name } : {}) }
}

export function decodeShareRoute(route: ShareRoute): DecodedShare {
  return decodeShareCode(route.code, route.scope === 'single' ? route.testId : undefined)
}

export function appBaseUrl(): string {
  const base = `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}`
  return base.endsWith('/') ? base : `${base}/`
}

export interface BuildShareOptions {
  results: ShareResult[]
  includeDate: boolean
  name?: string
}

/** Build a full share URL. Single result uses `#/r/<test-id>/<code>`. */
export function buildShareUrl(options: BuildShareOptions): string {
  const { results, includeDate } = options
  if (!results.length) throw new Error('No results to share')
  const name = options.name?.trim()
  const nameQuery = name ? `?name=${encodeURIComponent(name)}` : ''
  if (results.length === 1) {
    const result = results[0]
    const code = encodeSingleResult(result, includeDate)
    return `${appBaseUrl()}#/r/${encodeURIComponent(result.testId)}/${code}${nameQuery}`
  }
  const code = encodeResults(results, includeDate)
  return `${appBaseUrl()}#/r/all/${code}${nameQuery}`
}
