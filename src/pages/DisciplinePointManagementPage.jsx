import AppPagination from '../components/app/AppPagination'
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  motion,
  AnimatePresence
} from 'framer-motion'
import {
  Card,
  CardContent
} from '../components/ui/card'
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Scale,
  BookOpen,
  Bookmark,
  ArrowUpDown,
  FileText,
  Search,
  Plus,
  RotateCcw,
  Eye,
  CheckCircle2,
  Sparkles,
  Building,
  School,
  Flame,
  Home,
  AlertOctagon,
  Send,
  Pencil,
  Trash2,
  X,
  RefreshCw
} from 'lucide-react'
import Swal from '@/components/ui/compat/swal-heroui'
import {
  PageContainer,
  AppBreadcrumb,
  AppModal,
  PageToolbarActions,
  KpiStatCard,
  AppBadge,
  AppButton,
  AppDataTable,
  AppEmptyState,
  AppDatePicker,
  PersonAvatar,
  PersonIdentityCell
} from '../components/app'
import { SquircleActionButton } from '../components/master-data'
import HeroUiHeader from '../components/ui/HeroUiHeader'
import HeroUiFilterSelect from '../components/ui/HeroUiFilterSelect'
import {
  Input as UiInput
} from '../components/ui/input'
import {
  TextArea as UiTextArea
} from '../components/ui/text-area'
import { TimePicker } from '../components/ui/time-picker'
import {
  canSwitchEducationUnit
} from '../auth/portalResolver'
import {
  useAuthStore
} from '../stores/authStore'
import {
  useDebounce
} from '../hooks/useDebounce'
import {
  disciplineService
} from '../services/disciplineService'
import api from '../services/api'

// Cluster Configurations
const CLUSTERS = [
  { key: 'all', label: 'Semua Kluster', icon: Scale, color: 'default' },
  { key: 'peraturan_umum', label: 'A. Peraturan Umum', icon: Building, color: 'primary' },
  { key: 'kelas_halaqoh', label: 'B. Kelas & Halaqoh', icon: School, color: 'secondary' },
  { key: 'asrama', label: 'C. Peraturan Asrama', icon: Home, color: 'warning' },
  { key: 'masjid', label: 'D. Peraturan di Masjid', icon: Sparkles, color: 'success' },
]

