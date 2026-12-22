import AppPagination from '../components/app/AppPagination'
import React, { useState, useEffect, useCallback, useMemo } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
 Search,
 RefreshCw,
 Building2,
 UserCheck,
 Users,
 GraduationCap,
 HeartHandshake,
 Sparkles,
 School,
 Layers,
 ArrowRight,
 AlertCircle,
 TrendingUp,
 Eye,
 Key,
 ShieldCheck,
 UserX,
 FileSpreadsheet,
 FileText,
  CheckCircle2,
  Calculator,
} from 'lucide-react'
import { globalToast } from './app/ToastProvider'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import { useDebounce } from '../hooks/useDebounce'
import AppModal from './app/AppModal'
import AppBadge from './app/AppBadge'
import AppDataTable from './app/AppDataTable'
import AppEmptyState from './app/AppEmptyState'
import PersonIdentityCell from './ui/PersonIdentityCell'
import { Button } from './ui/button'
import { Skeleton } from './ui/skeleton'
import KpiDetailDrawer from './KpiDetailDrawer'
import HeroUiFilterSelect from './ui/HeroUiFilterSelect'

const MODAL_CONFIGS = {
 unit_pendidikan: {
 title: 'Data Unit Pendidikan',
 subtitle: 'Ringkasan Seluruh Unit Pendidikan Aktif Yayasan',
 icon: Building2,
 endpoint: '/foundation/units',
 linkTo: '/dashboard/master/unit-pendidikan',
 },
 guru: {
 title: 'Data Guru & Tenaga Pendidik',
 subtitle: 'Daftar Tenaga Pendidik Aktif di Seluruh Unit',
 icon: UserCheck,
 endpoint: '/foundation/teachers',
 linkTo: '/dashboard/master/guru',
 },
 total_teachers: {
 title: 'Data Guru Pengajar',
 subtitle: 'Daftar Tenaga Pendidik / Guru Aktif Mengajar di Seluruh Unit',
 icon: GraduationCap,
 endpoint: '/foundation/employees',
 defaultParams: { role_type: 'guru_pengajar' },
 linkTo: '/dashboard/master/guru',
 },
 pegawai: {
 title: 'Data Pegawai & Tendik',
 subtitle: 'Daftar Seluruh Pegawai dan Staf Kependidikan',
 icon: Users,
 endpoint: '/foundation/employees',
 linkTo: '/dashboard/master/pegawai',
 },
 tendik: {
 title: 'Data Tenaga Kependidikan (Tendik)',
 subtitle: 'Daftar Staf Administrasi, Operasional, dan Teknis Unit',
 icon: Users,
 endpoint: '/foundation/employees',
 defaultParams: { role_type: 'tendik' },
 linkTo: '/dashboard/master/pegawai',
 },
 siswa: {
 title: 'Data Siswa Aktif',
 subtitle: 'Daftar Peserta Didik Aktif Terdaftar',
 icon: GraduationCap,
 endpoint: '/foundation/students',
 defaultParams: { status: 'aktif' },
 linkTo: '/dashboard/master/siswa',
 },
 orang_tua: {
 title: 'Data Orang Tua / Wali',
 subtitle: 'Daftar Orang Tua dan Wali Murid Terdaftar',
 icon: HeartHandshake,
 endpoint: '/foundation/parents',
 linkTo: '/dashboard/master/orang-tua',
 },
 alumni: {
 title: 'Data Alumni',
 subtitle: 'Daftar Peserta Didik yang Telah Lulus',
 icon: Sparkles,
 endpoint: '/foundation/alumni',
 linkTo: '/dashboard/master/alumni',
 },
 kelas: {
 title: 'Data Kelas',
 subtitle: 'Daftar Ruang Kelas pada Tahun Ajaran Aktif',
 icon: School,
 endpoint: '/foundation/classes',
 linkTo: '/dashboard/akademik/kelas',
 },
 rombel: {
 title: 'Data Rombongan Belajar (Rombel)',
 subtitle: 'Daftar Rombel & Kapasitas Peserta Didik',
 icon: Layers,
 endpoint: '/foundation/rombel',
 linkTo: '/dashboard/akademik/rombel',
 },
 pengguna: {
 title: 'Data Pengguna Sistem Aktif',
 subtitle: 'Daftar Akun Aktif yang Dapat Mengakses Sistem',
 icon: ShieldCheck,
 endpoint: '/hak-akses/users',
 defaultParams: { status: 'aktif' },
 linkTo: '/dashboard/hak-akses',
 },
 role: {
 title: 'Data Role Terdaftar',
 subtitle: 'Daftar Role dan Cakupan Hak Akses Sistem',
 icon: Key,
 endpoint: '/hak-akses/roles',
 linkTo: '/dashboard/hak-akses',
 },
 pengguna_tanpa_role: {
 title: 'Data User Tanpa Role',
 subtitle: 'Daftar Akun yang Belum Memiliki Role Sistem',
 icon: UserX,
 endpoint: '/hak-akses/users',
 defaultParams: { role_status: 'without_role' },
 linkTo: '/dashboard/hak-akses',
 },
 laporan_lintas_unit: {
 title: 'Laporan Lintas Unit Pendidikan',
 subtitle: 'Rekapitulasi Data & Ekspor Laporan Lintas Unit',
 icon: FileSpreadsheet,
 endpoint: '/foundation/units',
 linkTo: '/dashboard/yayasan/laporan',
 },
 total_konseling: {
 title: 'Data Catatan Konseling BK',
 subtitle: 'Daftar Catatan & Pendampingan Konseling Siswa Terproteksi',
 icon: FileText,
 endpoint: '/teacher/student-notes',
 linkTo: '/portal-guru/workspace',
 },
 kehadiran_guru: {
 title: 'Data Kehadiran Guru Mengajar Hari Ini',
 subtitle: 'Rincian Sesi Kehadiran Guru Mengajar dan Presensi Kelas Hari Ini',
 icon: UserCheck,
 endpoint: '/foundation/teachers',
 linkTo: '/dashboard/laporan-absensi',
 formula: 'Persentase Kehadiran Guru = (Sesi Guru Hadir Mengajar / Total Sesi Terjadwal) × 100%',
 numeratorLabel: 'Sesi Guru Hadir Mengajar',
 denominatorLabel: 'Total Sesi Terjadwal Hari Ini',
 },
 kehadiran_siswa: {
 title: 'Data Kehadiran Siswa Hari Ini',
 subtitle: 'Rincian Presensi Kedatangan dan Ketidakhadiran Siswa di Seluruh Unit',
 icon: Users,
 endpoint: '/foundation/students',
 linkTo: '/dashboard/rekap-absensi-gerbang',
 formula: 'Persentase Kehadiran Siswa = (Siswa Aktif Hadir / Total Siswa Aktif Terdaftar) × 100%',
 numeratorLabel: 'Siswa Aktif Hadir Hari Ini',
 denominatorLabel: 'Total Populasi Siswa Aktif',
 },
 monitoring_ibadah: {
 title: 'Data Monitoring Ibadah Harian Santri',
 subtitle: 'Rincian Evaluasi Mutaba’ah Yaumiyyah (Shalat, Tilawah, Muraja’ah)',
 icon: HeartHandshake,
 endpoint: '/foundation/students',
 linkTo: '/dashboard/monitoring-tahfizh-ibadah-non-pesantren',
 formula: 'Tingkat Kepatuhan Ibadah = (Entri Ibadah Terlaksana / Total Target Jurnal Siswa) × 100%',
 numeratorLabel: 'Entri Ibadah Terlaksana',
 denominatorLabel: 'Total Target Jurnal Siswa',
 },
 input_nilai: {
 title: 'Data Rekap & Leger Nilai Akademik',
 subtitle: 'Rincian Entri Nilai Siswa, Leger Nilai Akhir, dan KKM per Rombel',
 icon: CheckCircle2,
 endpoint: '/foundation/classes',
 linkTo: '/dashboard/laporan-akademik',
 formula: 'Ketuntasan Leger Akademik = (Siswa Nilai Akhir ≥ KKM / Total Catatan Nilai) × 100%',
 numeratorLabel: 'Catatan Siswa Tuntas',
 denominatorLabel: 'Total Catatan Nilai di Leger',
 },
 input_tahfiz: {
 title: 'Data Setoran Tahfizh Al-Qur’an Hari Ini',
 subtitle: 'Rincian Setoran Hafalan Baru (Ziyadah), Muraja’ah, dan Ujian Juz',
 icon: Sparkles,
 endpoint: '/foundation/students',
 linkTo: '/dashboard/laporan-tahfizh',
 formula: 'Capaian Tahfizh = (Setoran Hafalan Hari Ini / Total Santri Binaan) × 100%',
 numeratorLabel: 'Setoran Hafalan Tercatat',
 denominatorLabel: 'Total Santri Terdaftar',
 },
 input_mutabaah: {
 title: 'Data Jurnal Mutaba’ah Siswa Hari Ini',
 subtitle: 'Rincian Jurnal Ibadah Harian Siswa Terverifikasi',
 icon: HeartHandshake,
 endpoint: '/foundation/students',
 linkTo: '/dashboard/monitoring-tahfizh-ibadah-non-pesantren',
 formula: 'Tingkat Partisipasi Jurnal = (Jurnal Terisi Hari Ini / Total Siswa Aktif) × 100%',
 numeratorLabel: 'Jurnal Terisi Hari Ini',
 denominatorLabel: 'Total Siswa Aktif',
 },
}

