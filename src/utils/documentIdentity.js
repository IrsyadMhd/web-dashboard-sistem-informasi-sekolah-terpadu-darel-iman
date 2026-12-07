import { api } from '../services/api'
import { usePengaturanStore } from '../stores/pengaturanStore'

/**
 * Centralized Database-Driven Document Identity & Period Helper.
 *
 * Single source of truth for:
 * - Fetching authoritative letterhead identity from GET /v1/document-identity (no stale cache)
 * - Resolving active academic year & semester from database pengaturan (ZERO hardcoded '2026/2027')
 * - Resolving current month/year label dynamically (ZERO hardcoded 'September/November 2026')
 * - Reporting missing database identity fields explicitly instead of using fake hardcoded fallbacks
 */

export function getActiveAcademicYear(pengaturanParam = null) {
  const pengaturan = pengaturanParam || usePengaturanStore.getState()?.pengaturan || {}
  const fromDb = (pengaturan?.tahun_ajaran_aktif || pengaturan?.tahun_ajaran || '').trim()
  if (fromDb) return fromDb
  const now = new Date()
  const startYear = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1
  return `${startYear}/${startYear + 1}`
}

export function getActiveSemester(pengaturanParam = null) {
  const pengaturan = pengaturanParam || usePengaturanStore.getState()?.pengaturan || {}
  const fromDb = (pengaturan?.semester_aktif || pengaturan?.semester || '').trim()
  if (fromDb) return fromDb
  return new Date().getMonth() >= 6 ? 'Ganjil' : 'Genap'
}

export function getCurrentMonthYearLabel(date = new Date()) {
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
}

export function getAcademicSemesterOptions(pengaturanParam = null) {
  const activeTa = getActiveAcademicYear(pengaturanParam)
  const [startYearStr, endYearStr] = activeTa.split('/')
  const startYear = startYearStr || String(new Date().getFullYear())
  const endYear = endYearStr || String(Number(startYear) + 1)
  return [
    { value: '1', label: `Semester 1 (Ganjil) - Juli s/d Desember ${startYear}` },
    { value: '2', label: `Semester 2 (Genap) - Januari s/d Juni ${endYear}` },
  ]
}

/**
 * Fetch fresh authoritative document identity from Backend database.
 * Never returns stale cache; throws on 403 cross-unit violation.
 */
export async function fetchDocumentIdentity({ unitId = null } = {}) {
  const params = {}
  if (unitId && String(unitId).trim() && String(unitId).trim().toLowerCase() !== 'all') {
    params.unit_id = String(unitId).trim()
  }
  const res = await api.get('/v1/document-identity', { params })
  return res?.data?.data || null
}

/**
 * Build explicit missing-configuration warning list (ZERO fake fallback).
 */
export function getIdentityCompletenessWarnings({
  foundationName = '',
  systemLogoUrl = '',
  isUnitScope = false,
  unitName = '',
  unitLogoUrl = '',
  showUnitLogo = false,
  address = '',
} = {}) {
  const missing = []
  if (!String(foundationName || '').trim()) missing.push('Nama Yayasan (site_settings.school_name)')
  if (!String(systemLogoUrl || '').trim()) missing.push('Logo Yayasan (site_settings.logo_path)')
  if (!String(address || '').trim()) missing.push(isUnitScope ? 'Alamat Unit (education_units.metadata.address)' : 'Alamat Yayasan (site_settings.address)')
  if (isUnitScope && !String(unitName || '').trim()) missing.push('Nama Unit (education_units.name)')
  if (isUnitScope && showUnitLogo && !String(unitLogoUrl || '').trim()) missing.push('Logo Unit (education_units.metadata.logo_url)')
  return missing
}