export default function DisciplinePointManagementPage() {
  const user = useAuthStore((state) => state.user)

  // Otorisasi Peran Dinamis
  const userRoles = useMemo(() => {
    return (user?.roles || []).map((r) => (typeof r === 'string' ? r : r.name || ''))
  }, [user])

  const isAdmin = useMemo(() => {
    const adminRoles = ['Super Admin', 'Superadmin', 'super_admin', 'Admin', 'admin', 'Tata Usaha', 'tu', 'TU', 'tata_usaha', 'Operator']
    return userRoles.some((r) => adminRoles.includes(r))
  }, [userRoles])

  const isMusyrif = useMemo(() => {
    return userRoles.some((r) => ['Musyrif', 'musyrif', 'Musyrifah', 'musyrifah', 'Musyrif Asrama'].includes(r))
  }, [userRoles])

  const isWaliKelas = useMemo(() => {
    return userRoles.some((r) => ['Wali Kelas', 'wali_kelas', 'wali-kelas'].includes(r))
  }, [userRoles])

  const isWakaKesantrian = useMemo(() => {
    return userRoles.some((r) => ['Waka Kesantrian', 'waka_kesantrian', 'Wakil Kesantrian', 'Kepala Asrama'].includes(r))
  }, [userRoles])

  const isGuru = useMemo(() => {
    return userRoles.some((r) => r.toLowerCase().includes('guru') || r.toLowerCase().includes('teacher'))
  }, [userRoles])

  const isKepsek = useMemo(() => {
    return userRoles.some((r) => ['Kepala Sekolah', 'kepala_sekolah', 'Kepsek', 'kepsek'].includes(r))
  }, [userRoles])

  const isDivisi = useMemo(() => {
    return userRoles.some((r) => r.toLowerCase().includes('divisi') || r.toLowerCase().includes('yayasan'))
  }, [userRoles])

  // State Halaman Utama
  const [activeTab, setActiveTab] = useState('violations')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState(null)

  // State Transaksi & Pelanggaran
  const [violations, setViolations] = useState([])
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [violationsPerPage, setViolationsPerPage] = useState(10)
  const [searchInput, setSearchInput] = useState('')
  const debouncedSearch = useDebounce(searchInput, 350)
  const [selectedCluster, setSelectedCluster] = useState('all')
  const [selectedLevel, setSelectedLevel] = useState('all')
  const [selectedUnitId, setSelectedUnitId] = useState('all')
  const [selectedClassId, setSelectedClassId] = useState('all')
  const [classesList, setClassesList] = useState([])
  const [classesLoading, setClassesLoading] = useState(false)
  const [sortBy, setSortBy] = useState('date_desc')
  const [educationUnits, setEducationUnits] = useState([])

  // State Master Kategori (Aturan Tata Tertib)
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(false)
  const [masterSearch, setMasterSearch] = useState('')
  const debouncedMasterSearch = useDebounce(masterSearch, 350)
  const [masterCluster, setMasterCluster] = useState('all')
  const [masterType, setMasterType] = useState('all') // 'all' | 'violation' | 'achievement'

  // State Ambang Batas Sanksi
  const [thresholds, setThresholds] = useState([])

  // State Modal Input Pelanggaran
  const [isInputModalOpen, setIsInputModalOpen] = useState(false)
  const [savingViolation, setSavingViolation] = useState(false)
  const [studentsList, setStudentsList] = useState([])
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [modalUnitFilter, setModalUnitFilter] = useState('all')
  const [modalCategoryType, setModalCategoryType] = useState('violation') // 'violation' | 'achievement'
  const [modalCategoryCluster, setModalCategoryCluster] = useState('all')
  const [modalCategorySearch, setModalCategorySearch] = useState('')
  const [studentSearchInput, setStudentSearchInput] = useState('')
  const debouncedStudentSearch = useDebounce(studentSearchInput, 350)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [violationForm, setViolationForm] = useState({
    student_id: '',
    category_id: '',
    points: '',
    transaction_date: new Date().toISOString().split('T')[0],
    incident_location: 'kelas',
    description: '',
    direct_consequence_notes: '',
  })

  // State Modal Lembar Skor Santri (Speedometer 0 - 250 Poin)
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false)
  const [summaryData, setSummaryData] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(false)

  // State Modal Surat Peringatan (ST / SP1 / SP2)
  const [isLetterModalOpen, setIsLetterModalOpen] = useState(false)
  const [letterForm, setLetterForm] = useState({
    student_id: '',
    letter_type: 'st',
    letter_number: '',
    parent_summon_date: '',
    notes: '',
    signed_by_role: 'Waka Kesantrian / Kepala Sekolah',
  })
  const [savingLetter, setSavingLetter] = useState(false)

  // State Modal Master Kategori (CRUD Admin)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [categoryForm, setCategoryForm] = useState({
    type: 'violation',
    cluster: 'peraturan_umum',
    pasal_number: '1',
    rule_name: '',
    name: '',
    violation_detail: '',
    level: 'ringan',
    code: '',
    point_weight: '',
    direct_consequence: '',
    is_permanent: false,
    target_unit_type: 'all',
  })
  const [savingCategory, setSavingCategory] = useState(false)

  // 1. Load Data Awal (Stats & Unit Pendidikan)
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true)
      const [statsRes, unitsRes, thresholdsRes] = await Promise.all([
        disciplineService.getDashboardStats().catch(() => null),
        api.get('/education-units').catch(() => ({ data: [] })),
        disciplineService.getThresholds().catch(() => ({ data: [] })),
      ])

      if (statsRes?.data) setStats(statsRes.data)
      if (unitsRes?.data) setEducationUnits(unitsRes.data.data || unitsRes.data || [])
      if (thresholdsRes?.data) setThresholds(thresholdsRes.data)
    } catch (err) {
      console.error('Failed to load initial discipline data:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadInitialData()
  }, [loadInitialData])

  // Load Kelas Dinamis saat Unit Pendidikan Dipilih
  useEffect(() => {
    let isMounted = true
    const fetchClasses = async () => {
      if (selectedUnitId === 'all') {
        setClassesList([])
        setSelectedClassId('all')
        return
      }
      try {
        setClassesLoading(true)
        const res = await api.get('/kelas', { params: { unit_id: selectedUnitId, per_page: 100 } })
        if (isMounted) {
          const list = res?.data?.data || res?.data || []
          setClassesList(Array.isArray(list) ? list : [])
          setSelectedClassId('all')
        }
      } catch (err) {
        console.error('Failed to load classes for unit:', err)
        if (isMounted) setClassesList([])
      } finally {
        if (isMounted) setClassesLoading(false)
      }
    }
    fetchClasses()
    return () => {
      isMounted = false
    }
  }, [selectedUnitId])

  // 2. Load Transaksi Pelanggaran
  const fetchViolations = useCallback(
    async (page = 1, nextPerPage = violationsPerPage) => {
      try {
        setLoading(true)
        const params = {
          page,
          per_page: nextPerPage === 'all' ? 9999 : Number(nextPerPage) || 10,
          search: debouncedSearch || undefined,
          cluster: selectedCluster !== 'all' ? selectedCluster : undefined,
          level: selectedLevel !== 'all' ? selectedLevel : undefined,
          unit_id: selectedUnitId !== 'all' ? selectedUnitId : undefined,
          class_id: selectedClassId !== 'all' ? selectedClassId : undefined,
          sort_by: sortBy,
        }
        const res = await disciplineService.getViolations(params)
        setViolations(res.data || [])
        if (res.meta) {
          setPagination({
            current_page: res.meta.current_page,
            last_page: res.meta.last_page,
            total: res.meta.total,
          })
        }
      } catch (err) {
        console.error('Failed to fetch violations:', err)
      } finally {
        setLoading(false)
      }
    },
    [debouncedSearch, selectedCluster, selectedLevel, selectedUnitId, selectedClassId, sortBy, violationsPerPage]
  )

  useEffect(() => {
    if (activeTab === 'violations') {
      fetchViolations(1)
    }
  }, [fetchViolations, activeTab])

  // 3. Load Master Kategori Pelanggaran
  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true)
      const params = {
        all: true,
        search: debouncedMasterSearch || undefined,
        cluster: masterCluster !== 'all' ? masterCluster : undefined,
      }
      const res = await disciplineService.getCategories(params)
      setCategories(res.data || [])
    } catch (err) {
      console.error('Failed to fetch categories:', err)
    } finally {
      setCategoriesLoading(false)
    }
  }, [debouncedMasterSearch, masterCluster])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const masterTypeCounts = useMemo(() => {
    let violation = 0
    let achievement = 0
    categories.forEach((c) => {
      if (String(c.type || '').toLowerCase() === 'achievement') {
        achievement += 1
      } else {
        violation += 1
      }
    })
    return { all: categories.length, violation, achievement }
  }, [categories])

  const filteredMasterCategories = useMemo(() => {
    if (masterType === 'all') return categories
    return categories.filter((c) => {
      const t = String(c.type || 'violation').toLowerCase()
      return masterType === 'achievement' ? t === 'achievement' : t !== 'achievement'
    })
  }, [categories, masterType])

  const canSwitchUnit = useMemo(() => canSwitchEducationUnit(user), [user])
  const userAssignedUnitId =
    user?.education_unit_id ||
    user?.unit_id ||
    user?.employee?.unit_id ||
    user?.metadata?.unit_id ||
    user?.metadata?.education_unit_id ||
    ''

  // Unit Pendidikan Options untuk HeroUiFilterSelect (dengan badge Boarding/Fullday otomatis)
  const unitFilterOptions = useMemo(() => {
    const mapped = educationUnits.map((u) => {
      const isBoarding = u.program_type === 'boarding' || /PONPES|MAHAD|PESANTREN|ASRAMA/i.test(u.name || '')
      return {
        value: String(u.id),
        label: u.name,
        badge: isBoarding ? 'Boarding' : 'Fullday',
        badgeColor: isBoarding ? 'warning' : 'primary',
      }
    })
    if (!canSwitchUnit && mapped.length > 0) {
      return mapped
    }
    return [
      { value: 'all', label: 'Semua Unit Pendidikan' },
      ...mapped,
    ]
  }, [educationUnits, canSwitchUnit])

  useEffect(() => {
    if (!canSwitchUnit) {
      const targetId = String(userAssignedUnitId || (educationUnits.length === 1 ? educationUnits[0].id : ''))
      if (targetId) {
        if (selectedUnitId === 'all') setSelectedUnitId(targetId)
        if (modalUnitFilter === 'all') setModalUnitFilter(targetId)
      }
    }
  }, [canSwitchUnit, userAssignedUnitId, educationUnits, selectedUnitId, modalUnitFilter])

  // Class Options untuk HeroUiFilterSelect (terfilter otomatis berdasarkan unit yang dipilih)
  const classFilterOptions = useMemo(() => {
    if (selectedUnitId === 'all') {
      return [{ value: 'all', label: 'Semua Kelas' }]
    }
    return [
      { value: 'all', label: 'Semua Kelas di Unit Ini' },
      ...classesList.map((k) => ({
        value: String(k.id),
        label: k.nama_kelas || k.name || `Kelas ${k.tingkat || ''}`,
      })),
    ]
  }, [selectedUnitId, classesList])

  // Filter Kategori/Pasal Dinamis untuk Modal (Pelanggaran vs Prestasi/Positif)
  const filteredModalCategories = useMemo(() => {
    return categories.filter((c) => {
      const isAchievement = String(c.type || '').toLowerCase() === 'achievement'
      const matchType = modalCategoryType === 'achievement' ? isAchievement : !isAchievement
      const matchCluster = modalCategoryCluster === 'all' || c.cluster === modalCategoryCluster
      const s = modalCategorySearch.toLowerCase().trim()
      const matchSearch =
        !s ||
        (c.name || '').toLowerCase().includes(s) ||
        (c.code || '').toLowerCase().includes(s) ||
        (c.rule_name || '').toLowerCase().includes(s) ||
        (c.violation_detail || '').toLowerCase().includes(s) ||
        String(c.pasal_number || '').includes(s)
      return matchType && matchCluster && matchSearch
    })
  }, [categories, modalCategoryType, modalCategoryCluster, modalCategorySearch])

  // Opsi Butir Pelanggaran & Prestasi untuk HeroUiFilterSelect di Modal
  const modalCategoryOptions = useMemo(() => {
    return filteredModalCategories.map((c) => {
      const isAchievement = String(c.type || '').toLowerCase() === 'achievement'
      const absWeight = Math.abs(Number(c.point_weight || 0))
      return {
        value: String(c.id),
        label: `[${isAchievement ? 'Prestasi' : 'Pasal'} ${c.pasal_number || c.code}] ${c.rule_name || c.name}`,
        badge: `${isAchievement ? '+' : '-'}${absWeight} Poin`,
        badgeColor: isAchievement
          ? 'bg-emerald-600 text-white'
          : 'bg-rose-600 text-white',
        subtext: `Tingkat ${(c.level || '-').toUpperCase()} • ${isAchievement ? 'Poin Prestasi (+)' : (c.is_permanent ? 'Permanen (Tanpa Pemutihan)' : 'Bisa Diputihkan')}${c.direct_consequence ? ` • ${isAchievement ? 'Apresiasi' : 'Sanksi'}: ${c.direct_consequence}` : ''}`,
      }
    })
  }, [filteredModalCategories])

  // 4. Cari Siswa Dinamis untuk Form Input (Melalui dedicated disciplineService.searchStudents)
  useEffect(() => {
    if (!isInputModalOpen) return
    const fetchStudents = async () => {
      try {
        setStudentsLoading(true)
        const res = await disciplineService.searchStudents({
          search: debouncedStudentSearch || undefined,
          unit_id: modalUnitFilter !== 'all' ? modalUnitFilter : undefined,
        })
        setStudentsList(res.data || [])
      } catch (err) {
        console.error('Failed to fetch students:', err)
      } finally {
        setStudentsLoading(false)
      }
    }
    fetchStudents()
  }, [debouncedStudentSearch, modalUnitFilter, isInputModalOpen])

  // Cek apakah user berwenang mengisi untuk siswa yang dipilih
  const studentUnitContext = useMemo(() => {
    if (!selectedStudent) return null
    const unit = selectedStudent.education_unit || selectedStudent.educationUnit
    const unitName = (selectedStudent.unit_name || unit?.name || '').toUpperCase() + ' ' + (unit?.code || '').toUpperCase()
    const isBoarding = Boolean(selectedStudent.is_boarding || unit?.program_type === 'boarding' || /PONPES|MAHAD|PESANTREN|ASRAMA/.test(unitName))

    let isAuthorized = false
    let reason = ''

    if (isAdmin || isDivisi) {
      isAuthorized = true
    } else if (isBoarding) {
      if (isMusyrif || isWaliKelas || isWakaKesantrian || isKepsek) {
        isAuthorized = true
      } else {
        reason = 'Unit Boarding/Pesantren: Hanya dapat diinput oleh Musyrif, Wali Kelas, Waka Kesantrian, atau Kepala Sekolah.'
      }
    } else {
      if (isGuru || isWaliKelas || isKepsek) {
        isAuthorized = true
      } else {
        reason = 'Unit Fullday: Dapat diinput oleh Seluruh Lini Guru (Wali Kelas, Guru Mapel), Kepala Sekolah, dan Divisi Pendidikan.'
      }
    }

    return {
      isBoarding,
      unitName: selectedStudent.unit_name || unit?.name || 'Unit Pendidikan',
      isAuthorized,
      reason,
    }
  }, [selectedStudent, isAdmin, isDivisi, isMusyrif, isWaliKelas, isWakaKesantrian, isGuru, isKepsek])

  // Handler Submit Input Pelanggaran
  const handleSubmitViolation = async (e) => {
    e.preventDefault()
    if (!selectedStudent) {
      Swal.fire({ icon: 'warning', title: 'Pilih Siswa/Santri', text: 'Silakan pilih siswa yang melanggar tata tertib.' })
      return
    }
    if (!selectedCategory) {
      Swal.fire({ icon: 'warning', title: 'Pilih Aturan Pelanggaran', text: 'Silakan pilih jenis pelanggaran tata tertib.' })
      return
    }
    if (studentUnitContext && !studentUnitContext.isAuthorized) {
      Swal.fire({ icon: 'error', title: 'Akses Tidak Diizinkan', text: studentUnitContext.reason })
      return
    }

    try {
      setSavingViolation(true)
      const payload = {
        student_id: selectedStudent.id,
        category_id: selectedCategory.id,
        points: violationForm.points ? parseInt(violationForm.points) : selectedCategory.point_weight,
        points: Math.abs(parseInt(violationForm.points || selectedCategory.point_weight || 1, 10)) || 1,
        transaction_date: violationForm.transaction_date,
        incident_location: violationForm.incident_location,
        description: violationForm.description,
        direct_consequence_notes: violationForm.direct_consequence_notes,
      }

      const res = await disciplineService.recordViolation(payload)
      const data = res.data

      setIsInputModalOpen(false)
      setSelectedStudent(null)
      setSelectedCategory(null)
      setViolationForm({
        student_id: '',
        category_id: '',
        points: '',
        transaction_date: new Date().toISOString().split('T')[0],
        incident_location: 'kelas',
        description: '',
        direct_consequence_notes: '',
      })

      fetchViolations(1)
      loadInitialData()

      // Alert Sukses & Info Ambang Batas
      if (data?.needs_warning_letter) {
        Swal.fire({
          icon: 'warning',
          title: 'Poin Mencapai Ambang Batas!',
          html: `<p>Santri <b>${selectedStudent.full_name}</b> telah mencapai <b>${data.cumulative_points} Poin</b>.</p>
 <p class="text-sm mt-2 text-rose-600 font-bold">${data.current_stage?.sanction_name || 'Perlu Tindak Lanjut Surat Peringatan'}</p>`,
          confirmButtonText: 'Lihat Lembar Skor',
          showCancelButton: true,
          cancelButtonText: 'Tutup',
        }).then((result) => {
          if (result.isConfirmed) {
            handleOpenSummary(selectedStudent.id)
          }
        })
      } else {
        Swal.fire({
          icon: 'success',
          title: 'Pelanggaran Berhasil Dicatat',
          text: `Poin kelakuan berhasil disimpan. Akumulasi berjalan: ${data?.cumulative_points || 0} Poin.`,
        })
      }
    } catch (err) {
      console.error('Failed to submit violation:', err)
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menyimpan',
        text: err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan data.',
      })
    } finally {
      setSavingViolation(false)
    }
  }

  // Handler Buka Lembar Skor Santri (Speedometer Poin)
  const handleOpenSummary = async (studentId) => {
    try {
      setSummaryLoading(true)
      setIsSummaryModalOpen(true)
      const res = await disciplineService.getStudentSummary(studentId)
      setSummaryData(res.data)
    } catch (err) {
      console.error('Failed to load student summary:', err)
      Swal.fire({ icon: 'error', title: 'Gagal', text: 'Tidak dapat memuat lembar skor kedisiplinan santri.' })
    } finally {
      setSummaryLoading(false)
    }
  }

  // Handler Buka Modal Terbitkan Surat Peringatan
  const handleOpenLetterModal = (student, defaultType = 'st') => {
    setLetterForm({
      student_id: student.id,
      letter_type: defaultType,
      letter_number: '',
      parent_summon_date: '',
      notes: '',
      signed_by_role: 'Waka Kesantrian / Kepala Sekolah',
    })
    setIsLetterModalOpen(true)
  }

  // Handler Submit Surat Peringatan
  const handleSubmitLetter = async (e) => {
    e.preventDefault()
    try {
      setSavingLetter(true)
      await disciplineService.issueWarningLetter(letterForm)
      setIsLetterModalOpen(false)
      Swal.fire({ icon: 'success', title: 'Surat Resmi Diterbitkan', text: 'Surat peringatan telah tercatat secara resmi.' })
      if (summaryData?.student?.id) {
        handleOpenSummary(summaryData.student.id)
      }
      fetchViolations(pagination.current_page)
    } catch (err) {
      console.error('Failed to issue warning letter:', err)
      Swal.fire({ icon: 'error', title: 'Gagal Menerbitkan', text: err?.response?.data?.message || 'Terjadi kesalahan.' })
    } finally {
      setSavingLetter(false)
    }
  }

  // Helper Warna Badge Level
  const getLevelBadge = (level) => {
    switch (level) {
      case 'berat':
        return <AppBadge variant="danger" size="sm">Berat</AppBadge>
      case 'sedang':
        return <AppBadge variant="warning" size="sm">Sedang</AppBadge>
      default:
        return <AppBadge variant="success" size="sm">Ringan</AppBadge>
    }
  }

  // Helper Warna Cluster
  const getClusterBadge = (cluster) => {
    switch (cluster) {
      case 'asrama':
        return <AppBadge variant="warning" dot size="sm">Asrama</AppBadge>
      case 'kelas_halaqoh':
        return <AppBadge variant="purple" dot size="sm">Kelas/Halaqoh</AppBadge>
      case 'masjid':
        return <AppBadge variant="success" dot size="sm">Masjid</AppBadge>
      default:
        return <AppBadge variant="info" dot size="sm">Umum</AppBadge>
    }
  }

  return (
    <PageContainer className="pb-20">
      {/* 1. HERO HEADER WITH AMBIENT GLOW */}
      <AppBreadcrumb
        items={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Kesantrian & Kedisiplinan', href: '/dashboard/kesantrian' },
          { label: 'Tata Tertib & Poin' },
        ]}
      />

      <HeroUiHeader
        title="Tata Tertib & Poin"
        subtitle="Manajemen kedisiplinan berjenjang terintegrasi (1 - 250 Poin): Pencatatan langsung oleh Musyrif Asrama, Wali Kelas, Guru Mapel, Waka Kesantrian, dan Divisi Pendidikan."
        icon={Scale}
        roleBadge={userRoles[0] || 'Petugas'}
        theme="emerald"
        actions={
          <PageToolbarActions
            primaryAction={{
              label: 'Catat Pelanggaran',
              onClick: () => setIsInputModalOpen(true),
            }}
          >
            {isAdmin && (
              <SquircleActionButton
                variant="secondary"
                icon={Bookmark}
                label="Kelola Tata Tertib"
                onClick={() => setActiveTab('rules')}
              />
            )}
          </PageToolbarActions>
        }
      />

      {/* 2. MASTER STATS GRID (5 KARTU KPI DENGAN GAYA MODERN HERO UI & AMBIENT GLOW) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4 my-6">
        {[
          {
            key: 'kasus-bulan-ini',
            label: 'Kasus Bulan Ini',
            value: stats?.violations_this_month ?? 0,
            subtitle: 'Pelanggaran tercatat',
            tag: 'Bulan Ini',
            footer: 'Monitoring Aktif',
            icon: ShieldAlert,
            targetTab: 'violations',
          },
          {
            key: 'sp-aktif',
            label: 'Status SP1 / SP2 Aktif',
            value: stats?.active_sp_count ?? 0,
            subtitle: 'Santri pantauan khusus',
            tag: 'Pantauan',
            footer: 'Perlu Konseling',
            icon: AlertTriangle,
            targetTab: 'thresholds',
          },
          {
            key: 'kasus-berat',
            label: 'Kasus Berat Permanen',
            value: stats?.permanent_violations_count ?? 0,
            subtitle: 'Poin bersifat permanen',
            tag: 'Permanen',
            footer: 'Sanksi Tegas',
            icon: Flame,
            targetTab: 'violations',
            onCardClick: () => {
              setActiveTab('violations')
              setSelectedLevel('berat')
            },
          },
          {
            key: 'selesai-dibina',
            label: 'Sanksi Selesai Dibina',
            value: stats?.resolved_count ?? 0,
            subtitle: 'Telah menuntaskan sanksi',
            tag: 'Tuntas',
            footer: 'Evaluasi Positif',
            icon: CheckCircle2,
            targetTab: 'violations',
          },
          {
            key: 'katalog-aturan',
            label: 'Katalog Tata Tertib',
            value: categories.length || stats?.categories_count || 0,
            subtitle: 'Pasal aturan & prestasi aktif',
            tag: '4 Kluster',
            footer: 'Buku Saku Resmi',
            icon: Scale,
            targetTab: 'rules',
          },
        ].map((card) => {
          const toneMap = {
            'total-kasus': 'emerald',
            'sp-aktif': 'amber',
            'kasus-berat': 'rose',
            'selesai-dibina': 'teal',
            'katalog-aturan': 'emerald',
          }
          return (
            <KpiStatCard
              key={card.key}
              title={card.label}
              value={card.value}
              description={card.subtitle}
              badge={card.tag}
              icon={card.icon}
              tone={toneMap[card.key] || 'emerald'}
              leftFooterText={card.footer}
              ctaText="Buka"
              onClick={() => {
                if (card.onCardClick) {
                  card.onCardClick()
                } else if (card.targetTab) {
                  setActiveTab(card.targetTab)
                }
              }}
            />
          )
        })}
      </div>

      {/* 3. TABS NAVIGASI UTAMA (HERO UI SEGMENTED TABS STANDARD) */}
      <div className="mt-6">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs w-fit">
          {[
            {
              id: 'violations',
              label: 'Buku Pelanggaran & Catat Poin',
              icon: FileText,
              badge: pagination.total,
            },
            {
              id: 'rules',
              label: 'Katalog Master Tata Tertib',
              icon: BookOpen,
              badge: categories.length || 0,
            },
            {
              id: 'thresholds',
              label: 'Skala Ambang Batas (1 - 250 Poin)',
              icon: Scale,
              badge: '6 Tingkat',
            },
          ].map((tabItem) => {
            const TabIcon = tabItem.icon
            const isActive = activeTab === tabItem.id
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id)}
                className={
                  isActive
                    ? 'bg-emerald-600 text-white font-black shadow-xs rounded-lg px-3 py-1.5 text-xs transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer'
                    : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-500/10 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer'
                }
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{tabItem.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${isActive
                    ? 'bg-white text-emerald-800'
                    : 'bg-emerald-600 text-white'
                    }`}
                >
                  {tabItem.badge}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* TAB 1: BUKU PELANGGARAN & LEDGER TRANSAKSI */}
      {activeTab === 'violations' && (
        <div className="mt-4 space-y-4">
          <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-sm dark:bg-[#1B2433]">
            {/* Toolbar Search & Action (Row 1) */}
            <div className="p-4 sm:p-5 bg-emerald-500/10 border-b border-emerald-200/80 dark:border-emerald-800/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative w-full sm:flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 dark:text-emerald-400 z-10" />
                <input
                  type="text"
                  placeholder="Cari santri, NIS, atau jenis pelanggaran..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-8 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none shadow-xs transition-all"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                <AppBadge variant="primary" size="md">
                  Total {pagination.total || 0} Kasus
                </AppBadge>

                <PageToolbarActions
                  primaryAction={{
                    label: 'Catat Pelanggaran',
                    onClick: () => setIsInputModalOpen(true),
                  }}
                />
              </div>
            </div>

            {/* Structured Filter Bar HeroUI (Row 2) */}
            <div className="bg-white dark:bg-[#1B2433] dark:bg-[#151D2A] p-3 sm:p-4 border-b border-emerald-200/80 dark:border-emerald-800/80 flex flex-wrap items-center gap-2.5">
              <div className="w-full sm:w-56">
                <HeroUiFilterSelect
                  disabled={!canSwitchUnit}
                  value={selectedUnitId}
                  onChange={(val) => {
                    setSelectedUnitId(val || 'all')
                    setSelectedClassId('all')
                    setPage(1)
                  }}
                  options={unitFilterOptions}
                  placeholder={!canSwitchUnit ? (user?.education_unit_name || user?.unit_name || 'Unit Dipimpin') : 'Semua Unit Pendidikan'}
                  icon={Building}
                  searchable={true}
                  size="sm"
                  className="w-full"
                />
              </div>

              {/* Filter Turunan: Kelas / Rombel */}
              <div className="w-full sm:w-52">
                <HeroUiFilterSelect
                  value={selectedClassId}
                  onChange={(val) => {
                    setSelectedClassId(val || 'all')
                    setPage(1)
                  }}
                  options={classFilterOptions}
                  placeholder={selectedUnitId === 'all' ? 'Semua Kelas (Pilih Unit)' : 'Semua Kelas di Unit Ini'}
                  icon={School}
                  searchable={true}
                  disabled={selectedUnitId === 'all' && classesList.length === 0}
                  size="sm"
                  className="w-full"
                />
              </div>

              <div className="w-full sm:w-44">
                <HeroUiFilterSelect
                  value={selectedCluster}
                  onChange={(val) => {
                    setSelectedCluster(val || 'all')
                    setPage(1)
                  }}
                  options={[
                    { value: 'all', label: 'Semua Kluster' },
                    { value: 'peraturan_umum', label: 'A. Peraturan Umum' },
                    { value: 'kelas_halaqoh', label: 'B. Kelas & Halaqoh' },
                    { value: 'asrama', label: 'C. Peraturan Asrama' },
                    { value: 'masjid', label: 'D. Peraturan di Masjid' },
                  ]}
                  placeholder="Semua Kluster"
                  icon={Bookmark}
                  size="sm"
                  className="w-full"
                />
              </div>

              <div className="w-full sm:w-44">
                <HeroUiFilterSelect
                  value={selectedLevel}
                  onChange={(val) => {
                    setSelectedLevel(val || 'all')
                    setPage(1)
                  }}
                  options={[
                    { value: 'all', label: 'Semua Tingkat' },
                    { value: 'ringan', label: 'Tingkat Ringan' },
                    { value: 'sedang', label: 'Tingkat Sedang' },
                    { value: 'berat', label: 'Tingkat Berat' },
                  ]}
                  placeholder="Semua Tingkat"
                  icon={ShieldAlert}
                  size="sm"
                  className="w-full"
                />
              </div>

              <div className="w-full sm:w-44">
                <HeroUiFilterSelect
                  value={sortBy}
                  onChange={(val) => {
                    setSortBy(val || 'date_desc')
                    setPage(1)
                  }}
                  options={[
                    { value: 'date_desc', label: 'Terbaru (Waktu)' },
                    { value: 'points_desc', label: 'Poin Tertinggi (Terberat)' },
                    { value: 'points_asc', label: 'Poin Terendah (Teringan)' },
                    { value: 'date_asc', label: 'Terlama (Waktu)' },
                  ]}
                  placeholder="Urutan Data"
                  icon={ArrowUpDown}
                  size="sm"
                  className="w-full"
                />
              </div>

              {(selectedCluster !== 'all' || selectedLevel !== 'all' || selectedUnitId !== 'all' || selectedClassId !== 'all' || searchInput || sortBy !== 'date_desc') && (
                <SquircleActionButton
                  variant="restore"
                  icon={RotateCcw}
                  label="Atur Ulang"
                  onClick={() => {
                    setSearchInput('')
                    setSelectedCluster('all')
                    setSelectedLevel('all')
                    if (canSwitchUnit) setSelectedUnitId('all')
                    setSelectedClassId('all')
                    setSortBy('date_desc')
                  }}
                />
              )}
            </div>

            {/* Table Body (Canonical AppDataTable) */}
            <AppDataTable
              data={violations}
              keyField="id"
              isLoading={loading}
              showToolbar={false}
              showPagination={false}
              emptyIcon={ShieldCheck}
              emptyTitle="Alhamdulillah, Belum Ada Catatan Pelanggaran"
              emptyDescription="Data kedisiplinan dan tata tertib santri berjalan dengan sangat baik pada filter terpilih."
              emptyActionLabel="Catat Pelanggaran"
              emptyActionOnClick={() => setIsInputModalOpen(true)}
              hasActiveFilters={selectedCluster !== 'all' || selectedLevel !== 'all' || selectedUnitId !== 'all' || Boolean(searchInput) || sortBy !== 'date_desc'}
              onResetFilters={() => {
                setSearchInput('')
                setSelectedCluster('all')
                setSelectedLevel('all')
                setSelectedUnitId('all')
                setSortBy('date_desc')
              }}
              columns={[
                {
                  key: 'transaction_date',
                  label: 'Tanggal & Waktu',
                  render: (row) => (
                    <div className="font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {row.transaction_date
                        ? new Intl.DateTimeFormat('id-ID', {
                          timeZone: 'Asia/Jakarta',
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        }).format(new Date(row.transaction_date))
                        : '-'}
                      <span className="block text-[10px] text-slate-500 font-normal">
                        Lokasi: {row.incident_location || 'Kelas'}
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'student',
                  label: 'Santri / Siswa',
                  render: (row) => {
                    const unitProgram = row.student?.education_unit?.program_type || row.student?.educationUnit?.program_type || row.student?.metadata?.program_type
                    const isBoardingStudent = unitProgram === 'boarding'
                    return (
                      <div className="space-y-1">
                        <PersonIdentityCell
                          name={row.student?.full_name || 'Santri'}
                          subtitle={`NIS: ${row.student?.nis || '-'} • Kelas: ${row.student?.kelas?.nama_kelas || '-'}`}
                          avatarUrl={row.student?.photo_url || row.student?.avatar_url || row.student?.foto}
                          gender={row.student?.gender || row.student?.jenis_kelamin}
                          category="student"
                          size="sm"
                        />
                        <AppBadge variant={isBoardingStudent ? 'warning' : 'neutral'} size="xs">
                          {isBoardingStudent ? 'Boarding' : 'Fullday'}
                        </AppBadge>
                      </div>
                    )
                  },
                },
                {
                  key: 'category',
                  label: 'Kluster & Pelanggaran',
                  render: (row) => (
                    <div className="max-w-xs space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {getClusterBadge(row.category?.cluster)}
                        {getLevelBadge(row.category?.level)}
                        {row.category?.is_permanent && (
                          <AppBadge variant="danger" size="xs">PERMANEN</AppBadge>
                        )}
                      </div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{row.category?.name}</p>
                      <p className="text-xs text-slate-500 line-clamp-1">{row.description}</p>
                    </div>
                  ),
                },
                {
                  key: 'points',
                  label: 'Poin',
                  align: 'center',
                  render: (row) => (
                    <AppBadge variant="danger" size="sm">
                      {Number(row.points) > 0 ? `+${row.points}` : row.points}
                    </AppBadge>
                  ),
                },
                {
                  key: 'reported_by',
                  label: 'Pencatat (Petugas)',
                  render: (row) => (
                    <div className="whitespace-nowrap">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        {row.reported_by?.name || row.reportedBy?.name || 'Petugas'}
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {row.recorder_role || 'Petugas Lapangan'}
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'consequence',
                  label: 'Tindakan Langsung',
                  render: (row) => (
                    <span className="text-slate-600 dark:text-slate-300 block line-clamp-2 max-w-xs">
                      {row.direct_consequence_notes || row.category?.direct_consequence || '-'}
                    </span>
                  ),
                },
                {
                  key: 'aksi',
                  label: 'Aksi',
                  align: 'right',
                  render: (row) => (
                    <AppButton
                      size="sm"
                      variant="primary"
                      onClick={() => handleOpenSummary(row.student_id)}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      Lembar Skor
                    </AppButton>
                  ),
                },
              ]}
            />

            {/* Pagination (Canonical AppPagination) */}
            {pagination.total > 0 && (
              <div className="p-4 border-t border-emerald-200/80 dark:border-emerald-800/60">
                <AppPagination
                  currentPage={pagination.current_page}
                  totalPages={pagination.last_page}
                  totalItems={pagination.total}
                  itemsPerPage={violationsPerPage}
                  onPageChange={(p) => fetchViolations(p)}
                  onItemsPerPageChange={(val) => { setViolationsPerPage(val); fetchViolations(1, val) }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: KATALOG MASTER TATA TERTIB */}
      {activeTab === 'rules' && (
        <div className="mt-4 space-y-4">
          <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-sm dark:bg-[#1B2433]">
            {/* Toolbar Master */}
            <div className="p-4 sm:p-5 bg-emerald-500/10 border-b border-emerald-200/80 dark:border-emerald-800/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto flex-1 max-w-2xl">
                <div className="relative w-full sm:flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 z-10" />
                  <input
                    type="text"
                    placeholder="Cari pasal atau teks tata tertib..."
                    value={masterSearch}
                    onChange={(e) => setMasterSearch(e.target.value)}
                    className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-9 pr-8 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none shadow-xs transition-all"
                  />
                </div>
                <HeroUiFilterSelect
                  value={masterCluster}
                  onChange={(val) => setMasterCluster(val || 'all')}
                  options={[
                    { value: 'all', label: 'Semua Kluster (A-D)' },
                    { value: 'peraturan_umum', label: 'A. Peraturan Umum' },
                    { value: 'kelas_halaqoh', label: 'B. Kelas & Halaqoh' },
                    { value: 'asrama', label: 'C. Peraturan Asrama' },
                    { value: 'masjid', label: 'D. Peraturan di Masjid' },
                  ]}
                  placeholder="Semua Kluster (A-D)"
                  size="sm"
                  className="w-full sm:w-52"
                />
              </div>

              {isAdmin && (
                <PageToolbarActions
                  primaryAction={{
                    label: 'Tambah Aturan / Kategori',
                    onClick: () => {
                      const defaultType = masterType === 'achievement' ? 'achievement' : 'violation'
                      setEditingCategory(null)
                      setCategoryForm({
                        type: defaultType,
                        cluster: 'peraturan_umum',
                        pasal_number: '1',
                        rule_name: '',
                        name: '',
                        violation_detail: '',
                        level: 'ringan',
                        code: `${defaultType === 'achievement' ? 'ACH' : 'VIO'}-${Date.now().toString().slice(-4)}`,
                        point_weight: '',
                        direct_consequence: '',
                        is_permanent: false,
                        target_unit_type: 'all',
                      })
                      setIsCategoryModalOpen(true)
                    },
                  }}
                />
              )}
            </div>

            {/* Sub-Tab Filter Jenis Kategori (HeroUI Segmented Tabs) */}
            <div className="px-4 sm:px-5 py-2.5 bg-[#F2FBF7] dark:bg-emerald-950/30 border-b border-emerald-200/80 dark:border-emerald-800/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs">
                {[
                  { id: 'all', label: 'Semua Jenis', count: masterTypeCounts.all },
                  { id: 'violation', label: 'Pelanggaran (Minus)', count: masterTypeCounts.violation },
                  { id: 'achievement', label: 'Prestasi & Kebaikan (Plus)', count: masterTypeCounts.achievement },
                ].map((sub) => {
                  const isActive = masterType === sub.id
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setMasterType(sub.id)}
                      className={
                        isActive
                          ? 'bg-emerald-600 text-white font-black shadow-xs rounded-lg px-3 py-1.5 text-xs transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer'
                          : 'text-slate-700 hover:text-emerald-700 hover:bg-emerald-500/10 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg px-3 py-1.5 text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer'
                      }
                    >
                      <span>{sub.label}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${isActive
                          ? 'bg-white text-emerald-800'
                          : 'bg-emerald-600 text-white'
                          }`}
                      >
                        {sub.count}
                      </span>
                    </button>
                  )
                })}
              </div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Menampilkan {filteredMasterCategories.length} dari {categories.length} kategori
              </span>
            </div>

            {/* Table Master Rules (Canonical AppDataTable) */}
            <AppDataTable
              data={filteredMasterCategories}
              keyField="id"
              isLoading={categoriesLoading}
              showToolbar={false}
              showPagination={false}
              emptyIcon={Scale}
              emptyTitle="Belum Ada Aturan Pada Filter Ini"
              emptyDescription="Tidak ada butir aturan tata tertib atau prestasi yang cocok dengan filter."
              columns={[
                {
                  key: 'code',
                  label: 'Kode & No',
                  render: (cat) => (
                    <div className="whitespace-nowrap font-mono font-bold text-slate-700 dark:text-slate-300">
                      {cat.code}
                      <span className="block text-[10px] text-slate-500 font-sans font-normal">
                        No. {cat.pasal_number || '-'}
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'rule_name',
                  label: 'Jenis & Induk',
                  render: (cat) => {
                    const isAchievement = String(cat.type || '').toLowerCase() === 'achievement'
                    return (
                      <div className="max-w-xs space-y-1">
                        <AppBadge variant={isAchievement ? 'success' : 'danger'} size="xs">
                          {isAchievement ? 'Prestasi (+)' : 'Pelanggaran (-)'}
                        </AppBadge>
                        <span className="font-bold text-emerald-900 dark:text-emerald-300 block line-clamp-2">
                          {cat.rule_name || '-'}
                        </span>
                        <span className="text-[10px] text-slate-500 uppercase">{cat.cluster?.replace('_', ' ')}</span>
                      </div>
                    )
                  },
                },
                {
                  key: 'name',
                  label: 'Nama Kategori & Rincian',
                  render: (cat) => (
                    <div className="max-w-sm">
                      <p className="font-bold text-slate-900 dark:text-white">{cat.name}</p>
                      {cat.violation_detail && (
                        <p className="text-xs text-slate-500 mt-0.5 italic">Rincian: {cat.violation_detail}</p>
                      )}
                    </div>
                  ),
                },
                {
                  key: 'point_weight',
                  label: 'Poin',
                  align: 'center',
                  render: (cat) => {
                    const isAchievement = String(cat.type || '').toLowerCase() === 'achievement'
                    const absWeight = Math.abs(Number(cat.point_weight || 0))
                    return (
                      <AppBadge variant={isAchievement ? 'success' : 'danger'} size="sm">
                        {isAchievement ? `+${absWeight}` : `-${absWeight}`}
                      </AppBadge>
                    )
                  },
                },
                {
                  key: 'level',
                  label: 'Tingkat',
                  render: (cat) => getLevelBadge(cat.level),
                },
                {
                  key: 'direct_consequence',
                  label: 'Konsekuensi / Apresiasi',
                  render: (cat) => (
                    <span className="text-slate-700 dark:text-slate-300 font-medium max-w-xs block">
                      {cat.direct_consequence || '-'}
                    </span>
                  ),
                },
                {
                  key: 'is_permanent',
                  label: 'Status',
                  align: 'center',
                  render: (cat) =>
                    cat.is_permanent ? (
                      <AppBadge variant="danger" size="xs">PERMANEN</AppBadge>
                    ) : (
                      <span className="text-slate-400 text-xs">-</span>
                    ),
                },
                ...(isAdmin
                  ? [
                    {
                      key: 'aksi',
                      label: 'Aksi',
                      align: 'right',
                      render: (cat) => (
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategory(cat)
                              setCategoryForm({
                                type: cat.type || 'violation',
                                cluster: cat.cluster || 'peraturan_umum',
                                pasal_number: cat.pasal_number || '1',
                                rule_name: cat.rule_name || '',
                                name: cat.name || '',
                                violation_detail: cat.violation_detail || '',
                                level: cat.level || 'ringan',
                                code: cat.code || '',
                                point_weight: cat.point_weight !== undefined && cat.point_weight !== null ? Math.abs(Number(cat.point_weight)) : '',
                                direct_consequence: cat.direct_consequence || '',
                                is_permanent: Boolean(cat.is_permanent),
                                target_unit_type: cat.target_unit_type || 'all',
                              })
                              setIsCategoryModalOpen(true)
                            }}
                            aria-label={`Edit ${cat.name}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg bg-amber-500 hover:bg-amber-600 text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              Swal.fire({
                                title: 'Hapus Aturan?',
                                text: `Hapus aturan ${cat.name}?`,
                                icon: 'warning',
                                showCancelButton: true,
                                confirmButtonText: 'Ya, Hapus',
                              }).then(async (res) => {
                                if (res.isConfirmed) {
                                  await disciplineService.deleteCategory(cat.id)
                                  fetchCategories()
                                }
                              })
                            }}
                            aria-label={`Hapus ${cat.name}`}
                            className="inline-flex size-8 items-center justify-center rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ),
                    },
                  ]
                  : []),
              ]}
            />
          </div>
        </div>
      )}

      {/* TAB 3: SKALA AMBANG BATAS POIN (1 - 250 POIN) */}
      {activeTab === 'thresholds' && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {thresholds.map((t) => (
            <Card
              key={t.id}
              className={`border-2 ${t.stage_order >= 5
                ? 'border-rose-300 dark:border-rose-800/60 bg-white dark:bg-rose-950/20'
                : t.stage_order >= 3
                  ? 'border-amber-300 dark:border-amber-800/60 bg-white dark:bg-amber-950/20'
                  : 'border-emerald-300 dark:border-emerald-800/60 bg-white dark:bg-emerald-950/20'
                }`}
            >
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <AppBadge variant={t.stage_order >= 5 ? 'danger' : t.stage_order >= 3 ? 'warning' : 'success'} size="sm">
                    Tingkat {t.stage_order}: {t.min_points} - {t.max_points ? `${t.max_points} Poin` : '250+ Poin'}
                  </AppBadge>
                  {t.letter_type && (
                    <AppBadge variant="danger" size="xs" className="uppercase">
                      {t.letter_type}
                    </AppBadge>
                  )}
                </div>

                <div>
                  <h4 className="font-black text-sm text-slate-900 dark:text-white">{t.sanction_name}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-medium">{t.sanction_details}</p>
                </div>

                {t.notes && (
                  <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-slate-500">
                    <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">Keterangan:</span>
                    {t.notes}
                  </div>
                )}

                <div className="pt-2 border-t border-emerald-200/80 dark:border-emerald-800/80 flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>Panggilan Ortu: {t.requires_parent_call ? 'Wajib' : 'Tidak'}</span>
                  <span>Dikeluarkan: {t.is_expulsion ? 'Ya' : 'Tidak'}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 4. MODAL INPUT PELANGGARAN KEDISIPLINAN */}
      <AppModal
        isOpen={isInputModalOpen}
        onClose={() => !savingViolation && setIsInputModalOpen(false)}
        title="Catat Pelanggaran Tata Tertib"
        badge="Buku Saku"
        description="Input poin kelakuan santri/siswa sesuai Buku Saku Peraturan Resmi"
        icon={ShieldAlert}
        maxWidth="max-w-3xl"
        disableBackdropClose={savingViolation}
        hideCloseButton={savingViolation}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsInputModalOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-white hover:bg-emerald-500/10 text-emerald-800 dark:bg-slate-900 dark:text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-emerald-200 dark:border-emerald-800/60"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              form="discipline-violation-form"
              disabled={savingViolation || !selectedStudent || !selectedCategory || (studentUnitContext && !studentUnitContext.isAuthorized)}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              <span>{savingViolation ? 'Menyimpan...' : 'Simpan Catatan Poin'}</span>
            </button>
          </>
        }
      >
        <form id="discipline-violation-form" onSubmit={handleSubmitViolation} className="space-y-5 text-xs">
          {/* SEKSI 1: IDENTIFIKASI SANTRI / SISWA */}
          <div className="p-4 rounded-xl bg-[#F2FBF7] dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#059669] text-white text-[10px] font-black">1</span>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  Identifikasi Santri / Siswa yang Melanggar <span className="text-rose-500">*</span>
                </h4>
              </div>
              {!selectedStudent && (
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {studentsLoading ? 'Mencari...' : `${studentsList.length} santri tersedia`}
                </span>
              )}
            </div>

            {!selectedStudent ? (
              <div className="space-y-2.5">
                {/* Filter Bar Siswa: Unit Pendidikan (Boarding/Fullday otomatis mengikuti Unit) & Search Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <HeroUiFilterSelect
                    disabled={!canSwitchUnit}
                    value={modalUnitFilter}
                    onChange={(val) => setModalUnitFilter(val || 'all')}
                    options={unitFilterOptions}
                    placeholder="Pilih Unit Pendidikan..."
                    icon={Building}
                    searchable={true}
                    size="sm"
                    className="w-full"
                  />

                  {/* Search Input Santri */}
                  <div className="relative w-full">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 z-10" />
                    <UiInput
                      type="text"
                      placeholder="Ketik nama lengkap, NIS, atau NISN santri..."
                      value={studentSearchInput}
                      onChange={(e) => setStudentSearchInput(e.target.value)}
                      className="h-9 rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-9 text-xs"
                    />
                  </div>
                </div>

                {/* Hasil Daftar Siswa / Santri */}
                {studentsLoading ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="size-6 text-emerald-600 animate-spin" />
                    <span className="text-xs text-slate-500">Memuat data santri...</span>
                  </div>
                ) : studentsList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                    {studentsList.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedStudent(st)
                          setViolationForm((prev) => ({ ...prev, student_id: st.id }))
                          setStudentSearchInput(st.name)
                        }}
                        className="w-full text-left p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white hover:bg-emerald-500/10 dark:bg-slate-800/80 hover:border-emerald-300 dark:hover:border-emerald-700/80 transition shadow-2xs group flex items-center justify-between gap-2.5 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PersonAvatar
                            src={st.photo_url || st.avatar_url || st.foto}
                            name={st.name}
                            gender={st.gender || st.jenis_kelamin}
                            category="student"
                            size="sm"
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <h5 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                              {st.name}
                            </h5>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              NIS: {st.nis} • {st.kelas_name}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-0.5 shrink-0">
                          <AppBadge variant={st.is_boarding ? 'warning' : 'success'} size="xs">
                            {st.is_boarding ? 'Boarding' : 'Fullday'}
                          </AppBadge>
                          <span className="text-[9px] font-bold text-slate-400">
                            Poin: <span className={st.total_points > 0 ? 'text-rose-600 font-extrabold' : 'text-emerald-600 font-extrabold'}>{st.total_points}</span>
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    Tidak ditemukan santri yang sesuai dengan kriteria filter.
                  </div>
                )}
              </div>
            ) : (
              /* KARTU SANTRI TERPILIH (HERO UI CARD) */
              <div className="p-3.5 rounded-xl bg-white dark:bg-card-dark border border-emerald-200/80 dark:border-emerald-800/60 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PersonAvatar
                    src={selectedStudent.photo_url || selectedStudent.avatar_url || selectedStudent.foto}
                    name={selectedStudent.name}
                    gender={selectedStudent.gender || selectedStudent.jenis_kelamin}
                    category="student"
                    size="md"
                    className="shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {selectedStudent.name}
                      </h4>
                      <AppBadge variant={studentUnitContext?.isBoarding ? 'warning' : 'info'} size="xs">
                        {studentUnitContext?.isBoarding ? 'Santri Boarding' : 'Siswa Fullday'}
                      </AppBadge>
                    </div>
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-0.5">
                      {studentUnitContext?.unitName} • Kelas: {selectedStudent.kelas_name} • NIS: {selectedStudent.nis}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-400">
                        Akumulasi: <span className="text-rose-600 font-black">{selectedStudent.total_points || 0} Poin</span>
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-400">
                        {selectedStudent.risk_status}
                      </span>
                    </div>
                  </div>
                </div>
                <AppButton
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    setSelectedStudent(null)
                    setViolationForm((prev) => ({ ...prev, student_id: '' }))
                    setStudentSearchInput('')
                  }}
                >
                  Ganti Santri
                </AppButton>
              </div>
            )}

            {/* STATUS VERIFIKASI WEWENANG INPUT */}
            {studentUnitContext && (
              <div className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${studentUnitContext.isAuthorized
                ? 'bg-[#F2FBF7] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                : 'bg-rose-600 text-white border border-rose-700'
                }`}>
                {studentUnitContext.isAuthorized ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Wewenang Terverifikasi: Diizinkan mencatat poin kelakuan pada {studentUnitContext.unitName}.</span>
                  </>
                ) : (
                  <>
                    <AlertOctagon className="w-4 h-4 text-white shrink-0" />
                    <span>{studentUnitContext.reason}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* SEKSI 2: PILIH ATURAN & PASAL BUKU SAKU */}
          <div className="p-4 rounded-xl bg-[#F2FBF7] dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="flex items-center justify-center w-5 h-5 rounded-lg bg-[#059669] text-white text-[10px] font-black">2</span>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  {modalCategoryType === 'achievement' ? 'Pilih Butir Prestasi / Positif (+)' : 'Pilih Butir Pelanggaran Buku Saku (-)'} <span className="text-rose-500">*</span>
                </h4>
              </div>
              <div className="inline-flex rounded-lg border border-emerald-200 bg-white p-0.5 dark:bg-slate-900 dark:border-emerald-800">
                <button
                  type="button"
                  onClick={() => {
                    setModalCategoryType('violation')
                    setSelectedCategory(null)
                    setViolationForm((prev) => ({ ...prev, category_id: '', points: 0 }))
                  }}
                  className={`px-3 py-1 rounded-md text-[11px] font-black transition-all cursor-pointer ${modalCategoryType === 'violation'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-rose-700 dark:text-slate-300'
                    }`}
                >
                  Pelanggaran (-)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalCategoryType('achievement')
                    setSelectedCategory(null)
                    setViolationForm((prev) => ({ ...prev, category_id: '', points: 0 }))
                  }}
                  className={`px-3 py-1 rounded-md text-[11px] font-black transition-all cursor-pointer ${modalCategoryType === 'achievement'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300'
                    }`}
                >
                  Prestasi / Positif (+)
                </button>
              </div>
            </div>

            {/* Filter Kluster & Search Kata Kunci */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <HeroUiFilterSelect
                value={modalCategoryCluster}
                onChange={(val) => setModalCategoryCluster(val || 'all')}
                options={[
                  { value: 'all', label: 'Semua Kluster (122 Pasal)', badge: '122' },
                  { value: 'peraturan_umum', label: 'A. Peraturan Umum', badge: 'Kluster A' },
                  { value: 'kelas_halaqoh', label: 'B. Kelas & Halaqoh', badge: 'Kluster B' },
                  { value: 'asrama', label: 'C. Peraturan Asrama', badge: 'Kluster C' },
                  { value: 'masjid', label: 'D. Peraturan di Masjid', badge: 'Kluster D' },
                ]}
                placeholder="Pilih Kluster Tata Tertib"
                icon={Scale}
                size="sm"
                className="w-full"
              />

              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 z-10" />
                <UiInput
                  type="text"
                  placeholder="Cari kata kunci pasal / pelanggaran..."
                  value={modalCategorySearch}
                  onChange={(e) => setModalCategorySearch(e.target.value)}
                  className="h-9 rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-9 text-xs"
                />
              </div>
            </div>

            {/* Dropdown Aturan Pelanggaran HeroUI */}
            <div>
              <HeroUiFilterSelect
                id="modal-select-category"
                value={selectedCategory?.id ? String(selectedCategory.id) : ''}
                onChange={(val) => {
                  const cat = categories.find((c) => String(c.id) === String(val))
                  setSelectedCategory(cat || null)
                  if (cat) {
                    setViolationForm((prev) => ({
                      ...prev,
                      category_id: cat.id,
                      points: cat.point_weight,
                      points: Math.abs(Number(cat.point_weight) || 0),
                      direct_consequence_notes: cat.direct_consequence || '',
                    }))
                  } else {
                    setViolationForm((prev) => ({
                      ...prev,
                      category_id: '',
                      points: 0,
                      direct_consequence_notes: '',
                    }))
                  }
                }}
                options={modalCategoryOptions}
                placeholder={`-- Pilih Butir Pelanggaran (${filteredModalCategories.length} pasal tersedia) --`}
                icon={BookOpen}
                searchable={true}
                allowClear={true}
                size="md"
                className="w-full"
              />
            </div>

            {/* KARTU PREVIEW PASAL TERPILIH */}
            {selectedCategory && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800/60 space-y-2 text-xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-extrabold text-amber-950 dark:text-amber-200 text-sm">
                    Pasal {selectedCategory.pasal_number}: {selectedCategory.rule_name || selectedCategory.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <AppBadge variant="danger" size="xs">+{selectedCategory.point_weight} Poin</AppBadge>
                    {getLevelBadge(selectedCategory.level)}
                    {selectedCategory.is_permanent && (
                      <AppBadge variant="danger" size="xs">PERMANEN</AppBadge>
                    )}
                  </div>
                </div>

                {selectedCategory.violation_detail && (
                  <p className="text-xs text-amber-900 dark:text-amber-300">
                    <span className="font-bold">Deskripsi:</span> {selectedCategory.violation_detail}
                  </p>
                )}

                {selectedCategory.direct_consequence && (
                  <div className="p-2.5 rounded-xl bg-[#F2FBF7] dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-800/60 text-xs">
                    <span className="font-bold text-rose-700 dark:text-rose-400 block">
                      Sanksi Langsung Buku Saku:
                    </span>
                    <span className="text-slate-800 dark:text-slate-200 font-medium">
                      {selectedCategory.direct_consequence}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SEKSI 3: DETAIL WAKTU, LOKASI & KRONOLOGI */}
          <div className="p-4 rounded-xl bg-[#F2FBF7] dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#059669] text-white text-[10px] font-black">3</span>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Waktu, Lokasi &amp; Kronologi Insiden
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Kejadian
                </label>
                <AppDatePicker
                  value={violationForm.transaction_date}
                  onChange={(val) => setViolationForm({ ...violationForm, transaction_date: typeof val === 'string' ? val : (val?.target?.value ?? '') })}
                  placeholder="Pilih tanggal kejadian"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Lokasi Kejadian
                </label>
                <HeroUiFilterSelect
                  value={violationForm.incident_location}
                  onChange={(val) => setViolationForm((prev) => ({ ...prev, incident_location: val || 'kelas' }))}
                  options={[
                    { value: 'kelas', label: 'Ruang Kelas / Halaqoh' },
                    { value: 'asrama', label: 'Gedung / Kamar Asrama' },
                    { value: 'masjid', label: 'Masjid Pondok' },
                    { value: 'lingkungan_pondok', label: 'Lingkungan Sekolah / Pondok' },
                    { value: 'luar_pondok', label: 'Luar Area Pondok' },
                  ]}
                  placeholder="Pilih Lokasi Kejadian"
                  size="sm"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Poin Pelanggaran
                </label>
                <UiInput
                  type="number"
                  size="sm"
                  value={violationForm.points}
                  onChange={(e) => setViolationForm({ ...violationForm, points: e.target.value })}
                  className="w-full text-xs font-black text-rose-600 rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Kronologi / Keterangan Kejadian <span className="text-rose-500">*</span>
              </label>
              <UiTextArea
                rows={2}
                placeholder="Jelaskan kronologi singkat, waktu kejadian, saksi, atau pembinaan yang telah dilakukan..."
                value={violationForm.description}
                onChange={(e) => setViolationForm({ ...violationForm, description: e.target.value })}
                className="w-full text-xs font-medium rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Tindak Lanjut / Konsekuensi yang Telah Diberikan Langsung
              </label>
              <UiInput
                type="text"
                size="sm"
                placeholder="Contoh: Barang disita ke kantor, berdiri membaca istighfar 15 menit, dll"
                value={violationForm.direct_consequence_notes}
                onChange={(e) => setViolationForm({ ...violationForm, direct_consequence_notes: e.target.value })}
                className="w-full text-xs font-medium rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-800"
              />
            </div>
          </div>

        </form>
      </AppModal>

      {/* 5. MODAL LEMBAR SKOR SANTRI */}
      <AppModal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        title="Lembar Skor Kedisiplinan & Buku Saku Santri"
        badge="Rekapitulasi"
        description="Rekapitulasi berjalan dan status sanksi resmi"
        icon={Scale}
        maxWidth="max-w-3xl"
        bodyClassName="space-y-5 text-xs"
        footer={
          <div className="flex w-full justify-end">
            <button
              type="button"
              onClick={() => setIsSummaryModalOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 dark:bg-slate-900 dark:hover:bg-emerald-950/40 dark:text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-emerald-200 dark:border-emerald-800/60"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Tutup</span>
            </button>
          </div>
        }
      >
        {summaryLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="size-6 text-emerald-600 animate-spin" />
            <span className="text-xs text-slate-500">Memuat lembar skor santri...</span>
          </div>
        ) : summaryData ? (
          <>
            {/* Profil Santri */}
            <div className="p-4 rounded-xl bg-[#F2FBF7] dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <PersonIdentityCell
                name={summaryData.student?.full_name || 'Santri'}
                subtitle={`NIS: ${summaryData.student?.nis || '-'} | Unit: ${(summaryData.student?.education_unit || summaryData.student?.educationUnit)?.name || '-'} | Kelas: ${summaryData.student?.kelas?.nama_kelas || '-'}`}
                avatarUrl={summaryData.student?.photo_url || summaryData.student?.avatar_url}
                gender={summaryData.student?.gender || summaryData.student?.jenis_kelamin}
                category="student"
                size="md"
              />
              <div className="flex items-center gap-2">
                {(() => {
                  const unitProgram = (summaryData.student?.education_unit || summaryData.student?.educationUnit)?.program_type || summaryData.student?.metadata?.program_type
                  const isBoardingSummary = unitProgram === 'boarding'
                  return (
                    <AppBadge variant={isBoardingSummary ? 'warning' : 'neutral'} size="sm">
                      {isBoardingSummary ? 'Boarding' : 'Fullday'}
                    </AppBadge>
                  )
                })()}
              </div>
            </div>

            {/* SPEEDOMETER / RISK PROGRESS BAR (0 - 250 POIN) */}
            <div className="p-5 rounded-xl bg-white dark:bg-card-dark space-y-3 shadow-xl border border-emerald-200/80 dark:border-emerald-800/60">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-wider block">
                    Akumulasi Poin Pelanggaran
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-black text-rose-500">
                      {summaryData.cumulative_points}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">/ 250 Poin Maksimal</span>
                  </div>
                </div>

                <div className="text-right">
                  <AppBadge
                    variant={
                      summaryData.cumulative_points >= 200
                        ? 'danger'
                        : summaryData.cumulative_points >= 100
                          ? 'warning'
                          : 'success'
                    }
                    size="md"
                  >
                    {summaryData.current_stage?.sanction_name || 'Status Aman'}
                  </AppBadge>
                </div>
              </div>

              {/* Bar Visual Progress */}
              <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-700/80 overflow-hidden relative">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${summaryData.cumulative_points >= 200
                    ? 'bg-rose-600'
                    : summaryData.cumulative_points >= 100
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                    }`}
                  style={{ width: `${Math.min(100, (summaryData.cumulative_points / 250) * 100)}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-slate-400 font-bold pt-1 border-t border-emerald-200/80 dark:border-emerald-700/80">
                <span>1 Poin (Ringan)</span>
                <span>31 Poin (Sedang)</span>
                <span>100 Poin (ST)</span>
                <span>150 Poin (SP1)</span>
                <span>200 Poin (SP2)</span>
                <span className="text-rose-500">250 Poin (Keluar)</span>
              </div>
            </div>

            {/* Breakdown 4 Kluster */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs text-center">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60">
                <span className="text-slate-500 text-[10px] font-bold block">A. Umum</span>
                <span className="text-base font-black text-emerald-800 dark:text-emerald-300">
                  {summaryData.breakdown_by_cluster?.peraturan_umum || 0} Poin
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60">
                <span className="text-slate-500 text-[10px] font-bold block">B. Kelas & Halaqoh</span>
                <span className="text-base font-black text-teal-800 dark:text-teal-300">
                  {summaryData.breakdown_by_cluster?.kelas_halaqoh || 0} Poin
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60">
                <span className="text-slate-500 text-[10px] font-bold block">C. Asrama</span>
                <span className="text-base font-black text-amber-700 dark:text-amber-300">
                  {summaryData.breakdown_by_cluster?.asrama || 0} Poin
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60">
                <span className="text-slate-500 text-[10px] font-bold block">D. Masjid</span>
                <span className="text-base font-black text-emerald-700 dark:text-emerald-300">
                  {summaryData.breakdown_by_cluster?.masjid || 0} Poin
                </span>
              </div>
            </div>

            {/* Surat Peringatan Section */}
            <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Surat Peringatan &amp; Teguran Diterbitkan
                </h5>
                {(isAdmin || isWakaKesantrian || isKepsek || isDivisi) && (
                  <AppButton
                    size="sm"
                    variant="danger"
                    onClick={() => handleOpenLetterModal(summaryData.student, 'st')}
                  >
                    <Send className="w-3.5 h-3.5 mr-1" />
                    Terbitkan Surat Peringatan
                  </AppButton>
                )}
              </div>

              {(!summaryData.warning_letters || summaryData.warning_letters.length === 0) ? (
                <p className="text-xs text-slate-500 py-2">Belum ada surat peringatan yang diterbitkan untuk santri ini.</p>
              ) : (
                <div className="space-y-2">
                  {(summaryData.warning_letters || []).map((letRow) => (
                    <div
                      key={letRow.id}
                      className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          No: {letRow.letter_number} ({letRow.letter_type.toUpperCase()})
                        </span>
                        <span className="text-xs text-slate-500">
                          Diterbitkan: {letRow.issue_date} | Akumulasi: {letRow.cumulative_points} Poin
                        </span>
                      </div>
                      <AppBadge variant={letRow.parent_summon_status === 'hadir' ? 'success' : 'warning'} size="sm">
                        {letRow.parent_summon_status?.replace('_', ' ')}
                      </AppBadge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </AppModal>

      {/* 6. MODAL TERBITKAN SURAT PERINGATAN */}
      <AppModal
        isOpen={isLetterModalOpen}
        onClose={() => !savingLetter && setIsLetterModalOpen(false)}
        title="Penerbitan Surat Peringatan / Teguran Resmi"
        badge="Surat Peringatan"
        description="Terbitkan ST, SP1, SP2, atau surat pengembalian resmi santri"
        icon={AlertTriangle}
        variant="danger"
        maxWidth="max-w-lg"
        disableBackdropClose={savingLetter}
        hideCloseButton={savingLetter}
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsLetterModalOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 dark:bg-slate-900 dark:hover:bg-emerald-950/40 dark:text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-emerald-200 dark:border-emerald-800/60"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              form="discipline-letter-form"
              disabled={savingLetter}
              className="h-9.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-rose-600 shadow-md shadow-rose-600/20 disabled:opacity-50"
            >
              <span>{savingLetter ? 'Menerbitkan...' : 'Terbitkan Surat'}</span>
            </button>
          </>
        }
      >
        <form id="discipline-letter-form" onSubmit={handleSubmitLetter} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Jenis Surat Peringatan <span className="text-rose-500">*</span>
            </label>
            <HeroUiFilterSelect
              value={letterForm.letter_type}
              onChange={(val) => setLetterForm((prev) => ({ ...prev, letter_type: val || 'st' }))}
              options={[
                { value: 'st', label: 'Surat Teguran (ST) - Ambang 100 Poin', badge: '100 Poin' },
                { value: 'sp1', label: 'Surat Peringatan Pertama (SP1) - Ambang 150 Poin', badge: '150 Poin' },
                { value: 'sp2', label: 'Surat Peringatan Kedua (SP2) - Ambang 200 Poin', badge: '200 Poin' },
                { value: 'keluar', label: 'Surat Pengembalian ke Orang Tua (Dikeluarkan) - 250 Poin', badge: '250 Poin' },
              ]}
              placeholder="Pilih Jenis Surat Peringatan"
              size="sm"
              className="w-full"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Nomor Surat (Biarkan kosong untuk penomoran otomatis)
            </label>
            <UiInput
              type="text"
              size="sm"
              placeholder="Contoh: ST/PONDOK/XI/2026/001"
              value={letterForm.letter_number}
              onChange={(e) => setLetterForm({ ...letterForm, letter_number: e.target.value })}
              className="w-full rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-800"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Jadwal Pemanggilan Orang Tua / Wali
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <AppDatePicker
                value={(letterForm.parent_summon_date || '').split('T')[0] || ''}
                onChange={(val) => {
                  const datePart = typeof val === 'string' ? val : (val?.target?.value || '')
                  const timePart = (letterForm.parent_summon_date || '').split('T')[1] || '08:00'
                  setLetterForm({
                    ...letterForm,
                    parent_summon_date: datePart ? `${datePart}T${timePart}` : '',
                  })
                }}
                placeholder="Pilih tanggal pemanggilan..."
              />
              <TimePicker
                value={(letterForm.parent_summon_date || '').split('T')[1] || ''}
                onChange={(e) => {
                  const timePart = e?.target?.value || ''
                  const datePart = (letterForm.parent_summon_date || '').split('T')[0] || new Date().toISOString().slice(0, 10)
                  setLetterForm({
                    ...letterForm,
                    parent_summon_date: timePart ? `${datePart}T${timePart}` : datePart,
                  })
                }}
                placeholder="08:00"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Catatan Pembinaan / Isi Surat
            </label>
            <UiTextArea
              rows={3}
              placeholder="Catatan tambahan untuk dicantumkan dalam surat peringatan..."
              value={letterForm.notes}
              onChange={(e) => setLetterForm({ ...letterForm, notes: e.target.value })}
              className="w-full rounded-xl border-emerald-200/80 dark:border-emerald-700/80 bg-white dark:bg-slate-800"
            />
          </div>

        </form>
      </AppModal>

      {/* 7. MODAL MASTER ATURAN TATA TERTIB (CRUD ADMIN) */}
      {isAdmin && (
        <AppModal
          isOpen={isCategoryModalOpen}
          onClose={() => !savingCategory && setIsCategoryModalOpen(false)}
          title={editingCategory ? 'Edit Aturan Tata Tertib' : 'Tambah Aturan Tata Tertib Baru'}
          badge={editingCategory ? 'Perbarui' : 'Aturan Baru'}
          description="Kelola pasal pelanggaran, kluster, bobot poin, dan konsekuensi"
          icon={ShieldAlert}
          maxWidth="max-w-2xl"
          disableBackdropClose={savingCategory}
          hideCloseButton={savingCategory}
          footer={
            <>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="h-9.5 px-4 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 dark:bg-slate-900 dark:hover:bg-emerald-950/40 dark:text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-emerald-200 dark:border-emerald-800/60"
              >
                <X className="size-4" strokeWidth={2} />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                form="discipline-category-form"
                disabled={savingCategory}
                className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
              >
                <span>{savingCategory ? 'Menyimpan...' : 'Simpan Aturan'}</span>
              </button>
            </>
          }
        >
          <form
            id="discipline-category-form"
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                setSavingCategory(true)
                const payload = {
                  ...categoryForm,
                  point_weight: Math.abs(Number(categoryForm.point_weight || 0)),
                }
                if (editingCategory) {
                  await disciplineService.updateCategory(editingCategory.id, payload)
                  Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Kategori tata tertib & poin berhasil diperbarui.' })
                } else {
                  await disciplineService.createCategory(payload)
                  Swal.fire({ icon: 'success', title: 'Berhasil', text: 'Kategori tata tertib & poin berhasil ditambahkan.' })
                }
                setIsCategoryModalOpen(false)
                fetchCategories()
              } catch (err) {
                Swal.fire({ icon: 'error', title: 'Gagal', text: err?.response?.data?.message || 'Terjadi kesalahan.' })
              } finally {
                setSavingCategory(false)
              }
            }}
            className="space-y-3.5 text-xs"
          >
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Jenis Kategori</label>
              <HeroUiFilterSelect
                value={categoryForm.type || 'violation'}
                onChange={(val) => {
                  const nextType = val || 'violation'
                  setCategoryForm((prev) => ({
                    ...prev,
                    type: nextType,
                    is_permanent: nextType === 'achievement' ? false : prev.is_permanent,
                  }))
                }}
                options={[
                  { value: 'violation', label: 'Pelanggaran / Sanksi (Poin Minus)', badge: 'Minus', badgeColor: 'bg-rose-600 text-white' },
                  { value: 'achievement', label: 'Prestasi / Kebaikan (Poin Plus)', badge: 'Plus', badgeColor: 'bg-emerald-600 text-white' },
                ]}
                placeholder="Pilih Jenis Kategori"
                size="sm"
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Kluster</label>
                <HeroUiFilterSelect
                  value={categoryForm.cluster}
                  onChange={(val) => setCategoryForm((prev) => ({ ...prev, cluster: val || 'peraturan_umum' }))}
                  options={[
                    { value: 'peraturan_umum', label: 'A. Peraturan Umum' },
                    { value: 'kelas_halaqoh', label: 'B. Kelas & Halaqoh' },
                    { value: 'asrama', label: 'C. Peraturan Asrama' },
                    { value: 'masjid', label: 'D. Peraturan di Masjid' },
                  ]}
                  placeholder="Pilih Kluster"
                  size="sm"
                  className="w-full"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Nomor / Pasal</label>
                <UiInput
                  type="text"
                  size="sm"
                  value={categoryForm.pasal_number}
                  onChange={(e) => setCategoryForm({ ...categoryForm, pasal_number: e.target.value })}
                  className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Peraturan Induk (Bab/Pasal)
              </label>
              <UiInput
                type="text"
                size="sm"
                placeholder={
                  categoryForm.type === 'achievement'
                    ? 'Contoh: Santri teladan dalam ibadah, adab, dan prestasi'
                    : 'Contoh: Santri wajib menjalankan ibadah sesuai syariat islam'
                }
                value={categoryForm.rule_name}
                onChange={(e) => setCategoryForm({ ...categoryForm, rule_name: e.target.value })}
                className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {categoryForm.type === 'achievement' ? 'Nama Prestasi / Kebaikan' : 'Nama Pelanggaran'}
              </label>
              <UiInput
                type="text"
                size="sm"
                placeholder={
                  categoryForm.type === 'achievement'
                    ? 'Contoh: Lulus Ujian Tasmi’ Al-Qur’an Sekali Duduk'
                    : 'Contoh: Meninggalkan shalat 5 waktu'
                }
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Rincian Spesifik (Opsional)
              </label>
              <UiInput
                type="text"
                size="sm"
                placeholder={
                  categoryForm.type === 'achievement'
                    ? 'Contoh: Mendapat predikat Mumtaz dari penguji'
                    : 'Contoh: Melukai dengan sengaja'
                }
                value={categoryForm.violation_detail}
                onChange={(e) => setCategoryForm({ ...categoryForm, violation_detail: e.target.value })}
                className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Kode Unik</label>
                <UiInput
                  type="text"
                  size="sm"
                  value={categoryForm.code}
                  onChange={(e) => setCategoryForm({ ...categoryForm, code: e.target.value })}
                  className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-mono font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Bobot Poin {categoryForm.type === 'achievement' ? '(Plus)' : '(Minus)'}
                </label>
                <UiInput
                  type="number"
                  min={1}
                  size="sm"
                  value={categoryForm.point_weight}
                  onChange={(e) => setCategoryForm({ ...categoryForm, point_weight: e.target.value })}
                  className={`w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-black focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all ${categoryForm.type === 'achievement' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Tingkat</label>
                <HeroUiFilterSelect
                  value={categoryForm.level}
                  onChange={(val) => setCategoryForm((prev) => ({ ...prev, level: val || 'ringan' }))}
                  options={[
                    { value: 'ringan', label: 'Ringan' },
                    { value: 'sedang', label: 'Sedang' },
                    { value: 'berat', label: 'Berat' },
                  ]}
                  placeholder="Pilih Tingkat"
                  size="sm"
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {categoryForm.type === 'achievement' ? 'Apresiasi / Penghargaan Langsung (Opsional)' : 'Konsekuensi Langsung (Opsional)'}
              </label>
              <UiInput
                type="text"
                size="sm"
                placeholder={
                  categoryForm.type === 'achievement'
                    ? 'Contoh: Piagam apresiasi, sertifikat tahfizh, dll'
                    : 'Contoh: Pakaian disita dan tidak dikembalikan, Diberdirikan, dll'
                }
                value={categoryForm.direct_consequence}
                onChange={(e) => setCategoryForm({ ...categoryForm, direct_consequence: e.target.value })}
                className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
              />
            </div>

            {categoryForm.type !== 'achievement' && (
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_permanent_check"
                  checked={categoryForm.is_permanent}
                  onChange={(e) => setCategoryForm({ ...categoryForm, is_permanent: e.target.checked })}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
                />
                <label htmlFor="is_permanent_check" className="text-xs font-bold text-rose-700 dark:text-rose-400">
                  Poin Pelanggaran Bersifat PERMANENT (Tidak dapat diputihkan)
                </label>
              </div>
            )}
          </form>
        </AppModal>
      )}
    </PageContainer>
  )
}