const KEY_ALIASES = {
 total_units: 'unit_pendidikan',
 total_unit: 'unit_pendidikan',
 unit: 'unit_pendidikan',
 units: 'unit_pendidikan',
 active_units: 'unit_pendidikan',
 unit_pendidikan: 'unit_pendidikan',

 total_teachers: 'total_teachers',
 total_guru: 'guru',
 teachers: 'guru',
 pegawai_guru: 'pegawai',

 total_employees: 'pegawai',
 total_pegawai: 'pegawai',
 employees: 'pegawai',
 total_tendik: 'tendik',
 tendik: 'tendik',
 total_users: 'pengguna',
 active_users: 'pengguna',
 users: 'pengguna',

 total_students: 'siswa',
 total_siswa: 'siswa',
 total_siswa_aktif: 'siswa',
 students: 'siswa',
 santri_binaan: 'siswa',
 total_siswa_binaan: 'siswa',

 total_parents: 'orang_tua',
 total_ortu: 'orang_tua',
 parents: 'orang_tua',

 total_alumni: 'alumni',

 total_classes: 'kelas',
 total_kelas: 'kelas',
 classes: 'kelas',

 total_rombel: 'rombel',
 rombel: 'rombel',

 active_roles: 'role',
 roles: 'role',

 users_without_role: 'pengguna_tanpa_role',
 laporan: 'laporan_lintas_unit',
 laporan_lintas_unit: 'laporan_lintas_unit',
 total_konseling: 'total_konseling',

 kehadiran_guru: 'kehadiran_guru',
 kehadiran_siswa: 'kehadiran_siswa',
 monitoring_ibadah: 'monitoring_ibadah',
 input_nilai: 'input_nilai',
 input_tahfiz: 'input_tahfiz',
 input_mutabaah: 'input_mutabaah',
}

const kpiDataCache = new Map()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 menit
let cachedUnitsByUser = { userId: null, list: null }

