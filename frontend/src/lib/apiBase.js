/** Backend base URL for /api/* calls. Empty = same origin (Vite dev proxy). Production: set VITE_API_URL. */
const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')

export const apiBase = raw

export function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  return apiBase ? `${apiBase}${p}` : p
}
