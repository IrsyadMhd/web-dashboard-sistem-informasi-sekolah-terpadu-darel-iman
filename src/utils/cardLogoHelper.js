import { resolveBackendOrigin } from '../services/api'

/**
 * Utility to resolve site/school logo URL robustly across all card components and print services.
 */
export function getCardLogoUrl(pengaturan = {}, data = {}) {
  const rawUrl =
    pengaturan?.logo_url ||
    pengaturan?.logoUrl ||
    pengaturan?.logo ||
    pengaturan?.site_logo ||
    pengaturan?.logo_app ||
    data?.unit?.logo_url ||
    data?.unit_logo ||
    data?.raw?.unit?.logo_url ||
    ''

  if (!rawUrl) return '/logo.png'

  if (typeof rawUrl === 'string') {
    if (rawUrl.startsWith('data:image')) return rawUrl
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) return rawUrl

    // Resolusi origin dinamis terpusat dari VITE_API_BASE_URL
    const apiOrigin = resolveBackendOrigin()

    if (rawUrl.startsWith('/')) return `${apiOrigin}${rawUrl}`
    return `${apiOrigin}/${rawUrl}`
  }

  return ''
}