export default function KpiQuickViewModal({ type, isOpen, onClose, initialUnitId }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const resolvedType = KEY_ALIASES[type] || type
  const config = MODAL_CONFIGS[resolvedType]

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [items, setItems] = useState([])
  const [stats, setStats] = useState(null)
  const [paginationMeta, setPaginationMeta] = useState(null)
  const [units, setUnits] = useState(
    cachedUnitsByUser.userId === (user?.id || null) && cachedUnitsByUser.list ? cachedUnitsByUser.list : []
  )

  // Sorting & Filters
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)
  const [selectedUnit, setSelectedUnit] = useState(initialUnitId || 'all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [sortConfig, setSortConfig] = useState({ key: '', direction: 'asc' })

  useEffect(() => {
    if (isOpen && initialUnitId) {
      setSelectedUnit(initialUnitId)
    }
  }, [isOpen, initialUnitId])

  // Reset page to 1 whenever filters change
  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, selectedUnit, selectedStatus, resolvedType, perPage])

  // Row Detail Drawer State
  const [selectedDetailId, setSelectedDetailId] = useState(null)
  const [selectedDetailType, setSelectedDetailType] = useState(null)

  // Role & Permission check for "Lihat Detail" button & safe endpoint scoping
  const userRoles = user?.roles || []
  const userPermissions = user?.permissions || []
  const canAccessFoundation =
    Boolean(user?.is_superadmin) ||
    userRoles.some((r) => ['Super Admin', 'Superadmin', 'Admin', 'Administrator'].includes(r)) ||
    userPermissions.some((p) =>
      ['foundation.dashboard.view', 'dashboard.kepala-sekolah.view', 'dashboard.divisi-pendidikan.view'].includes(p)
    )
  const canAccessHakAkses =
    Boolean(user?.is_superadmin) ||
    userRoles.some((r) => ['Super Admin', 'Superadmin', 'Admin', 'Administrator'].includes(r)) ||
    userPermissions.some((p) => ['sistem.hak_akses', 'employee.role_access.manage'].includes(p))

  const resolvedEndpoint = useMemo(() => {
    if (!config) return ''
    if (!canAccessFoundation) {
      if (config.endpoint === '/foundation/students') return '/students'
      if (config.endpoint === '/foundation/employees' || config.endpoint === '/foundation/teachers') {
        return '/employees'
      }
      if (config.endpoint === '/foundation/units') return '/education-units'
    }
    if (!canAccessHakAkses && config.endpoint === '/hak-akses/users') {
      return '/dashboard/operator/users'
    }
    return config.endpoint
  }, [config, canAccessFoundation, canAccessHakAkses])

  const canAccessDetail =
    userRoles.some((r) =>
      ['Super Admin', 'Ketua Yayasan', 'Kepala Sekolah', 'Administrator', 'Admin', 'Operator', 'Staf', 'Guru', 'Guru BK'].includes(r)
    ) || userPermissions.length > 0
  const canNavigateDetail = Boolean(
    canAccessDetail &&
    config?.linkTo &&
    (!config.linkTo.includes('hak-akses') || canAccessHakAkses)
  )

  // Fetch Units for Filter Dropdown with per-user cache
  useEffect(() => {
    if (isOpen) {
      const uid = user?.id || null
      if (cachedUnitsByUser.userId === uid && cachedUnitsByUser.list && cachedUnitsByUser.list.length > 0) {
        setUnits(cachedUnitsByUser.list)
        return
      }
      api.get('/education-units', { params: { per_page: 100 } })
        .then((res) => {
          const raw = res.data?.data || []
          const list = Array.isArray(raw) ? raw : raw.data || []
          cachedUnitsByUser = { userId: uid, list }
          setUnits(list)
        })
        .catch(() => {})
    }
  }, [isOpen, user?.id])

  // Fetch Main Table & Stats Data with memory cache & server-side pagination
  const fetchData = useCallback(async () => {
    if (!config) return
    const targetEndpoint = resolvedEndpoint || config.endpoint
    const cacheKey = `${resolvedType}_${targetEndpoint}_${debouncedSearch}_${selectedUnit}_${selectedStatus}_${page}_${perPage}`
    const cached = kpiDataCache.get(cacheKey)
    const isFresh = cached && Date.now() - cached.timestamp < CACHE_TTL_MS

    if (cached) {
      setItems(cached.items)
      setStats(cached.stats)
      setPaginationMeta(cached.pagination)
      setLoading(false)
      if (isFresh) return
    } else {
      setLoading(true)
    }
    setError(false)

    try {
      const defaultParams = {
        ...(config.defaultParams || {}),
        ...(resolvedType === 'active_units' ? { status: 'aktif' } : {}),
      }
      const params = {
        ...defaultParams,
        search: debouncedSearch || undefined,
        unit_id: selectedUnit !== 'all' ? selectedUnit : undefined,
        ...(selectedStatus !== 'all' ? { status: selectedStatus } : {}),
        page,
        per_page: perPage,
      }

      const res = await api.get(resolvedEndpoint || config.endpoint, { params })
      const resData = res.data

      let dataList = []
      let summaryData = null
      let pagination = null

      if (resData && typeof resData === 'object') {
        if (Array.isArray(resData.data) && typeof resData.total === 'number') {
          dataList = resData.data
          pagination = {
            current_page: resData.current_page || page,
            last_page: resData.last_page || 1,
            total: resData.total,
            per_page: resData.per_page || perPage,
            from: resData.from ?? ((page - 1) * perPage + 1),
            to: resData.to ?? Math.min(page * perPage, resData.total),
            isServerPaginated: true,
          }
        } else if (resData.data && typeof resData.data === 'object' && Array.isArray(resData.data.data) && typeof resData.data.total === 'number') {
          dataList = resData.data.data
          pagination = {
            current_page: resData.data.current_page || page,
            last_page: resData.data.last_page || 1,
            total: resData.data.total,
            per_page: resData.data.per_page || perPage,
            from: resData.data.from ?? ((page - 1) * perPage + 1),
            to: resData.data.to ?? Math.min(page * perPage, resData.data.total),
            isServerPaginated: true,
          }
        } else if (Array.isArray(resData.data) && resData.meta && typeof resData.meta.total === 'number') {
          dataList = resData.data
          pagination = {
            current_page: resData.meta.current_page || page,
            last_page: resData.meta.last_page || 1,
            total: resData.meta.total,
            per_page: resData.meta.per_page || perPage,
            from: resData.meta.from ?? ((page - 1) * perPage + 1),
            to: resData.meta.to ?? Math.min(page * perPage, resData.meta.total),
            isServerPaginated: true,
          }
        } else if (Array.isArray(resData.data)) {
          dataList = resData.data
        } else if (Array.isArray(resData)) {
          dataList = resData
        } else if (resData.data?.items && Array.isArray(resData.data.items)) {
          dataList = resData.data.items
        }
        summaryData = resData.summary || resData.data?.summary || resData.meta || null
      } else if (Array.isArray(resData)) {
        dataList = resData
      }

      kpiDataCache.set(cacheKey, {
        items: dataList,
        stats: summaryData,
        pagination,
        timestamp: Date.now(),
      })

      setItems(dataList)
      setStats(summaryData)
      setPaginationMeta(pagination)
    } catch (err) {
      console.error(`Failed to fetch ${resolvedType} data for modal:`, err)
      if (!cached) setError(true)
    } finally {
      setLoading(false)
    }
  }, [config, resolvedType, resolvedEndpoint, debouncedSearch, selectedUnit, selectedStatus, page, perPage])

  useEffect(() => {
    if (isOpen && resolvedType) {
      fetchData()
    } else {
      setItems([])
      setStats(null)
      setPaginationMeta(null)
      setSearch('')
      setSelectedUnit(initialUnitId || 'all')
      setSelectedStatus('all')
      setSortConfig({ key: '', direction: 'asc' })
      setPage(1)
      setError(false)
      setSelectedDetailId(null)
    }
  }, [isOpen, resolvedType, fetchData])

  // Escape key handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        if (selectedDetailId) {
          setSelectedDetailId(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, selectedDetailId, onClose])

  const filteredItems = (Array.isArray(items) ? items : []).filter((row) => {
    if (paginationMeta?.isServerPaginated) return true
    if (!debouncedSearch) return true
    const q = debouncedSearch.toLowerCase()
    const nameStr = String(row.name || row.nama || row.full_name || row.judul || '').toLowerCase()
    const codeStr = String(row.code || row.kode || row.niy || row.nisn || '').toLowerCase()
    const jenisStr = String(row.jenis_unit || row.level || row.location || row.kepala_sekolah || '').toLowerCase()
    return nameStr.includes(q) || codeStr.includes(q) || jenisStr.includes(q)
  })

  const effectivePaginationMeta = paginationMeta?.isServerPaginated
    ? paginationMeta
    : {
        current_page: page,
        last_page: Math.max(1, Math.ceil(filteredItems.length / perPage)),
        total: filteredItems.length,
        per_page: perPage,
        from: filteredItems.length > 0 ? (page - 1) * perPage + 1 : 0,
        to: Math.min(page * perPage, filteredItems.length),
        isServerPaginated: false,
      }

  const rawDisplayItems =
    paginationMeta?.isServerPaginated && items.length <= perPage
      ? items
      : filteredItems.slice((page - 1) * perPage, page * perPage)

  const getSortValue = (row, key) => {
    if (!row || !key) return ''
    switch (key) {
      case 'unit':
        return row.unit?.name || row.education_unit?.name || row.unit_pendidikan?.name || row.unit?.code || ''
      case 'jabatan':
        return row.position?.nama_jabatan || row.position?.name || row.jabatan || ''
      case 'kelas':
        return row.kelas?.nama_kelas || row.school_class?.name || ''
      case 'roles':
        return (row.roles || []).map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean).join(', ')
      default:
        return row[key] ?? ''
    }
  }

  const displayItems = useMemo(() => {
    if (!sortConfig.key) return rawDisplayItems
    const dir = sortConfig.direction === 'desc' ? -1 : 1
    return [...rawDisplayItems].sort((a, b) => {
      const va = getSortValue(a, sortConfig.key)
      const vb = getSortValue(b, sortConfig.key)
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
      return String(va ?? '').localeCompare(String(vb ?? ''), 'id', { numeric: true, sensitivity: 'base' }) * dir
    })
  }, [rawDisplayItems, sortConfig])

  if (!isOpen || !config) return null

  const IconComponent = config.icon || Building2

  const handleSort = (key, direction) => {
    setSortConfig((prev) => ({
      key,
      direction: direction || (prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'),
    }))
  }

  const lockedUnitObj =
    units.find((u) => String(u.id) === String(selectedUnit)) || (units.length === 1 ? units[0] : null)
  const isUnitLocked = !canAccessFoundation && (units.length <= 1 || Boolean(initialUnitId))

  const handleExportCsv = () => {
    const source = filteredItems.length > 0 ? filteredItems : items
    if (!source || source.length === 0) return
    const sampleKeys = Object.keys(source[0]).filter((k) => {
      const v = source[0][k]
      return v === null || typeof v !== 'object'
    })
    const headers = sampleKeys.length > 0 ? sampleKeys : ['id']
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const csvRows = [
      headers.map(escapeCell).join(','),
      ...source.map((row) => headers.map((h) => escapeCell(row?.[h])).join(',')),
    ]
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${String(config.title || 'rincian-kpi').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    globalToast.success('Unduh CSV Berhasil', `${source.length} data ${config.title || 'KPI'} berhasil diunduh.`)
  }

  const handleOpenRowDetail = (rowId) => {
    setSelectedDetailType(resolvedType)
    setSelectedDetailId(rowId)
  }

  return (
    <>
      <AppModal
        isOpen={isOpen}
        onClose={onClose}
        maxWidth="max-w-6xl"
        zIndex={60}
        title={config.title}
        badge="Data Terkini"
        description={`${isUnitLocked && lockedUnitObj?.name ? `Khusus Unit ${lockedUnitObj.name} · ` : ''}${config.subtitle}`}
        icon={IconComponent}
        footer={
          <div className="flex w-full flex-col gap-3">
            {/* Top row of footer: Pagination & Items per page */}
            {effectivePaginationMeta.total > 0 && (
              <div className="border-b border-emerald-200/80 dark:border-emerald-800/80 pb-3">
                <AppPagination
                  currentPage={effectivePaginationMeta.current_page}
                  totalPages={effectivePaginationMeta.last_page}
                  totalItems={effectivePaginationMeta.total || 0}
                  itemsPerPage={perPage}
                  onPageChange={(newPage) => setPage(newPage)}
                  onItemsPerPageChange={(val) => { setPerPage(val === 'all' ? 9999 : Number(val) || 10); setPage(1) }}
                />
              </div>
            )}

            {/* Bottom row of footer: Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:inline">
                Gunakan filter di atas untuk mempersempit pencarian
              </span>
              <div className="flex items-center flex-wrap gap-2 sm:ml-auto">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="h-9.5 px-4 rounded-xl border border-emerald-700 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm text-xs font-black transition-all cursor-pointer active:scale-95"
                  >
                    Unduh CSV
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
                >
                  Tutup
                </button>

                <button
                  type="button"
                  onClick={fetchData}
                  disabled={loading}
                  className="h-9.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-sky-700 shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>

                {canNavigateDetail && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      navigate(config.linkTo)
                    }}
                    className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border border-emerald-700 shadow-md shadow-emerald-600/20"
                  >
                    <span>Lihat Detail</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          {/* BANNER TRANSPARANSI FORMULA KPI */}
          <RenderKpiFormulaBanner
            config={config}
            canAccessDetail={canNavigateDetail}
            onGoToDetail={() => {
              onClose()
              navigate(config.linkTo)
            }}
          />

          {/* 1. TOP SUMMARY CARDS & SPARKLINE OVERVIEW */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch">
            <RenderStatsOverview type={resolvedType} items={paginationMeta?.isServerPaginated ? items : filteredItems} stats={{ ...stats, total: effectivePaginationMeta.total ?? stats?.total }} loading={loading} />
          </div>

          {/* 2. SEARCH & FILTER BAR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F2FBF7] border-2 border-emerald-200/80 dark:bg-slate-900/60 dark:border-emerald-800/60">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Cari ${config.title.replace(/^Data\s+/i, '').toLowerCase()}...`}
                className="h-10 w-full pl-10 pr-8 text-xs font-bold bg-white dark:bg-slate-900 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-slate-800 dark:text-slate-100 shadow-xs transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!['unit_pendidikan', 'role', 'pengguna', 'pengguna_tanpa_role', 'total_konseling'].includes(resolvedType) && units.length > 0 && (
                <div className="w-full sm:w-44">
                  <HeroUiFilterSelect
                    size="sm"
                    value={isUnitLocked && lockedUnitObj ? String(lockedUnitObj.id) : String(selectedUnit)}
                    onChange={(val) => !isUnitLocked && setSelectedUnit(val)}
                    disabled={isUnitLocked}
                    options={isUnitLocked
                      ? units.map((u) => ({
                          value: String(u.id),
                          label: u.name || u.code,
                        }))
                      : [
                          { value: 'all', label: 'Semua Unit' },
                          ...units.map((u) => ({
                            value: String(u.id),
                            label: u.name || u.code,
                          })),
                        ]}
                    placeholder={isUnitLocked ? (lockedUnitObj?.name || 'Unit Aktif') : 'Semua Unit'}
                    aria-label="Filter Unit Pendidikan"
                  />
                </div>
              )}

              {resolvedType !== 'role' && resolvedType !== 'pengguna_tanpa_role' && (
                <div className="w-full sm:w-44 shrink-0">
                  <HeroUiFilterSelect
                    size="sm"
                    value={selectedStatus}
                    onChange={(val) => setSelectedStatus(val)}
                    options={[
                      { value: 'all', label: 'Semua Status' },
                      { value: 'aktif', label: 'Aktif' },
                      { value: 'nonaktif', label: 'Nonaktif' },
                    ]}
                    placeholder="Semua Status"
                    aria-label="Filter Status"
                  />
                </div>
              )}
            </div>
          </div>

          {/* 3. CONTENT TABLE PREVIEW / SKELETON / ERROR / EMPTY STATE */}
          {loading ? (
            <RenderTableSkeleton />
          ) : error ? (
            <div className="flex flex-col items-center justify-center p-8 text-center rounded-2xl border-2 border-rose-300 dark:border-rose-800/80 bg-white dark:bg-card-dark shadow-sm">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-600 text-white mb-3 shadow-xs">
                <AlertCircle className="h-6 w-6 text-white" />
              </div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">Data tidak dapat dimuat</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                Terjadi kesalahan saat mengunduh data dari server. Silakan coba beberapa saat lagi.
              </p>
              <Button variant="danger" size="sm" onClick={fetchData} className="mt-4 gap-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl">
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Coba Lagi</span>
              </Button>
            </div>
          ) : items.length === 0 ? (
            <AppEmptyState
              icon={IconComponent}
              title="Belum Ada Data"
              description={`Tidak ada ${config.title.toLowerCase()} yang sesuai dengan filter pencarian.`}
            />
          ) : (
            <RenderKpiTable
              type={resolvedType}
              items={displayItems}
              fromIndex={effectivePaginationMeta.from || 1}
              onViewDetail={handleOpenRowDetail}
              sortConfig={sortConfig}
              onSort={handleSort}
            />
          )}
        </div>
      </AppModal>

 {/* ITEM DETAIL DRAWER (PANEL SAMPING KANAN) */}
 <KpiDetailDrawer
 type={selectedDetailType}
 id={selectedDetailId}
 isOpen={Boolean(selectedDetailId)}
 onClose={() => setSelectedDetailId(null)}
 />
 </>
 )
}

KpiQuickViewModal.propTypes = {
 type: PropTypes.string,
 isOpen: PropTypes.bool.isRequired,
 onClose: PropTypes.func.isRequired,
}

// Sub-component: KPI Formula Transparency Banner
function RenderKpiFormulaBanner({ config, canAccessDetail, onGoToDetail }) {
 if (!config || !config.formula) return null

 return (
 <div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] p-4 dark:border-emerald-700/80 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900 shadow-md shadow-emerald-500/10">
 <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
 <div className="space-y-1.5">
 <div className="flex items-center gap-2">
 <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
 <Calculator className="h-3.5 w-3.5" />
 </span>
 <h4 className="text-xs font-black uppercase tracking-wider text-emerald-950 dark:text-emerald-200">
 Transparansi Formula & Sumber Data KPI
 </h4>
 </div>
 <p className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 pl-8">
 {config.formula}
 </p>
 </div>

 <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 pl-8 md:pl-0">
 {config.numeratorLabel && (
 <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 dark:bg-slate-800/80 px-2.5 py-1 border border-emerald-200/80 dark:border-emerald-800/60">
 <span className="text-slate-400">Pembilang:</span>
 <strong className="text-emerald-700 dark:text-emerald-300">{config.numeratorLabel}</strong>
 </span>
 )}
 {config.denominatorLabel && (
 <span className="inline-flex items-center gap-1 rounded-lg bg-white/80 dark:bg-slate-800/80 px-2.5 py-1 border border-emerald-200/80 dark:border-emerald-800/60">
 <span className="text-slate-400">Penyebut:</span>
 <strong className="text-slate-800 dark:text-slate-200">{config.denominatorLabel}</strong>
 </span>
 )}
 {canAccessDetail && config.linkTo && (
 <button
 type="button"
 onClick={onGoToDetail}
 className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black px-3 py-1.5 text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
 >
 <span>Telusuri Sumber</span>
 <ArrowRight className="h-3 w-3" />
 </button>
 )}
 </div>
 </div>
 </div>
 )
}

RenderKpiFormulaBanner.propTypes = {
 config: PropTypes.object,
 canAccessDetail: PropTypes.bool,
 onGoToDetail: PropTypes.func.isRequired,
}

// Sub-component: Statistics Summary Cards + Sparkline Badges
function RenderStatsOverview({ type, items, stats, loading }) {
 if (loading) {
 return [1, 2, 3, 4].map((i) => (
 <div key={i} className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-700/80 space-y-2">
 <Skeleton className="h-3 w-20" />
 <Skeleton className="h-6 w-12" />
 </div>
 ))
 }

 const statCardsMap = {
 unit_pendidikan: [
 { label: 'Total Unit', val: stats?.total ?? items.length, trend: 'Aktif', color: 'text-emerald-600' },
 { label: 'Unit Aktif', val: items.filter((u) => u.is_active).length, trend: `${items.length > 0 ? Math.round((items.filter((u) => u.is_active).length / items.length) * 100) : 100}%`, color: 'text-blue-600' },
 { label: 'Total Guru', val: items.reduce((acc, u) => acc + Number(u.guru_count || 0), 0), trend: 'SDM', color: 'text-purple-600' },
 { label: 'Total Siswa', val: items.reduce((acc, u) => acc + Number(u.siswa_aktif_count || 0), 0), trend: 'Siswa', color: 'text-amber-600' },
 ],
 guru: [
 { label: 'Total Guru', val: stats?.total ?? items.length, trend: 'Pendidik', color: 'text-emerald-600' },
 { label: 'Guru Aktif', val: stats?.aktif ?? items.filter((g) => (g.status || '').toLowerCase() === 'aktif' || (g.status || '').toLowerCase() === 'active' || !g.status).length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Guru Tetap', val: stats?.tetap ?? items.filter((g) => (g.status_pegawai || '').toLowerCase().includes('tetap')).length, trend: 'Tetap', color: 'text-indigo-600' },
 { label: 'Guru Honorer', val: stats?.honorer ?? items.filter((g) => (g.status_pegawai || '').toLowerCase().includes('honorer')).length, trend: 'Honorer', color: 'text-amber-600' },
 ],
 total_teachers: [
 { label: 'Total Guru Pengajar', val: stats?.total ?? items.length, trend: 'Pendidik', color: 'text-emerald-600' },
 { label: 'Guru Aktif', val: stats?.aktif ?? items.filter((g) => (g.status || '').toLowerCase() === 'aktif' || (g.status || '').toLowerCase() === 'active' || !g.status).length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Guru Tetap', val: stats?.tetap ?? items.filter((g) => (g.status_pegawai || '').toLowerCase().includes('tetap')).length, trend: 'Tetap', color: 'text-indigo-600' },
 { label: 'Guru Honorer', val: stats?.honorer ?? items.filter((g) => (g.status_pegawai || '').toLowerCase().includes('honorer')).length, trend: 'Honorer', color: 'text-amber-600' },
 ],
 tendik: [
 { label: 'Total Tendik', val: stats?.total || items.length, trend: 'Staf', color: 'text-emerald-600' },
 { label: 'Tendik Aktif', val: items.filter((p) => p.status === 'aktif' || p.status === 'Active' || !p.status).length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Staf Administrasi', val: items.filter((p) => (p.position?.name || p.jabatan || '').toLowerCase().includes('admin') || (p.position?.name || p.jabatan || '').toLowerCase().includes('tata usaha')).length || items.length, trend: 'Operasional', color: 'text-indigo-600' },
 { label: 'Staf Penunjang', val: items.filter((p) => !(p.position?.name || p.jabatan || '').toLowerCase().includes('admin')).length, trend: 'Teknis', color: 'text-amber-600' },
 ],
 pegawai: [
 { label: 'Total Pegawai', val: stats?.total || items.length, trend: 'SDM', color: 'text-emerald-600' },
 { label: 'Pegawai Aktif', val: stats?.aktif ?? items.filter((p) => { const st = String(p.status || '').toLowerCase(); return st === 'aktif' || st === 'active' || !p.status }).length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Pegawai Cuti', val: stats?.cuti ?? items.filter((p) => (p.status || '').toLowerCase().includes('cuti')).length, trend: 'Cuti', color: 'text-amber-600' },
 { label: 'Pegawai Nonaktif', val: stats?.nonaktif ?? items.filter((p) => (p.status || '').toLowerCase().includes('nonaktif')).length, trend: 'Nonaktif', color: 'text-rose-600' },
 ],
 siswa: [
 { label: 'Total Siswa', val: stats?.total || items.length, trend: 'Peserta Didik', color: 'text-emerald-600' },
 { label: 'Laki-laki', val: stats?.male ?? items.filter((s) => s.gender === 'male' || s.gender === 'L').length, trend: 'Siswa L', color: 'text-blue-600' },
 { label: 'Perempuan', val: stats?.female ?? items.filter((s) => s.gender === 'female' || s.gender === 'P').length, trend: 'Siswi P', color: 'text-rose-600' },
 { label: 'Siswa Aktif', val: stats?.active ?? stats?.total ?? items.length, trend: 'Aktif', color: 'text-indigo-600' },
 ],
 orang_tua: [
 { label: 'Total Orang Tua', val: stats?.total || items.length, trend: 'Wali Murid', color: 'text-emerald-600' },
 { label: 'NIK Ayah Terisi', val: stats?.father ?? items.filter((p) => p.father_nik).length, trend: 'Ayah', color: 'text-blue-600' },
 { label: 'NIK Ibu Terisi', val: stats?.mother ?? items.filter((p) => p.mother_nik).length, trend: 'Ibu', color: 'text-rose-600' },
 { label: 'Wali Lainnya', val: stats?.guardian ?? items.filter((p) => !p.father_nik && !p.mother_nik).length, trend: 'Wali', color: 'text-amber-600' },
 ],
 alumni: [
 { label: 'Total Alumni', val: items.length, trend: 'Lulusan', color: 'text-emerald-600' },
 { label: 'Tahun Terakhir', val: new Date().getFullYear() - 1, trend: 'Terbaru', color: 'text-blue-600' },
 { label: 'Unit Terdaftar', val: new Set(items.map((i) => i.unit_id)).size || 1, trend: 'Unit', color: 'text-purple-600' },
 { label: 'Status Lulus', val: items.length, trend: 'Lulus', color: 'text-indigo-600' },
 ],
 kelas: [
 { label: 'Total Kelas', val: stats?.total || items.length, trend: 'Ruang', color: 'text-emerald-600' },
 { label: 'Kelas Aktif', val: stats?.aktif || items.length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Kelas Nonaktif', val: stats?.nonaktif || 0, trend: 'Nonaktif', color: 'text-rose-600' },
 { label: 'Total Siswa', val: items.reduce((acc, k) => acc + Number(k.students_count || 0), 0), trend: 'Terisi', color: 'text-indigo-600' },
 ],
 rombel: [
 { label: 'Total Rombel', val: stats?.total || items.length, trend: 'Rombel', color: 'text-emerald-600' },
 { label: 'Rombel Aktif', val: stats?.aktif || items.length, trend: 'Aktif', color: 'text-blue-600' },
 { label: 'Kapasitas', val: stats?.kapasitas || (items.length * 30), trend: 'Siswa', color: 'text-amber-600' },
 { label: 'Terisi', val: stats?.terisi || items.reduce((acc, r) => acc + Number(r.students_count || 0), 0), trend: 'Terdaftar', color: 'text-indigo-600' },
 ],
 pengguna: [
 { label: 'Pengguna Aktif', val: stats?.total ?? items.length, trend: 'Akun', color: 'text-emerald-600' },
 { label: 'Sudah Memiliki Role', val: stats?.with_role ?? items.filter((u) => (u.roles || []).length > 0).length, trend: 'Role', color: 'text-blue-600' },
 { label: 'Wajib Ganti Password', val: stats?.must_change_password ?? items.filter((u) => u.must_change_password).length, trend: 'Keamanan', color: 'text-amber-600' },
 { label: 'Data Ditampilkan', val: items.length, trend: 'Baris', color: 'text-indigo-600' },
 ],
 role: [
 { label: 'Total Role', val: stats?.total ?? items.length, trend: 'Role', color: 'text-emerald-600' },
 { label: 'Total Izin', val: items.reduce((acc, role) => acc + Number(role.jumlah_izin || 0), 0), trend: 'Permission', color: 'text-blue-600' },
 { label: 'Total Pengguna', val: items.reduce((acc, role) => acc + Number(role.jumlah_pengguna || 0), 0), trend: 'User', color: 'text-indigo-600' },
 { label: 'Role Belum Dipakai', val: items.filter((role) => Number(role.jumlah_pengguna || 0) === 0).length, trend: 'Kosong', color: 'text-amber-600' },
 ],
 pengguna_tanpa_role: [
 { label: 'Tanpa Role', val: stats?.total ?? items.length, trend: 'Perlu Ditinjau', color: 'text-rose-600' },
 { label: 'Akun Aktif', val: items.filter((u) => u.is_active).length, trend: 'Aktif', color: 'text-emerald-600' },
 { label: 'Akun Nonaktif', val: items.filter((u) => !u.is_active).length, trend: 'Nonaktif', color: 'text-slate-600' },
 { label: 'Data Ditampilkan', val: items.length, trend: 'Baris', color: 'text-indigo-600' },
 ],
 total_konseling: [
 { label: 'Total Catatan', val: stats?.total ?? items.length, trend: 'Catatan', color: 'text-emerald-600' },
 { label: 'Siswa Didampingi', val: new Set(items.map((i) => i.student_id)).size, trend: 'Siswa', color: 'text-blue-600' },
 { label: 'Prioritas Tinggi', val: items.filter((i) => ['tinggi', 'high', 'urgent'].includes(String(i.priority || '').toLowerCase())).length, trend: 'Prioritas', color: 'text-rose-600' },
 { label: 'Tindak Lanjut', val: items.filter((i) => Boolean(i.follow_up)).length, trend: 'Tindak Lanjut', color: 'text-amber-600' },
 ],
 kehadiran_guru: [
 { label: 'Sesi Hadir', val: stats?.hadir ?? items.filter((g) => g.status === 'aktif').length, trend: 'Hadir', color: 'text-emerald-600' },
 { label: 'Total Sesi', val: stats?.total ?? items.length, trend: 'Sesi', color: 'text-blue-600' },
 { label: 'Izin / Sakit', val: stats?.izin ?? 0, trend: 'Izin', color: 'text-amber-600' },
 { label: 'Belum Presensi', val: stats?.alpha ?? 0, trend: 'Belum', color: 'text-rose-600' },
 ],
 kehadiran_siswa: [
 { label: 'Siswa Hadir', val: stats?.hadir ?? items.filter((s) => s.is_active).length, trend: 'Hadir', color: 'text-emerald-600' },
 { label: 'Total Siswa', val: stats?.total ?? items.length, trend: 'Populasi', color: 'text-blue-600' },
 { label: 'Izin / Sakit', val: stats?.izin ?? 0, trend: 'Izin', color: 'text-amber-600' },
 { label: 'Tanpa Keterangan', val: stats?.alpha ?? 0, trend: 'Alpha', color: 'text-rose-600' },
 ],
 monitoring_ibadah: [
 { label: 'Jurnal Terverifikasi', val: stats?.completed ?? items.length, trend: 'Selesai', color: 'text-emerald-600' },
 { label: 'Target Jurnal', val: stats?.total ?? items.length, trend: 'Target', color: 'text-blue-600' },
 { label: 'Santri Terdata', val: items.length, trend: 'Santri', color: 'text-indigo-600' },
 { label: 'Kepatuhan', val: stats?.total ? `${Math.round(((stats.completed || 0) / stats.total) * 100)}%` : '100%', trend: 'Rasio', color: 'text-purple-600' },
 ],
 input_nilai: [
 { label: 'Catatan Tuntas', val: stats?.passed ?? items.length, trend: 'Tuntas', color: 'text-emerald-600' },
 { label: 'Total Leger', val: stats?.total ?? items.length, trend: 'Catatan', color: 'text-blue-600' },
 { label: 'Perlu Remedial', val: stats?.remedial ?? 0, trend: 'Remedial', color: 'text-rose-600' },
 { label: 'Target KKM', val: '75.0', trend: 'Standar', color: 'text-amber-600' },
 ],
 input_tahfiz: [
 { label: 'Setoran Masuk', val: stats?.submitted ?? items.length, trend: 'Ziyadah', color: 'text-emerald-600' },
 { label: 'Santri Terdaftar', val: stats?.total ?? items.length, trend: 'Santri', color: 'text-blue-600' },
 { label: 'Belum Setor', val: Math.max(0, (stats?.total || items.length) - (stats?.submitted || items.length)), trend: 'Belum', color: 'text-amber-600' },
 { label: 'Status Penilaian', val: 'Aktif', trend: 'Harian', color: 'text-indigo-600' },
 ],
 input_mutabaah: [
 { label: 'Jurnal Terisi', val: stats?.completed ?? items.length, trend: 'Terisi', color: 'text-emerald-600' },
 { label: 'Total Siswa', val: stats?.total ?? items.length, trend: 'Siswa', color: 'text-blue-600' },
 { label: 'Belum Mengisi', val: Math.max(0, (stats?.total || items.length) - (stats?.completed || items.length)), trend: 'Belum', color: 'text-rose-600' },
 { label: 'Validasi Ortu', val: 'Tervalidasi', trend: 'Status', color: 'text-indigo-600' },
 ],
 }

 const normalizedType = KEY_ALIASES[type] || type
 const list = statCardsMap[normalizedType] || statCardsMap.unit_pendidikan

 return list.map((card, idx) => {
 const accentBar = card.color?.includes('sky') || card.color?.includes('blue')
   ? 'from-sky-500 to-blue-600 border-sky-300 dark:border-sky-700/80'
   : card.color?.includes('rose')
     ? 'from-rose-500 to-red-600 border-rose-300 dark:border-rose-700/80'
     : card.color?.includes('amber')
       ? 'from-amber-500 to-orange-500 border-amber-300 dark:border-amber-700/80'
       : card.color?.includes('indigo') || card.color?.includes('purple')
         ? 'from-indigo-500 to-violet-600 border-indigo-300 dark:border-indigo-700/80'
         : 'from-emerald-500 to-teal-600 border-emerald-300 dark:border-emerald-700/80'
 const badgeBg = card.color?.includes('sky') || card.color?.includes('blue')
   ? 'bg-sky-600 text-white'
   : card.color?.includes('rose')
     ? 'bg-rose-600 text-white'
     : card.color?.includes('amber')
       ? 'bg-amber-500 text-white'
       : card.color?.includes('indigo') || card.color?.includes('purple')
         ? 'bg-indigo-600 text-white'
         : 'bg-emerald-600 text-white'

 return (
 <div key={idx} className={`relative overflow-hidden rounded-2xl bg-white dark:bg-card-dark border-2 ${accentBar.split(' ').slice(2).join(' ')} shadow-sm`}>
 <div className={`h-1 w-full bg-gradient-to-r ${accentBar.split(' ').slice(0, 2).join(' ')}`} />
 <div className="p-3.5 space-y-1.5">
 <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
 <span>{card.label}</span>
 {card.trend && (
 <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-black shadow-2xs ${badgeBg}`}>
 <TrendingUp className="h-2.5 w-2.5" />
 {card.trend}
 </span>
 )}
 </div>
 <div className={`text-xl font-black ${card.color} dark:text-white`}>
        {typeof card.val === "number" || (card.val !== null && card.val !== "" && !isNaN(card.val) && !isNaN(Number(card.val)))
          ? Number(card.val).toLocaleString("id-ID")
          : (card.val ?? 0)}
 </div>
 </div>
 </div>
 )
 })
}

// Sub-component: Skeleton Table
function RenderTableSkeleton() {
 return (
 <div className="space-y-2 p-2">
 <Skeleton className="h-10 w-full rounded-xl" />
 {[1, 2, 3, 4, 5].map((i) => (
 <Skeleton key={i} className="h-12 w-full rounded-xl" />
 ))}
 </div>
 )
}

// Action Button Helper Component for Table Rows
function ActionButton({ rowId, onViewDetail }) {
  return (
    <button
      type="button"
      onClick={() => onViewDetail(rowId)}
      title="Lihat Detail"
      aria-label="Lihat Detail"
      className="flex size-8 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all cursor-pointer shadow-xs active:scale-95 mx-auto"
    >
      <Eye className="size-4 text-white" />
    </button>
  )
}

ActionButton.propTypes = {
 rowId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
 onViewDetail: PropTypes.func.isRequired,
}

// Sub-component: Render specific table headers and rows according to requested KPI type with AKSI column
function SortTh({ label, sortKey, sortConfig, onSort, className = '' }) {
  const isActive = sortConfig?.key === sortKey
  return (
    <th className={`px-4 py-3 ${className}`}>
      <button
        type="button"
        onClick={() => onSort?.(sortKey)}
        className="inline-flex items-center gap-1 font-extrabold uppercase tracking-wider hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
      >
        <span>{label}</span>
        {isActive ? (
          sortConfig.direction === 'desc' ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />
        ) : (
          <ArrowUpDown className="size-3 opacity-50" />
        )}
      </button>
    </th>
  )
}

function RenderKpiTable({ type, items, fromIndex = 1, onViewDetail, sortConfig, onSort }) {
  const noCol = {
    key: '_no',
    label: 'No',
    align: 'center',
    className: 'w-12',
    render: (_row, idx) => (
      <span className="font-bold text-slate-400">{(fromIndex || 1) + idx}</span>
    ),
  }

  const actionCol = {
    key: '_aksi',
    label: 'Aksi',
    align: 'center',
    className: 'w-16',
    render: (row) => <ActionButton rowId={row.id || row.uuid} onViewDetail={onViewDetail} />,
  }

  let columns = []
  switch (type) {
    case 'unit_pendidikan':
      columns = [
        noCol,
        { key: 'code', label: 'Kode', render: (r) => <span className="font-mono font-bold text-slate-900 dark:text-white">{r.code || r.kode || '-'}</span> },
        { key: 'name', label: 'Nama Unit', render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.name}</span> },
        { key: 'jenis_unit', label: 'Jenjang', render: (r) => <span>{r.jenis_unit || r.level || '-'}</span> },
        { key: 'kepala_sekolah', label: 'Kepala Sekolah', render: (r) => <span>{r.kepala_sekolah || 'Belum Ditentukan'}</span> },
        { key: 'guru_count', label: 'Guru', align: 'center', render: (r) => <span className="font-bold">{r.guru_count || 0}</span> },
        { key: 'pegawai_count', label: 'Pegawai', align: 'center', render: (r) => <span className="font-bold">{r.pegawai_count || 0}</span> },
        { key: 'siswa_aktif_count', label: 'Siswa', align: 'center', render: (r) => <span className="font-bold">{r.siswa_aktif_count || 0}</span> },
        {
          key: 'is_active',
          label: 'Status',
          align: 'center',
          render: (r) => (
            <AppBadge variant={r.is_active ? 'success' : 'secondary'}>
              {r.is_active ? 'Aktif' : 'Nonaktif'}
            </AppBadge>
          ),
        },
        actionCol,
      ]
      break

    case 'guru':
    case 'total_teachers':
    case 'kehadiran_guru':
      columns = [
        noCol,
        {
          key: 'nama_lengkap',
          label: 'Nama Guru',
          sortable: true,
          render: (r) => (
            <PersonIdentityCell
              name={r.nama_lengkap || r.name || 'Guru'}
              subtitle={r.niy || r.nik || '-'}
              avatarUrl={r.photo_url || r.avatar_url || r.foto}
              gender={r.jenis_kelamin || r.gender}
              size="sm"
            />
          ),
        },
        { key: 'unit', label: 'Unit', render: (r) => <span>{r.unit?.name || r.unit?.code || '-'}</span> },
        { key: 'jabatan', label: 'Jabatan', render: (r) => <span>{r.position?.nama_jabatan || r.jabatan || 'Guru'}</span> },
        { key: 'status_pegawai', label: 'Status Pegawai', render: (r) => <span>{r.status_pegawai || 'Tetap'}</span> },
        { key: 'status', label: 'Status', align: 'center', render: () => <AppBadge variant="success">Aktif</AppBadge> },
        actionCol,
      ]
      break

    case 'pegawai':
    case 'tendik':
      columns = [
        noCol,
        {
          key: 'nama_lengkap',
          label: 'Nama Pegawai',
          sortable: true,
          render: (r) => (
            <PersonIdentityCell
              name={r.nama_lengkap || r.name || 'Pegawai'}
              subtitle={r.niy || r.nik || '-'}
              avatarUrl={r.photo_url || r.avatar_url || r.foto}
              gender={r.jenis_kelamin || r.gender}
              size="sm"
            />
          ),
        },
        { key: 'jabatan', label: 'Jabatan', sortable: true, render: (r) => <span>{r.position?.nama_jabatan || r.jabatan || 'Staf'}</span> },
        { key: 'unit', label: 'Unit', sortable: true, render: (r) => <span>{r.unit?.name || r.unit?.code || '-'}</span> },
        {
          key: 'status',
          label: 'Status',
          sortable: true,
          align: 'center',
          render: (r) => <AppBadge variant="success">{r.status || 'Aktif'}</AppBadge>,
        },
        actionCol,
      ]
      break

    case 'siswa':
    case 'kehadiran_siswa':
    case 'monitoring_ibadah':
    case 'input_tahfiz':
    case 'input_mutabaah':
      columns = [
        noCol,
        {
          key: 'full_name',
          label: 'Nama Siswa',
          sortable: true,
          render: (r) => (
            <PersonIdentityCell
              name={r.full_name || r.name || 'Siswa'}
              subtitle={r.nis || r.nisn || '-'}
              avatarUrl={r.photo_url || r.avatar_url || r.foto}
              gender={r.gender || r.jenis_kelamin}
              category="student"
              size="sm"
            />
          ),
        },
        {
          key: 'gender',
          label: 'Gender',
          sortable: true,
          render: (r) => <span>{r.gender === 'male' || r.gender === 'L' ? 'Laki-laki' : r.gender ? 'Perempuan' : '-'}</span>,
        },
        { key: 'unit', label: 'Unit', sortable: true, render: (r) => <span>{r.education_unit?.name || r.unit?.name || '-'}</span> },
        { key: 'kelas', label: 'Kelas', sortable: true, render: (r) => <span>{r.kelas?.nama_kelas || r.school_class?.name || '-'}</span> },
        {
          key: 'is_active',
          label: 'Status',
          sortable: true,
          align: 'center',
          render: (r) => (
            <AppBadge variant={r.is_active ? 'success' : 'secondary'}>
              {r.is_active ? 'Aktif' : 'Nonaktif'}
            </AppBadge>
          ),
        },
        actionCol,
      ]
      break

    case 'orang_tua':
      columns = [
        noCol,
        {
          key: 'full_name',
          label: 'Nama Orang Tua / Wali',
          render: (r) => (
            <PersonIdentityCell
              name={r.full_name || 'Orang Tua / Wali'}
              subtitle={r.nik || '-'}
              avatarUrl={r.avatar_url || r.photo_url}
              gender={r.gender || r.jenis_kelamin}
              size="sm"
            />
          ),
        },
        { key: 'phone', label: 'Kontak', render: (r) => <span>{r.phone || r.email || '-'}</span> },
        {
          key: 'students',
          label: 'Anak Terdaftar',
          render: (r) => {
            const children = r.students || []
            return <span>{children.length > 0 ? children.map((c) => c.full_name).join(', ') : 'Belum terhubung'}</span>
          },
        },
        {
          key: 'unit',
          label: 'Unit Sekolah',
          render: (r) => <span>{(r.students || [])[0]?.education_unit?.name || '-'}</span>,
        },
        actionCol,
      ]
      break

    case 'alumni':
      columns = [
        noCol,
        {
          key: 'full_name',
          label: 'Nama Alumni',
          render: (r) => (
            <PersonIdentityCell
              name={r.full_name || 'Alumni'}
              subtitle={r.nis || '-'}
              avatarUrl={r.photo_url || r.avatar_url || r.foto}
              gender={r.gender || r.jenis_kelamin}
              category="student"
              size="sm"
            />
          ),
        },
        { key: 'unit', label: 'Unit Terakhir', render: (r) => <span>{r.education_unit?.name || r.unit?.name || '-'}</span> },
        { key: 'tahun_lulus', label: 'Tahun Lulus', render: (r) => <span>{r.tahun_masuk ? (Number(r.tahun_masuk) + 3) : new Date().getFullYear() - 1}</span> },
        { key: 'status', label: 'Status', align: 'center', render: () => <AppBadge variant="purple">Alumni</AppBadge> },
        actionCol,
      ]
      break

    case 'kelas':
    case 'rombel':
    case 'input_nilai':
      columns = [
        noCol,
        { key: 'nama_kelas', label: 'Kode / Nama Kelas', render: (r) => <span className="font-mono font-bold text-slate-900 dark:text-white">{r.nama_kelas || r.kode_kelas || '-'}</span> },
        { key: 'tingkat', label: 'Tingkat', render: (r) => <span>{r.tingkat || r.jenjang || '-'}</span> },
        { key: 'unit_pendidikan', label: 'Unit Pendidikan', render: (r) => <span>{r.unit_pendidikan?.name || '-'}</span> },
        { key: 'wali_kelas', label: 'Wali Kelas', render: (r) => <span>{r.wali_kelas?.nama_lengkap || 'Belum Ditentukan'}</span> },
        { key: 'students_count', label: 'Jumlah Siswa', align: 'center', render: (r) => <span className="font-bold">{r.students_count || 0}</span> },
        { key: 'kapasitas', label: 'Kapasitas', align: 'center', render: (r) => <span>{r.kapasitas || 30}</span> },
        actionCol,
      ]
      break

    case 'pengguna':
    case 'pengguna_tanpa_role':
      columns = [
        noCol,
        {
          key: 'name',
          label: 'Nama Pengguna',
          sortable: true,
          render: (r) => (
            <PersonIdentityCell
              name={r.name || '-'}
              subtitle={r.email || '-'}
              avatarUrl={r.avatar_url || r.employee?.foto || r.employee?.avatar_url}
              gender={r.gender || r.employee?.jenis_kelamin}
              size="sm"
            />
          ),
        },
        {
          key: 'roles',
          label: 'Role',
          sortable: true,
          render: (r) => <span>{(r.roles || []).map((role) => (typeof role === 'string' ? role : role?.name)).filter(Boolean).join(', ') || 'Belum Ada Role'}</span>,
        },
        {
          key: 'is_active',
          label: 'Status',
          sortable: true,
          align: 'center',
          render: (r) => <AppBadge variant={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Aktif' : 'Nonaktif'}</AppBadge>,
        },
        { key: 'created_at', label: 'Dibuat', sortable: true, render: (r) => <span>{r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID') : '-'}</span> },
      ]
      break

    case 'role':
      columns = [
        noCol,
        { key: 'name', label: 'Nama Role', render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.name || '-'}</span> },
        { key: 'guard_name', label: 'Guard', render: (r) => <span className="font-mono">{r.guard_name || 'web'}</span> },
        { key: 'jumlah_izin', label: 'Jumlah Izin', align: 'center', render: (r) => <span className="font-bold">{r.jumlah_izin || 0}</span> },
        { key: 'jumlah_pengguna', label: 'Jumlah Pengguna', align: 'center', render: (r) => <span className="font-bold">{r.jumlah_pengguna || 0}</span> },
        { key: 'updated_at', label: 'Diperbarui', render: (r) => <span>{r.updated_at ? new Date(r.updated_at).toLocaleDateString('id-ID') : '-'}</span> },
      ]
      break

    case 'total_konseling':
      columns = [
        noCol,
        { key: 'date', label: 'Tanggal', render: (r) => <span>{r.date || '-'}</span> },
        {
          key: 'student',
          label: 'Nama Siswa',
          render: (r) => (
            <PersonIdentityCell
              name={r.student?.full_name || 'Siswa'}
              avatarUrl={r.student?.photo_url || r.student?.avatar_url}
              gender={r.student?.gender || r.student?.jenis_kelamin}
              category="student"
              size="sm"
            />
          ),
        },
        { key: 'category', label: 'Kategori', render: (r) => <AppBadge variant="info">{r.category || 'Konseling'}</AppBadge> },
        { key: 'title', label: 'Judul Catatan', render: (r) => <span className="font-semibold text-slate-900 dark:text-white">{r.title || '-'}</span> },
        {
          key: 'priority',
          label: 'Prioritas',
          align: 'center',
          render: (r) => (
            <AppBadge variant={['tinggi', 'high', 'urgent'].includes(String(r.priority || '').toLowerCase()) ? 'danger' : 'warning'}>
              {r.priority || 'Normal'}
            </AppBadge>
          ),
        },
        { key: 'follow_up', label: 'Tindak Lanjut', render: (r) => <span className="truncate max-w-md inline-block">{r.follow_up || '-'}</span> },
      ]
      break

    default:
      return null
  }

  return (
    <AppDataTable
      data={items}
      columns={columns}
      keyField="id"
      showToolbar={false}
      showPagination={false}
      clientPagination={false}
      sortKey={sortConfig?.key}
      sortDir={sortConfig?.direction}
      onSortChange={(nextKey, nextDir) => onSort?.(nextKey, nextDir)}
    />
  )
}

RenderKpiTable.propTypes = {
  type: PropTypes.string.isRequired,
  items: PropTypes.array.isRequired,
  fromIndex: PropTypes.number,
  onViewDetail: PropTypes.func.isRequired,
  sortConfig: PropTypes.object,
  onSort: PropTypes.func,
}
