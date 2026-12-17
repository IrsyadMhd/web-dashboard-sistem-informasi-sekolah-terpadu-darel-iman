import { useEffect, useMemo, useState } from 'react'
import { resolveBackendOrigin } from '../../services/api'

const sizeClassMap = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  detail: 'h-16 w-16',
  banner: 'h-24 w-full',
}

/**
 * Resolves a unit logo image URL cleanly from string path or unit object.
 * Supports data URIs, http(s) URLs, /assets/*, /storage/*, and relative storage paths.
 */
export function resolveUnitLogoUrl(src) {
  if (!src) return null

  let raw = src
  if (typeof src === 'object') {
    const meta = src.metadata && typeof src.metadata === 'object' ? src.metadata : {}
    raw =
      src.logo_url ||
      src.logo ||
      meta.logo_url ||
      meta.logo ||
      (meta.logo_path ? `/storage/${String(meta.logo_path).replace(/^\/+/, '')}` : '') ||
      ''
  }

  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('assets/')) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  }

  let backendOrigin = resolveBackendOrigin()
  if (typeof window !== 'undefined' && window.location) {
    const currentHost = window.location.hostname || 'localhost'
    if (backendOrigin.includes('localhost')) {
      backendOrigin = backendOrigin.replace('localhost', currentHost)
    } else if (backendOrigin.includes('127.0.0.1')) {
      backendOrigin = backendOrigin.replace('127.0.0.1', currentHost)
    }
  }

  if (/^https?:\/\//i.test(trimmed)) {
    if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?(\/storage\/|\/app\/|\/uploads\/)/i.test(trimmed)) {
      return trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?/i, backendOrigin)
    }
    return trimmed
  }

  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  if (cleanPath.startsWith('/storage/')) {
    return `${backendOrigin}${cleanPath}`
  }
  return `${backendOrigin}/storage${cleanPath}`
}

const VARIANT_STYLES = {
  tk: 'bg-gradient-to-br from-rose-500 to-amber-500',
  sd: 'bg-gradient-to-br from-emerald-600 to-teal-700',
  smp: 'bg-gradient-to-br from-sky-600 to-blue-700',
  sma: 'bg-gradient-to-br from-indigo-600 to-violet-700',
  ponpes: 'bg-gradient-to-br from-teal-600 to-emerald-800',
  generic: 'bg-gradient-to-br from-emerald-600 to-teal-700',
}

/**
 * Classifies unit level/type/name into a visual emblem variant.
 */
