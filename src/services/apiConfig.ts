export const API_URL_STORAGE_KEY = 'nexus_finance_api_url_v1'
export const API_URL_CHANGED_EVENT = 'nexus:api-url-changed'

const RAW_DEFAULT_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3001/api'
).trim()

export function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim()
  if (!trimmed) {
    throw new Error("L'adresse de l'API ne peut pas être vide.")
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `http://${trimmed}`

  let parsed: URL
  try {
    parsed = new URL(withProtocol)
  } catch {
    throw new Error(
      "Adresse invalide. Exemple attendu : http://localhost:3001/api ou https://erp.domaine.fr/api"
    )
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Seuls les protocoles http:// et https:// sont supportés.')
  }

  const cleaned = parsed.toString().replace(/\/+$/, '')
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`
}

export const DEFAULT_API_BASE_URL = (() => {
  try {
    return normalizeApiBaseUrl(RAW_DEFAULT_URL)
  } catch {
    return 'https://nexus-tom.duckdns.org/api'
  }
})()

export function getApiBaseUrl(): string {
  try {
    const stored = localStorage.getItem(API_URL_STORAGE_KEY)
    if (stored && stored.trim()) {
      return normalizeApiBaseUrl(stored)
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_API_BASE_URL
}

export function setApiBaseUrl(rawUrl: string): string {
  const normalized = normalizeApiBaseUrl(rawUrl)
  try {
    if (normalized === DEFAULT_API_BASE_URL) {
      localStorage.removeItem(API_URL_STORAGE_KEY)
    } else {
      localStorage.setItem(API_URL_STORAGE_KEY, normalized)
    }
  } catch {
    // Ignore storage quota errors
  }

  window.dispatchEvent(
    new CustomEvent<string>(API_URL_CHANGED_EVENT, { detail: normalized })
  )
  return normalized
}

export function resetApiBaseUrl(): string {
  try {
    localStorage.removeItem(API_URL_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }

  window.dispatchEvent(
    new CustomEvent<string>(API_URL_CHANGED_EVENT, {
      detail: DEFAULT_API_BASE_URL,
    })
  )
  return DEFAULT_API_BASE_URL
}

export interface ApiConnectionTestResult {
  ok: boolean
  url: string
  latencyMs: number
  error?: string
}

export async function testApiConnection(
  rawUrl?: string
): Promise<ApiConnectionTestResult> {
  let targetUrl: string
  try {
    targetUrl = rawUrl ? normalizeApiBaseUrl(rawUrl) : getApiBaseUrl()
  } catch (err) {
    return {
      ok: false,
      url: rawUrl ?? getApiBaseUrl(),
      latencyMs: 0,
      error: err instanceof Error ? err.message : 'Adresse API invalide',
    }
  }

  const startedAt = performance.now()
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)

  try {
    // /health est public ; une ancienne API sans connexion ne l'a pas : on teste alors /projects
    let response = await fetch(`${targetUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    })
    if (response.status === 404) {
      response = await fetch(`${targetUrl}/projects`, {
        method: 'GET',
        signal: controller.signal,
      })
    }
    const latencyMs = Math.round(performance.now() - startedAt)

    if (!response.ok) {
      let detail = `HTTP ${response.status}`
      try {
        const body = (await response.json()) as { message?: string | string[] }
        if (body?.message) {
          detail = Array.isArray(body.message)
            ? body.message.join(', ')
            : body.message
        }
      } catch {
        // Keep HTTP status fallback
      }
      return {
        ok: false,
        url: targetUrl,
        latencyMs,
        error: `Le serveur a répondu avec une erreur : ${detail}`,
      }
    }

    return {
      ok: true,
      url: targetUrl,
      latencyMs,
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt)
    const isAbort = err instanceof DOMException && err.name === 'AbortError'
    return {
      ok: false,
      url: targetUrl,
      latencyMs,
      error: isAbort
        ? `Délai dépassé (8s) lors de la connexion à ${targetUrl}`
        : `Serveur inaccessible (${targetUrl}). Vérifiez l'adresse et que l'API est démarrée.`,
    }
  } finally {
    window.clearTimeout(timeout)
  }
}
