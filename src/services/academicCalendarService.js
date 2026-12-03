import { api } from './api'
import { tahunAjaranService } from './tahunAjaranService'
import { educationUnitService } from './educationUnitService'
import { usePengaturanStore, resolveFoundationName } from '../stores/pengaturanStore'
import { mapCategoryToEventKind } from '../components/calendar/calendarConstants'

const USER_EVENTS_KEY = 'school_academic_calendar_user_events'

const normalizeDateStr = (val) => {
  if (!val) return ''
  return String(val).split('T')[0].split(' ')[0]
}

const mapCentralEventToUi = (item) => {
  const metadata = item?.metadata && typeof item.metadata === 'object' ? item.metadata : {}
  const category = metadata.ui_category || item.category_code || (item.event_kind === 'national_holiday' ? 'libur_sekolah' : item.event_kind === 'semester_holiday' ? 'libur_semester' : 'kegiatan')
  const unitName = item.education_unit?.name || (item.scope === 'foundation' ? 'Semua Unit' : 'Unit Pendidikan')
  const isRuleChange = Boolean(
    item.parent_event_id ||
      ['national_holiday', 'semester_holiday'].includes(item.event_kind) ||
      item.is_instructional_day !== null ||
      item.is_school_operational_day !== null ||
      item.is_boarding_operational_day !== null ||
      item.is_effective_day !== null
  )

  return {
    id: item.id,
    source: 'central',
    isSystemDerived: false,
    academic_year_id: item.academic_year_id,
    academicYearName: item.academic_year?.name || '',
    semester_id: item.semester_id || null,
    period_id: item.period_id || null,
    education_unit_id: item.education_unit_id || null,
    parent_event_id: item.parent_event_id || null,
    scope: item.scope || 'foundation',
    program_type: item.program_type || 'all',
    event_kind: item.event_kind || 'school_agenda',
    category_code: item.category_code || category,
    category,
    customCategoryLabel: metadata.custom_category_label || '',
    title: item.title || '',
    notes: item.description || '',
    startDate: normalizeDateStr(item.start_date),
    endDate: normalizeDateStr(item.end_date || item.start_date),
    timeStart: item.time_start || '',
    timeEnd: item.time_end || '',
    unit: unitName,
    unitCode: item.education_unit?.code || '',
    color: item.color || 'emerald',
    audience: item.audience || 'Semua Civitas',
    targetModule: item.target_module || '',
    location: item.location || '',
    approvalStatus: item.approval_status || 'approved',
    rejectionReason: item.rejection_reason || '',
    approvedBy: item.approved_by || null,
    approverName: item.approver?.name || '',
    approvedAt: item.approved_at || null,
    createdBy: item.created_by || null,
    creatorName: item.creator?.name || '',
    isPublished: item.approval_status === 'approved',
    isRuleChange,
    is_instructional_day: item.is_instructional_day ?? null,
    is_school_operational_day: item.is_school_operational_day ?? null,
    is_boarding_operational_day: item.is_boarding_operational_day ?? null,
    is_effective_day: item.is_effective_day ?? null,
    metadata,
  }
}

const resolveAcademicYearAndSemester = async (startDate, preferredAcademicYearId = null) => {
  const res = await tahunAjaranService.getDaftar({ per_page: 50 })
  const list = res?.data?.data || res?.data || []
  if (!Array.isArray(list) || list.length === 0) {
    return { academic_year_id: preferredAcademicYearId, semester_id: null }
  }

  let matched = preferredAcademicYearId
    ? list.find((y) => String(y.id) === String(preferredAcademicYearId))
    : null

  if (!matched && startDate) {
    matched = list.find(
      (y) =>
        y.start_date &&
        y.end_date &&
        startDate >= normalizeDateStr(y.start_date) &&
        startDate <= normalizeDateStr(y.end_date)
    )
  }

  if (!matched) {
    matched = list.find((y) => y.is_active) || list[0]
  }

  let semesterId = null
  if (matched && Array.isArray(matched.semesters) && startDate) {
    const matchedSem = matched.semesters.find(
      (s) =>
        s.start_date &&
        s.end_date &&
        startDate >= normalizeDateStr(s.start_date) &&
        startDate <= normalizeDateStr(s.end_date)
    )
    semesterId = matchedSem?.id || null
  }

  return {
    academic_year_id: matched?.id || preferredAcademicYearId,
    semester_id: semesterId,
  }
}