export function resolveUnitLogoVariant(unitType = '', name = '') {
  const hint = `${unitType || ''} ${name || ''}`.toUpperCase()
  if (/\b(TK|TKIT|PAUD|RA|KB|PLAYGROUP)\b/.test(hint) || hint.includes('TAMAN KANAK')) return 'tk'
  if (/\b(PONPES|MAHAD|MA'HAD|TAHFIZH|MTQ|PESANTREN|DAYAH)\b/.test(hint) || hint.includes('PONDOK')) return 'ponpes'
  if (/\b(SMA|SMAIT|MA|SMK|ALIYAH)\b/.test(hint)) return 'sma'
  if (/\b(SMP|SMPIT|MTS|TSANAWIYAH)\b/.test(hint)) return 'smp'
  if (/\b(SD|SDIT|MI|IBTIDAIYAH)\b/.test(hint)) return 'sd'
  return 'generic'
}

/**
 * Clean vector school/Islamic emblems per unit level (shown when no custom logo image is uploaded).
 */
export function UnitDefaultEmblemSvg({ variant = 'generic', className = 'h-[72%] w-[72%] text-white' }) {
  if (variant === 'tk') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
        {/* Sun & Kindergarten blocks + house */}
        <circle cx="26.5" cy="9.5" r="2.6" fill="currentColor" fillOpacity="0.92" />
        <path
          d="M18 9.2L7.5 17.4V28.5C7.5 29.3 8.2 30 9 30H27C27.8 30 28.5 29.3 28.5 28.5V17.4L18 9.2Z"
          fill="currentColor"
          fillOpacity="0.94"
        />
        <rect x="14.5" y="21" width="7" height="9" rx="1.5" fill="currentColor" fillOpacity="0.28" />
        <circle cx="18" cy="16.3" r="2.1" fill="currentColor" fillOpacity="0.28" />
      </svg>
    )
  }

  if (variant === 'ponpes') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
        {/* Mosque dome & crescent + open mushaf base */}
        <path d="M18 5.2C16.8 6.4 16.8 8.3 18 9.4C17.2 9.1 16.6 8.2 16.6 7.3C16.6 6.3 17.2 5.5 18 5.2Z" fill="currentColor" />
        <path
          d="M18 10.2C13 10.2 10 13.5 10 17.5V19H26V17.5C26 13.5 23 10.2 18 10.2Z"
          fill="currentColor"
          fillOpacity="0.96"
        />
        <path
          d="M7 20.8H29V29.2C29 29.8 28.5 30.3 27.9 30.3H8.1C7.5 30.3 7 29.8 7 29.2V20.8Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
        <path d="M15 30.3V24.8C15 23.3 16.3 22.2 18 22.2C19.7 22.2 21 23.3 21 24.8V30.3H15Z" fill="currentColor" fillOpacity="0.26" />
      </svg>
    )
  }

  if (variant === 'sma') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
        {/* Classical academy pediment + pillars emblem */}
        <path d="M18 6.8L6.8 13.5H29.2L18 6.8Z" fill="currentColor" fillOpacity="0.96" />
        <rect x="8.5" y="15" width="3.5" height="11.5" rx="1" fill="currentColor" fillOpacity="0.86" />
        <rect x="16.25" y="15" width="3.5" height="11.5" rx="1" fill="currentColor" fillOpacity="0.86" />
        <rect x="24" y="15" width="3.5" height="11.5" rx="1" fill="currentColor" fillOpacity="0.86" />
        <rect x="6.5" y="27.8" width="23" height="2.7" rx="1.2" fill="currentColor" />
      </svg>
    )
  }

  if (variant === 'smp') {
    return (
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
        {/* Academic shield & open book */}
        <path
          d="M18 6.2L27.5 10V17.4C27.5 23.5 23.4 28.4 18 30.3C12.6 28.4 8.5 23.5 8.5 17.4V10L18 6.2Z"
          fill="currentColor"
          fillOpacity="0.94"
        />
        <path
          d="M12.5 14.2C14.7 14.2 16.6 15 18 16.3C19.4 15 21.3 14.2 23.5 14.2V22.4C21.3 22.4 19.4 23.2 18 24.4C16.6 23.2 14.7 22.4 12.5 22.4V14.2Z"
          fill="currentColor"
          fillOpacity="0.26"
        />
      </svg>
    )
  }

  // Default ('sd' or 'generic'): Schoolhouse + Open Book / Emblem
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true" className={className}>
      <path d="M18 7L7 14.5V16.8H29V14.5L18 7Z" fill="currentColor" fillOpacity="0.96" />
      <path
        d="M8.5 17.8H27.5V28.8C27.5 29.5 26.9 30 26.2 30H9.8C9.1 30 8.5 29.5 8.5 28.8V17.8Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <rect x="15" y="21.5" width="6" height="8.5" rx="1.2" fill="currentColor" fillOpacity="0.26" />
      <circle cx="18" cy="12.5" r="1.6" fill="currentColor" fillOpacity="0.28" />
    </svg>
  )
}

/**
 * UnitLogoAvatar - Dynamic school/unit emblem.
 * Priority 1: Uploaded unit logo image (switches dynamically when image is added/changed).
 * Priority 2: Level-aware SVG emblem fallback (no plain text-only boxes).
 */
export default function UnitLogoAvatar({
  src,
  unitType = '',
  name = '',
  size = 'md',
  shape = 'rounded',
  className = '',
  imgClassName = 'h-full w-full object-cover',
}) {
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [src])

  const resolvedSrc = useMemo(() => resolveUnitLogoUrl(src), [src])
  const variant = useMemo(() => resolveUnitLogoVariant(unitType, name), [unitType, name])
  const gradient = VARIANT_STYLES[variant] || VARIANT_STYLES.generic
  const radiusClass = shape === 'circle' ? 'rounded-full' : shape === 'none' ? '' : 'rounded-xl'

  const wrapperClass = [
    'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] shadow-sm',
    radiusClass,
    sizeClassMap[size] || sizeClassMap.md,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (!resolvedSrc || imageFailed) {
    return (
      <span
        className={wrapperClass}
        title={name || unitType || 'Unit Pendidikan'}
        data-unit-logo-variant={variant}
      >
        <span className={`flex h-full w-full items-center justify-center text-white shadow-inner ${gradient}`}>
          <UnitDefaultEmblemSvg variant={variant} />
        </span>
      </span>
    )
  }

  return (
    <span
      className={wrapperClass}
      title={name || unitType || 'Unit Pendidikan'}
      data-unit-logo-variant="image"
    >
      <img
        src={resolvedSrc}
        alt={name || unitType || 'Logo Unit'}
        loading="eager"
        className={imgClassName}
        onError={() => setImageFailed(true)}
      />
    </span>
  )
}