const resolveUnitSelection = async (unitVal, explicitUnitId = null) => {
  if (!unitVal || unitVal === 'Semua Unit' || unitVal === 'all') {
    return { scope: 'foundation', education_unit_id: null }
  }

  if (explicitUnitId) {
    return { scope: 'unit', education_unit_id: explicitUnitId }
  }

  const res = await educationUnitService.getDaftar({ per_page: 100 })
  const list = res?.data?.data || res?.data || res || []
  if (Array.isArray(list)) {
    const lower = String(unitVal).trim().toLowerCase()
    const matched = list.find(
      (u) =>
        String(u.id) === String(unitVal) ||
        String(u.name || '').trim().toLowerCase() === lower ||
        String(u.code || '').trim().toLowerCase() === lower
    )
    if (matched?.id) {
      return { scope: 'unit', education_unit_id: matched.id }
    }
  }

  return { scope: 'unit', education_unit_id: null }
}

/**
 * Service API terpadu untuk Central Calendar Storage (/api/academic-calendar/*).
 * Data localStorage lama tetap dipertahankan sebagai cache/backup read-only dan tidak dihapus.
 */
export const academicCalendarService = {
  /**
   * Mengambil daftar Unit Pendidikan resmi dari database API backend.
   */
  getEducationUnits: async ({ isParentOrStudent = false } = {}) => {
    const fName = resolveFoundationName(usePengaturanStore.getState()?.pengaturan)
    const units = [
      { value: 'Semua Unit', id: null, code: 'ALL', label: `Semua Unit (${fName})` },
    ]

    if (!isParentOrStudent) {
      try {
        const res = await educationUnitService.getDaftar({ per_page: 100 })
        const list = res?.data?.data || res?.data || res || []
        if (Array.isArray(list)) {
          list.forEach((item) => {
            const val = item.name || item.code || item.level
            if (val && !units.some((u) => u.value === val)) {
              units.push({
                id: item.id,
                code: item.code || '',
                name: item.name || val,
                program_type: item.program_type || 'all',
                value: val,
                label: item.code ? `${item.name} (${item.code})` : item.name,
              })
            }
          })
        }
      } catch {
        // Biarkan hanya opsi foundation jika endpoint unit tidak dapat diakses
      }
    }

    return units
  },

  /**
   * Membaca backup agenda localStorage lama secara read-only (tidak menghapus).
   */
  getLegacyLocalEvents: () => {
    try {
      const saved = localStorage.getItem(USER_EVENTS_KEY)
      const parsed = saved ? JSON.parse(saved) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  },

  /**
   * Mengambil daftar agenda kalender utama dari Central Calendar API.
   * Menyertakan periode Tahun Ajaran sebagai referensi sistem read-only bila dibutuhkan.
   */
  getEvents: async (params = {}) => {
    const { isParentOrStudent = false, year, month, ...queryParams } = params || {}
    const centralParams = { per_page: 100, ...queryParams }

    if (year && month) {
      const mm = String(month).padStart(2, '0')
      const lastDay = new Date(Number(year), Number(month), 0).getDate()
      centralParams.start_date = `${year}-${mm}-01`
      centralParams.end_date = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`
    }

    const collected = []

    // 1. Sumber utama: Central Calendar API
    try {
      const { data: centralRes } = await api.get('/academic-calendar/events', {
        params: centralParams,
      })
      const list = centralRes?.data || []
      if (Array.isArray(list)) {
        list.forEach((item) => {
          collected.push(mapCentralEventToUi(item))
        })
      }
    } catch (error) {
      if (!isParentOrStudent) {
        throw error
      }
      // Fallback baca portal lama khusus parent/student bila permission central belum aktif
      const { data: portalCalRes } = await api.get('/portal/academic-calendar', {
        params: queryParams,
      })
      const portalList = portalCalRes?.data?.data || portalCalRes?.data || []
      if (Array.isArray(portalList)) {
        portalList.forEach((item) => {
          if (item?.title) {
            const startStr = normalizeDateStr(item.start_date || item.calendar_date)
            const endStr = normalizeDateStr(item.end_date || startStr)
            collected.push({
              id: `api-portal-cal-${item.id}`,
              source: 'portal',
              isSystemDerived: true,
              title: item.title,
              category: item.category || 'kegiatan',
              customCategoryLabel: item.custom_category || '',
              color: item.color || 'emerald',
              startDate: startStr,
              endDate: endStr,
              unit: item.education_unit || item.unit_name || 'Semua Unit',
              targetModule: '/portal-orangtua?tab=calendar',
              audience: item.audience || 'Orang Tua & Siswa',
              approvalStatus: 'approved',
              isPublished: true,
              notes: item.description || item.content || item.notes || '',
            })
          }
        })
      }
    }

    // 2. Referensi Sistem Read-Only: Master Tahun Ajaran (hanya internal)
    if (!isParentOrStudent) {
      try {
        const resTahun = await tahunAjaranService.getDaftar({ per_page: 50 })
        const listTahun = resTahun?.data?.data || resTahun?.data || []
        if (Array.isArray(listTahun)) {
          listTahun.forEach((t) => {
            if (t.start_date && t.end_date) {
              collected.push({
                id: `api-ta-${t.id}`,
                source: 'system_academic_year',
                isSystemDerived: true,
                title: `Tahun Ajaran ${t.name} ${t.is_active ? '(Aktif)' : ''}`.trim(),
                category: 'mulai_kbm',
                customCategoryLabel: '',
                color: 'emerald',
                startDate: normalizeDateStr(t.start_date),
                endDate: normalizeDateStr(t.end_date),
                unit: 'Semua Unit',
                scope: 'foundation',
                program_type: 'all',
                event_kind: 'academic_agenda',
                targetModule: '/dashboard/master-tahun-ajaran',
                audience: 'Semua Civitas',
                approvalStatus: 'approved',
                isPublished: true,
                isRuleChange: false,
                notes: t.keterangan || `Periode resmi akademik tahun ajaran ${t.name}`,
              })
            }
          })
        }
      } catch {
        // Abaikan bila tidak memiliki akses master tahun ajaran
      }
    }

    return collected.sort((a, b) => (a.startDate > b.startDate ? 1 : -1))
  },

  /**
   * Menyimpan atau memperbarui agenda langsung ke Central Calendar API.
   */
  simpanEvent: async (payload) => {
    const startDate = normalizeDateStr(payload.startDate || payload.start_date)
    const endDate = normalizeDateStr(payload.endDate || payload.end_date || startDate)
    const { academic_year_id, semester_id } = await resolveAcademicYearAndSemester(
      startDate,
      payload.academic_year_id
    )

    if (!academic_year_id) {
      throw new Error('Tahun Ajaran aktif belum tersedia untuk menyimpan agenda.')
    }

    const { scope, education_unit_id } = await resolveUnitSelection(
      payload.unit,
      payload.education_unit_id
    )

    const eventKind = payload.event_kind || mapCategoryToEventKind(payload.category)
    const isRuleChange = Boolean(
      payload.isRuleChange ||
        ['national_holiday', 'semester_holiday'].includes(eventKind) ||
        payload.is_instructional_day !== null && payload.is_instructional_day !== undefined ||
        payload.is_school_operational_day !== null && payload.is_school_operational_day !== undefined ||
        payload.is_boarding_operational_day !== null && payload.is_boarding_operational_day !== undefined ||
        payload.is_effective_day !== null && payload.is_effective_day !== undefined
    )

    const apiPayload = {
      academic_year_id,
      semester_id: payload.semester_id ?? semester_id ?? null,
      period_id: payload.period_id ?? null,
      education_unit_id: scope === 'unit' ? education_unit_id : null,
      parent_event_id: payload.parent_event_id ?? null,
      scope,
      program_type: payload.program_type || 'all',
      event_kind: eventKind,
      category_code: payload.category || payload.category_code || 'kegiatan',
      title: String(payload.title || '').trim(),
      description: payload.notes ?? payload.description ?? null,
      start_date: startDate,
      end_date: endDate,
      time_start: payload.timeStart || payload.time_start || null,
      time_end: payload.timeEnd || payload.time_end || null,
      is_instructional_day: isRuleChange ? (payload.is_instructional_day ?? null) : null,
      is_school_operational_day: isRuleChange ? (payload.is_school_operational_day ?? null) : null,
      is_boarding_operational_day: isRuleChange ? (payload.is_boarding_operational_day ?? null) : null,
      is_effective_day: isRuleChange ? (payload.is_effective_day ?? null) : null,
      color: payload.color || 'emerald',
      audience: payload.audience || 'Semua Civitas',
      target_module: payload.targetModule || payload.target_module || null,
      location: payload.location || null,
      reason: payload.reason || null,
      metadata: {
        ...(payload.metadata && typeof payload.metadata === 'object' ? payload.metadata : {}),
        ui_category: payload.category || 'kegiatan',
        custom_category_label: payload.customCategoryLabel || '',
        is_rule_change: isRuleChange,
      },
    }

    if (payload.id) {
      const { data } = await api.put(`/academic-calendar/events/${payload.id}`, apiPayload)
      return mapCentralEventToUi(data?.data || data)
    }

    const { data } = await api.post('/academic-calendar/events', apiPayload)
    return mapCentralEventToUi(data?.data || data)
  },

  submitEvent: async (id, reason = null) => {
    const { data } = await api.post(`/academic-calendar/events/${id}/submit`, { reason })
    return mapCentralEventToUi(data?.data || data)
  },

  approveEvent: async (id, reason = null) => {
    const { data } = await api.post(`/academic-calendar/events/${id}/approve`, { reason })
    return mapCentralEventToUi(data?.data || data)
  },

  rejectEvent: async (id, reason) => {
    const { data } = await api.post(`/academic-calendar/events/${id}/reject`, { reason })
    return mapCentralEventToUi(data?.data || data)
  },

  /**
   * Mengarsipkan (soft-delete) agenda di Central Calendar API.
   */
  hapusEvent: async (id, reason = null) => {
    const { data } = await api.delete(`/academic-calendar/events/${id}`, {
      data: { reason },
    })
    return data
  },

  /**
   * Migrasi aman agenda lama dari localStorage ke Central Calendar API (Fase 2.6).
   * Tidak menghapus data lokal; membuat backup terlebih dahulu dan memverifikasi per item.
   */
  migrateLegacyLocalEvents: async () => {
    const localItems = academicCalendarService.getLegacyLocalEvents()
    const summary = {
      total: localItems.length,
      migrated: 0,
      already_exists: 0,
      needs_review: 0,
      failed: 0,
      items: [],
    }

    if (localItems.length === 0) {
      return summary
    }

    // Buat backup eksplisit sebelum migrasi tanpa menghapus data lama
    try {
      localStorage.setItem(
        `${USER_EVENTS_KEY}_backup`,
        JSON.stringify({
          backed_up_at: new Date().toISOString(),
          count: localItems.length,
          items: localItems,
        })
      )
    } catch {
      // Abaikan error quota storage
    }

    // Ambil daftar agenda Central Calendar untuk pengecekan idempotensi
    let existingEvents = []
    try {
      const { data: res } = await api.get('/academic-calendar/events', { params: { per_page: 200 } })
      existingEvents = Array.isArray(res?.data) ? res.data : []
    } catch {
      existingEvents = []
    }

    for (const raw of localItems) {
      const legacyId = String(raw?.id || '')
      const title = String(raw?.title || '').trim()
      const startDate = normalizeDateStr(raw?.startDate || raw?.start_date)
      const endDate = normalizeDateStr(raw?.endDate || raw?.end_date || startDate)

      if (!title || !startDate) {
        summary.needs_review++
        summary.items.push({
          id: legacyId,
          title: title || '(Tanpa Judul)',
          status: 'needs_review',
          reason: 'Judul atau tanggal mulai kosong.',
        })
        continue
      }

      const duplicate = existingEvents.find((ev) => {
        const metaLegacyId = ev?.metadata?.legacy_local_id
        if (legacyId && metaLegacyId && String(metaLegacyId) === legacyId) return true
        return (
          String(ev?.title || '').trim().toLowerCase() === title.toLowerCase() &&
          normalizeDateStr(ev?.start_date) === startDate &&
          normalizeDateStr(ev?.end_date || ev?.start_date) === endDate
        )
      })

      if (duplicate) {
        summary.already_exists++
        summary.items.push({
          id: legacyId,
          server_id: duplicate.id,
          title,
          status: 'already_exists',
          reason: 'Sudah tersedia di Central Calendar.',
        })
        continue
      }

      try {
        const created = await academicCalendarService.simpanEvent({
          title,
          notes: raw?.notes || '',
          category: raw?.category || 'kegiatan',
          customCategoryLabel: raw?.customCategoryLabel || '',
          unit: raw?.unit || 'Semua Unit',
          startDate,
          endDate,
          color: raw?.color || 'emerald',
          audience: raw?.audience || 'Semua Civitas',
          targetModule: raw?.targetModule || '',
          metadata: {
            legacy_local_id: legacyId,
            migrated_from: 'local_storage',
          },
        })
        existingEvents.push({
          id: created.id,
          title: created.title,
          start_date: created.startDate,
          end_date: created.endDate,
          metadata: created.metadata,
        })
        summary.migrated++
        summary.items.push({
          id: legacyId,
          server_id: created.id,
          title,
          status: 'migrated',
          reason: 'Berhasil disimpan dan diverifikasi server.',
        })
      } catch (err) {
        summary.failed++
        summary.items.push({
          id: legacyId,
          title,
          status: 'failed',
          reason: err?.response?.data?.message || err?.message || 'Gagal menyimpan ke server.',
        })
      }
    }

    return summary
  },
}
