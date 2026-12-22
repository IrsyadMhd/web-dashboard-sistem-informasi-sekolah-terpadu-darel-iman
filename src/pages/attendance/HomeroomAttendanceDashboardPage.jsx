import AppPagination from '../../components/app/AppPagination'
import { getActiveAcademicYear } from '../../utils/documentIdentity'
import { HeroUiHeader } from "../../components/ui/HeroUiHeader"
import HeroUiFilterSelect from '../../components/ui/HeroUiFilterSelect'
import HeroUiModalSelect from '../../components/ui/HeroUiModalSelect'
import PersonAvatar from '../../components/ui/PersonAvatar'
import AppButton from '../../components/app/AppButton'
import AppEmptyState from '../../components/app/AppEmptyState'
import { TimePicker } from '../../components/ui/time-picker'
import {
  KpiStatCard
} from '../../components/app'
import {
  useEffect,
  useMemo,
  useState
} from 'react'
import {
  useNavigate
} from 'react-router-dom'
import {
  motion
} from 'framer-motion'
import {
  AlertCircle,
  Award,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileText,
  HeartPulse,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  X
} from 'lucide-react'
import {
  lmsPresensiService
} from '../../services/lmsPresensiService'
import {
  kelasService
} from '../../services/kelasService'
import {
  scheduleService
} from '../../services/scheduleService'
import {
  useAuthStore
} from '../../stores/authStore'
import {
  hasAnyRole
} from '../../auth/portalResolver'
import {
  printCleanTable
} from '../../utils/printHelper'
import {
  usePengaturanStore,
  resolveFoundationName
} from '../../stores/pengaturanStore'
import AppBreadcrumb from '../../components/app/AppBreadcrumb'
import AppBadge from '../../components/app/AppBadge'
import AppSkeleton from '../../components/app/AppSkeleton'
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRoot,
  TableRow
} from '@/components/ui/table'
import { getEducationUnitCategoryStyle } from '../../components/app/EducationUnitBadge'
import AppModal from '@/components/app/AppModal'
import PageContainer from '../../components/app/PageContainer'

// ── Centralized Unit Color Mapping via EducationUnitBadge.jsx ────────────────
function getUnitBadgeStyle(unitName = '') {
  return `border ${getEducationUnitCategoryStyle(unitName).soft}`
}

const SUBJECT_COLORS = [
  'bg-white text-sky-700 border border-sky-300 dark:bg-slate-900 dark:text-sky-300 dark:border-sky-800/60',
  'bg-white text-emerald-700 border border-emerald-300 dark:bg-slate-900 dark:text-emerald-300 dark:border-emerald-800/60',
  'bg-white text-indigo-700 border border-indigo-300 dark:bg-slate-900 dark:text-indigo-300 dark:border-indigo-800/60',
  'bg-white text-violet-700 border border-violet-300 dark:bg-slate-900 dark:text-violet-300 dark:border-violet-800/60',
  'bg-white text-amber-700 border border-amber-300 dark:bg-slate-900 dark:text-amber-300 dark:border-amber-800/60',
  'bg-white text-rose-700 border border-rose-300 dark:bg-slate-900 dark:text-rose-300 dark:border-rose-800/60',
  'bg-white text-teal-700 border border-teal-300 dark:bg-slate-900 dark:text-teal-300 dark:border-teal-800/60',
]

function getSubjectBadgeStyle(subjectName = '', idx = 0) {
  let hash = 0
  const str = String(subjectName)
  for (let i = 0; i < str.length; i++) hash += str.charCodeAt(i)
  const colorIdx = (hash + idx) % SUBJECT_COLORS.length
  return SUBJECT_COLORS[colorIdx]
}

function extractCollection(response) {
  const payload = response?.data ?? response
  if (Array.isArray(payload)) return payload
  return Array.isArray(payload?.data) ? payload.data : []
}

function formatDate(value, includeTime = false) {
  if (!value) return '-'
  const rawValue = String(value)
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(rawValue) ? `${rawValue}T00:00:00` : rawValue)
  if (Number.isNaN(date.getTime())) return rawValue

  const formatter = includeTime ? 'toLocaleString' : 'toLocaleDateString'
  return date[formatter]('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

function formatWorkflowLabel(value) {
  return String(value || '-')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function getStudentName(item) {
  return item?.student?.full_name || item?.student?.nama_lengkap || item?.student_name || item?.siswa_nama || 'Nama Siswa'
}

function getStudentIdentifier(item) {
  const s = item?.student || item
  return (
    s?.nis ||
    s?.nisn ||
    s?.nis_display ||
    s?.metadata?.nis ||
    s?.metadata?.nisn ||
    s?.metadata?.pembiayaan?.nip_pembayaran ||
    s?.metadata?.no_pendaftaran ||
    s?.portal_gate_snapshot?.sipdei_meta?.nis_pembayaran ||
    '-'
  )
}

function getStudentGenderKind(item) {
  const raw = String(
    item?.gender ??
      item?.jenis_kelamin ??
      item?.metadata?.gender ??
      item?.metadata?.jenis_kelamin ??
      ''
  )
    .trim()
    .toLowerCase()
  if (['l', 'male', 'laki-laki', 'laki', 'pria', 'putra'].includes(raw)) return 'L'
  if (['p', 'female', 'perempuan', 'wanita', 'putri'].includes(raw)) return 'P'
  return null
}

function getStudentGenderLabel(item) {
  const kind = getStudentGenderKind(item)
  if (kind === 'L') return 'Laki-laki'
  if (kind === 'P') return 'Perempuan'
  return '-'
}

function getPriorityVariant(priority) {
  const normalized = String(priority || '').toLowerCase()
  if (normalized === 'urgent' || normalized === 'high') return 'danger'
  if (normalized === 'medium') return 'warning'
  if (normalized === 'low') return 'info'
  return 'secondary'
}

function getFollowUpStatusVariant(status) {
  const normalized = String(status || '').toLowerCase()
  if (normalized === 'completed') return 'success'
  if (normalized === 'closed') return 'secondary'
  if (normalized === 'waiting_parent') return 'purple'
  return 'warning'
}

export default function HomeroomAttendanceDashboardPage() {
  const [clsPage, setClsPage] = useState(1)
  const [clsPerPage, setClsPerPage] = useState(10)
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const pengaturan = usePengaturanStore((state) => state.pengaturan)
  const foundationName = resolveFoundationName(pengaturan)
  const [loading, setLoading] = useState(true)
  const [dashboardData, setDashboardData] = useState(null)
  const [pendingPermissions, setPendingPermissions] = useState([])
  const [followUps, setFollowUps] = useState([])
  const [classesList, setClassesList] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [unitFilter, setUnitFilter] = useState('')

  // 1. Modal Detail Rombel & Siswa State
  const [selectedClass, setSelectedClass] = useState(null)
  const [classDetailStudents, setClassDetailStudents] = useState([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)

  // 2. Modal Riwayat Absensi Siswa State
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [studentHistoryLogs, setStudentHistoryLogs] = useState([])
  const [loadingStudentHistory, setLoadingStudentHistory] = useState(false)
  const [isStudentHistoryModalOpen, setIsStudentHistoryModalOpen] = useState(false)

  // 3. Modal Pengajuan Izin Menunggu Verifikasi State
  const [loadingPermissionModal, setLoadingPermissionModal] = useState(false)
  const [permissionModalError, setPermissionModalError] = useState('')
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false)

  // 4. Modal Tindak Lanjut Absensi State
  const [loadingFollowUpModal, setLoadingFollowUpModal] = useState(false)
  const [followUpModalError, setFollowUpModalError] = useState('')
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false)

  // 5. Modal Rekap Presensi Rombel State
  const [rombelRecapData, setRombelRecapData] = useState([])
  const [loadingRombelRecap, setLoadingRombelRecap] = useState(false)
  const [isRombelRecapModalOpen, setIsRombelRecapModalOpen] = useState(false)

  // 6. Modal Tambah Jadwal Pelajaran State
  const [isAddScheduleModalOpen, setIsAddScheduleModalOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState({
    subjectId: '',
    employeeId: '',
    academicYearId: '',
    semesterId: '',
    dayOfWeek: '',
    startTime: '',
    endTime: '',
  })
  const [scheduleOptions, setScheduleOptions] = useState({})
  const [loadingScheduleOptions, setLoadingScheduleOptions] = useState(false)
  const [savingSchedule, setSavingSchedule] = useState(false)
  const [scheduleSuccessMessage, setScheduleSuccessMessage] = useState('')
  const [scheduleError, setScheduleError] = useState('')

  // 7. Modal Daftar Guru Pengampu State
  const [isTeachersModalOpen, setIsTeachersModalOpen] = useState(false)

  const teachersList = useMemo(() => {
    const teachers = Array.isArray(scheduleOptions?.guru) ? scheduleOptions.guru : []
    return teachers.map((teacher) => ({
      id: teacher.id,
      name: teacher.nama_lengkap || '-',
      niy: teacher.niy || teacher.nik || '-',
      subject: teacher.bidang_studi || teacher.jabatan || '-',
      status: teacher.status || '-',
      gender: teacher.jenis_kelamin || teacher.gender || null,
      photo: teacher.foto || teacher.avatar_url || null,
    }))
  }, [scheduleOptions])

  const handleOpenTeachersListModal = () => {
    setIsTeachersModalOpen(true)
  }

  const handleSelectTeacher = (teacher) => {
    setScheduleForm((prev) => ({
      ...prev,
      employeeId: teacher.id,
    }))
    setIsTeachersModalOpen(false)
  }

  const handleOpenAddScheduleModal = async (classItem = null) => {
    const targetClass = classItem || selectedClass || (classesList.length > 0 ? classesList[0] : null)
    if (!targetClass) return

    setSelectedClass(targetClass)
    setScheduleForm({
      subjectId: '',
      employeeId: '',
      academicYearId: '',
      semesterId: '',
      dayOfWeek: '',
      startTime: '',
      endTime: '',
    })
    setScheduleSuccessMessage('')
    setScheduleError('')
    setIsAddScheduleModalOpen(true)
    setLoadingScheduleOptions(true)
    try {
      const response = await scheduleService.getOptions()
      const options = response?.data || response || {}
      setScheduleOptions(options)
      const classOption = (options.kelas || []).find((item) => item.id === targetClass.id)
      const activeYear = (options.tahun_ajaran || options.academic_years || []).find((item) => item.is_active)
      const activeSemester = (options.semester || []).find((item) => item.is_active && (!classOption?.tahun_ajaran_id || item.academic_year_id === classOption.tahun_ajaran_id))
      setScheduleForm((previous) => ({
        ...previous,
        academicYearId: classOption?.tahun_ajaran_id || activeYear?.id || '',
        semesterId: classOption?.semester_id || activeSemester?.id || '',
      }))
    } catch (err) {
      console.error('Failed to load schedule options:', err)
      setScheduleOptions({})
      setScheduleError('Opsi jadwal dari database tidak dapat dimuat.')
    } finally {
      setLoadingScheduleOptions(false)
    }
  }

  const handleSaveSchedule = async (e) => {
    e?.preventDefault()
    setSavingSchedule(true)
    setScheduleError('')
    try {
      const response = await scheduleService.tambah({
        kelas_id: selectedClass?.id,
        employee_id: scheduleForm.employeeId,
        subject_id: scheduleForm.subjectId,
        academic_year_id: scheduleForm.academicYearId,
        semester_id: scheduleForm.semesterId,
        day_of_week: Number(scheduleForm.dayOfWeek),
        time_start: scheduleForm.startTime,
        time_end: scheduleForm.endTime,
        is_active: true,
      })
      const savedSchedule = response?.data || response
      const subjectName = savedSchedule?.subject?.nama_mapel || savedSchedule?.subject?.name || (scheduleOptions.mata_pelajaran || []).find((item) => item.id === scheduleForm.subjectId)?.nama_mapel || (scheduleOptions.mata_pelajaran || []).find((item) => item.id === scheduleForm.subjectId)?.name
      if (subjectName && selectedClass) {
        const updateClassSubjects = (classItem) => ({
          ...classItem,
          mata_pelajaran: Array.from(new Set([...(classItem.mata_pelajaran || []), subjectName])),
        })
        setSelectedClass(updateClassSubjects)
        setClassesList((items) => items.map((item) => (item.id === selectedClass.id ? updateClassSubjects(item) : item)))
      }
      setScheduleSuccessMessage(response?.message || 'Jadwal berhasil disimpan ke database.')
      setIsAddScheduleModalOpen(false)
    } catch (err) {
      console.error('Failed to save schedule:', err)
      setScheduleError(err?.response?.data?.message || 'Jadwal tidak dapat disimpan.')
    } finally {
      setSavingSchedule(false)
    }
  }

  const userRoles = useMemo(() => user?.roles || (user?.role ? [user.role] : []), [user])
  const isKepsekOrDivisi = useMemo(
    () =>
      hasAnyRole(userRoles, [
        'Kepala Sekolah',
        'kepala_sekolah',
        'kepsek',
        'KepalaSekolah',
        'Divisi Pendidikan',
        'divisi_pendidikan',
        'DivisiPendidikan',
        'Kepala Bidang Pendidikan',
        'Super Admin',
        'super_admin',
        'Admin',
      ]),
    [userRoles]
  )

  const stats = useMemo(() => ({
    total_students: dashboardData?.stats?.total_students ?? dashboardData?.total_students ?? 0,
    attendance_rate: dashboardData?.stats?.attendance_rate ?? dashboardData?.attendance_rate ?? null,
    attendance_count: dashboardData?.stats?.attendance_count ?? dashboardData?.attendance_count ?? null,
    present_today: dashboardData?.stats?.present_today ?? dashboardData?.present ?? 0,
    sick_today: dashboardData?.stats?.sick_today ?? dashboardData?.sick ?? 0,
    permission_today: dashboardData?.stats?.permission_today ?? dashboardData?.permission ?? 0,
    absent_today: dashboardData?.stats?.absent_today ?? dashboardData?.absent ?? 0,
  }), [dashboardData])

  useEffect(() => {
    let active = true
    const fetchData = async () => {
      setLoading(true)
      try {
        const [dashRes, permRes, followRes] = await Promise.all([
          lmsPresensiService.getHomeroomDashboard().catch(() => null),
          lmsPresensiService.getHomeroomPermissions({ status: 'pending' }).catch(() => ({ data: [] })),
          lmsPresensiService.getFollowUps({ status: 'new' }).catch(() => ({ data: [] })),
        ])

        if (!active) return
        const dashData = dashRes?.data || dashRes || null
        setDashboardData(dashData)

        setPendingPermissions(extractCollection(permRes))

        setFollowUps(extractCollection(followRes))

        if (Array.isArray(dashData?.classes) && dashData.classes.length > 0) {
          setClassesList(dashData.classes)
        } else {
          const kelasRes = await kelasService.getDaftar({ per_page: 100 }).catch(() => null)
          const rawKelas = kelasRes?.data || []
          const mappedKelas = rawKelas.map((k) => ({
            id: k.id,
            nama_kelas: k.nama_kelas,
            kode_kelas: k.kode_kelas,
            unit_name: k.unit_pendidikan?.name || k.unit_pendidikan?.code || '-',
            wali_kelas: k.wali_kelas?.nama_tampil || k.wali_kelas?.nama_lengkap || 'Belum Ditentukan',
            wali_kelas_niy: k.wali_kelas?.niy || null,
            wali_kelas_photo: k.wali_kelas?.foto || k.wali_kelas?.avatar_url || null,
            wali_kelas_gender: k.wali_kelas?.jenis_kelamin || k.wali_kelas?.gender || null,
            mata_pelajaran: [],
            jumlah_siswa: k.jumlah_siswa || 0,
            kapasitas: k.kapasitas || 0,
          }))
          setClassesList(mappedKelas)
        }
      } catch (err) {
        console.error('Failed to load homeroom dashboard:', err)
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchData()
    return () => {
      active = false
    }
  }, [])

  const handleOpenPermissionModal = async () => {
    setIsPermissionModalOpen(true)
    setPermissionModalError('')
    setLoadingPermissionModal(true)

    try {
      const response = await lmsPresensiService.getHomeroomPermissions({ status: 'pending', per_page: 100 })
      setPendingPermissions(extractCollection(response))
    } catch (err) {
      console.error('Failed to load permission modal data:', err)
      setPermissionModalError('Data pengajuan izin/sakit tidak dapat dimuat saat ini.')
    } finally {
      setLoadingPermissionModal(false)
    }
  }

  const handleOpenFollowUpModal = async () => {
    setIsFollowUpModalOpen(true)
    setFollowUpModalError('')
    setLoadingFollowUpModal(true)

    try {
      const response = await lmsPresensiService.getFollowUps({ status: 'new', per_page: 100 })
      setFollowUps(extractCollection(response))
    } catch (err) {
      console.error('Failed to load follow-up modal data:', err)
      setFollowUpModalError('Data tindak lanjut absensi tidak dapat dimuat saat ini.')
    } finally {
      setLoadingFollowUpModal(false)
    }
  }

  const unitOptions = useMemo(() => {
    const set = new Set()
    classesList.forEach((c) => {
      if (c.unit_name && c.unit_name !== '-') set.add(c.unit_name)
    })
    return Array.from(set).sort()
  }, [classesList])

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return classesList.filter((item) => {
      if (unitFilter && item.unit_name !== unitFilter) return false
      if (!q) return true
      return (
        item.nama_kelas?.toLowerCase().includes(q) ||
        item.kode_kelas?.toLowerCase().includes(q) ||
        item.wali_kelas?.toLowerCase().includes(q) ||
        item.unit_name?.toLowerCase().includes(q) ||
        (Array.isArray(item.mata_pelajaran) && item.mata_pelajaran.some((m) => m.toLowerCase().includes(q)))
      )
    })
  }, [classesList, searchQuery, unitFilter])

  // Open Rombel Detail Modal
  const handleViewClassDetail = async (classItem) => {
    setSelectedClass(classItem)
    setIsDetailModalOpen(true)
    setLoadingStudents(true)
    try {
      const res = await kelasService.getSiswaRombel(classItem.id)
      const list = res?.siswa || res?.data || (Array.isArray(res) ? res : [])
      setClassDetailStudents(list)
    } catch (err) {
      console.error('Failed to load class students:', err)
      setClassDetailStudents([])
    } finally {
      setLoadingStudents(false)
    }
  }

  // Open Student Attendance History Modal (Pop-up inside modal, no navigation)
  const handleOpenStudentHistory = async (siswaItem) => {
    setSelectedStudent(siswaItem)
    setIsStudentHistoryModalOpen(true)
    setLoadingStudentHistory(true)
    try {
      const res = await lmsPresensiService.getDaftar({ siswa_id: siswaItem.id }).catch(() => ({ data: [] }))
      const logs = res?.data || (Array.isArray(res) ? res : [])
      setStudentHistoryLogs(Array.isArray(logs) ? logs : [])
    } catch (err) {
      console.error('Failed to fetch student attendance history:', err)
      setStudentHistoryLogs([])
    } finally {
      setLoadingStudentHistory(false)
    }
  }

  // Helper to compute student attendance statistics dynamically (no hardcode)
  const getStudentRecapStats = (siswaItem, logs = []) => {
    const sId = String(siswaItem?.id || siswaItem?.siswa_id || '')
    const studentLogs = logs.filter((log) => String(log.siswa_id || log.student_id || log.student?.id) === sId)

    let hadir = siswaItem?.hadir_count ?? siswaItem?.hadir ?? 0
    let izin = siswaItem?.izin_count ?? siswaItem?.izin ?? 0
    let sakit = siswaItem?.sakit_count ?? siswaItem?.sakit ?? 0
    let alpa = siswaItem?.alpa_count ?? siswaItem?.alpa ?? 0

    if (studentLogs.length > 0) {
      hadir = studentLogs.filter((l) => l.status_hadir === 'hadir' || l.status_hadir === 'terlambat').length
      izin = studentLogs.filter((l) => l.status_hadir === 'izin').length
      sakit = studentLogs.filter((l) => l.status_hadir === 'sakit').length
      alpa = studentLogs.filter((l) => l.status_hadir === 'alpa' || l.status_hadir === 'tanpa_keterangan').length
    }

    const total = hadir + izin + sakit + alpa
    const pct = total > 0 ? Math.round((hadir / total) * 100) : (siswaItem?.attendance_rate ?? null)

    return { hadir, izin, sakit, alpa, total, pct }
  }

  const rombelAttendanceRate = useMemo(() => {
    if (!rombelRecapData || rombelRecapData.length === 0) {
      return dashboardData?.attendance_rate || stats?.attendance_rate || 0
    }
    const totalLogs = rombelRecapData.length
    const presentLogs = rombelRecapData.filter(
      (l) => l.status_hadir === 'hadir' || l.status_hadir === 'terlambat'
    ).length
    return totalLogs > 0 ? Math.round((presentLogs / totalLogs) * 100) : (dashboardData?.attendance_rate || 0)
  }, [rombelRecapData, dashboardData, stats])

  // Open Rombel Recap Modal (Pop-up inside modal, no navigation)
  const handleOpenRombelRecap = async (classToRecap = null) => {
    const targetClass = classToRecap || selectedClass || (classesList.length > 0 ? classesList[0] : null)
    if (!targetClass) return

    setSelectedClass(targetClass)
    setIsRombelRecapModalOpen(true)
    setLoadingRombelRecap(true)
    try {
      const [res, siswaRes] = await Promise.all([
        lmsPresensiService.getDaftar({ class_id: targetClass.id }).catch(() => ({ data: [] })),
        kelasService.getSiswaRombel(targetClass.id).catch(() => ({ siswa: [] })),
      ])
      const logs = res?.data || (Array.isArray(res) ? res : [])
      setRombelRecapData(Array.isArray(logs) ? logs : [])

      const list = siswaRes?.siswa || siswaRes?.data || (Array.isArray(siswaRes) ? siswaRes : [])
      if (Array.isArray(list) && list.length > 0) {
        setClassDetailStudents(list)
      }
    } catch (err) {
      console.error('Failed to load rombel recap data:', err)
      setRombelRecapData([])
    } finally {
      setLoadingRombelRecap(false)
    }
  }

  // Dedicated Official Print Function via Canonical Utility
  const handlePrintModalReport = (type) => {
    const unitName = selectedClass?.unit_name || selectedClass?.unit || ''
    const periodLabel = `Tahun Ajaran ${getActiveAcademicYear()}`
    const currentDate = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    const signatures = [
      {
        topLabel: 'Mengetahui,',
        role: 'Kepala Sekolah',
        name: '( ______________________ )',
      },
      {
        topLabel: currentDate,
        role: 'Wali Kelas / Guru Pengampu',
        name: `( ${selectedClass?.wali_kelas || '______________________'} )`,
      },
    ]

    if (type === 'classDetail') {
      printCleanTable({
        title: `LAPORAN DETAIL ROMBEL & DAFTAR SISWA - ${selectedClass?.nama_kelas || ''}`,
        subtitle: `Wali Kelas: ${selectedClass?.wali_kelas || 'Belum Ditentukan'} • Total Siswa: ${classDetailStudents.length || selectedClass?.jumlah_siswa || 0} Siswa`,
        headers: ['No', 'NIS / NISN', 'Nama Lengkap Siswa', 'L/P', 'Status'],
        rows: classDetailStudents.map((s, idx) => [
          idx + 1,
          getStudentIdentifier(s),
          s.full_name || s.nama || s.name || 'Nama Siswa',
          getStudentGenderLabel(s),
          s.status || 'Aktif',
        ]),
        unit: unitName,
        user,
        foundationName,
        period: periodLabel,
        signatures,
      })
    } else if (type === 'studentHistory') {
      printCleanTable({
        title: `LAPORAN RIWAYAT PRESENSI SISWA - ${selectedStudent?.full_name || selectedStudent?.nama || ''}`,
        subtitle: `NIS/NISN: ${getStudentIdentifier(selectedStudent)} • Rombel: ${selectedClass?.nama_kelas || '-'} • Total Log: ${studentHistoryLogs.length} Catatan`,
        headers: ['No', 'Tanggal', 'Mata Pelajaran / Pertemuan', 'Status Kehadiran'],
        rows: studentHistoryLogs.map((log, idx) => [
          idx + 1,
          log.tanggal || log.attendance_date || '-',
          log.jadwal?.subject?.name || log.subject_name || `Pertemuan ke-${log.pertemuan_ke || 1}`,
          log.status_hadir || '-',
        ]),
        unit: unitName,
        user,
        foundationName,
        period: periodLabel,
        signatures,
      })
    } else if (type === 'rombelRecap') {
      printCleanTable({
        title: `LAPORAN REKAPITULASI KEHADIRAN SISWA ROMBEL - ${selectedClass?.nama_kelas || ''}`,
        subtitle: `Wali Kelas: ${selectedClass?.wali_kelas || '-'} • Tingkat Kehadiran: ${rombelAttendanceRate}% • Total Siswa: ${classDetailStudents.length || selectedClass?.jumlah_siswa || 0}`,
        headers: ['No', 'NIS', 'Nama Lengkap Siswa', 'Hadir', 'Izin', 'Sakit', 'Alpa', '% Hadir'],
        rows: classDetailStudents.map((s, idx) => {
          const sStats = getStudentRecapStats(s, rombelRecapData)
          return [
            idx + 1,
            getStudentIdentifier(s),
            s.full_name || s.nama || s.name || 'Nama Siswa',
            sStats.hadir,
            sStats.izin,
            sStats.sakit,
            sStats.alpa,
            sStats.pct == null ? '-' : `${sStats.pct}%`,
          ]
        }),
        unit: unitName,
        user,
        foundationName,
        period: periodLabel,
        signatures,
      })
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05, delayChildren: 0.02 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  }

  return (
    <PageContainer maxW="7xl" className="pb-12">
    <motion.div initial="hidden" animate="visible" variants={containerVariants} className="space-y-6">
      {/* Main Dashboard Workspace (Hidden on Print so only Modal Report prints) */}
      <motion.div variants={itemVariants} className="space-y-6 print:hidden">
        {/* BREADCRUMB NAV */}
        <AppBreadcrumb items={[{ label: 'Absensi', href: '/absensi' }, { label: 'Dashboard Wali Kelas' }]} />

        <HeroUiHeader
          title="Dashboard Presensi Wali Kelas"
          subtitle="Monitoring kehadiran siswa rombel binaan, verifikasi surat izin/sakit, rekapitulasi kehadiran berkala, dan notifikasi orang tua."
          badge="Manajemen Presensi Rombel"
          icon={CalendarCheck}
          className="mb-6"
        />

        {/* PRIMARY KPI STATS CARDS - HEROUI CANONICAL */}
        <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiStatCard
            icon={Users}
            title="Total Siswa Rombel"
            value={stats.total_students || 0}
            description="Siswa Aktif Rombel Binaan"
            tone="emerald"
            badge="Siswa"
          />
          <KpiStatCard
            icon={Award}
            title="% Kehadiran Hari Ini"
            value={stats.attendance_rate == null ? '—' : `${stats.attendance_rate}%`}
            description={
              stats.attendance_count
                ? `${stats.present_today} dari ${stats.attendance_count} siswa (${stats.attendance_rate}%)`
                : (stats.total_students ? `${stats.present_today} dari ${stats.total_students} siswa rombel` : 'Belum ada data')
            }
            tone="sky"
            badge="Presensi"
            onClick={() => handleOpenRombelRecap()}
          />
          <KpiStatCard
            icon={AlertCircle}
            title="Verifikasi Izin Menunggu"
            value={pendingPermissions.length}
            description="Menunggu Persetujuan"
            tone="amber"
            badge="Persetujuan"
            onClick={handleOpenPermissionModal}
          />
          <KpiStatCard
            icon={ShieldAlert}
            title="Perlu Tindak Lanjut"
            value={followUps.length}
            description="Siswa Alpa / Bermasalah"
            tone="rose"
            badge="Perhatian"
            onClick={handleOpenFollowUpModal}
          />
        </motion.div>

        {/* Quick Action Navigation */}
        <motion.div variants={itemVariants} className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/25 bg-white p-5 sm:p-6 shadow-md shadow-sm dark:border-emerald-600/35 dark:bg-[#1B2433]">
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0E5C44]/10 text-[#0E5C44] dark:bg-[#3FBF75]/20 dark:text-[#3FBF75]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Aksi Cepat Wali Kelas</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Pintas manajemen presensi rombel, verifikasi izin, tindak lanjut, dan rekap mutabaah</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* 1. Rekap Presensi - Emerald Theme */}
              <button
                type="button"
                onClick={() => handleOpenRombelRecap()}
                className="group flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-2.5 transition-all duration-200 hover:border-emerald-400 hover:shadow-sm dark:border-emerald-800/60 dark:bg-slate-900/50 dark:hover:border-emerald-600 text-left cursor-pointer"
              >
                <div className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 pr-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300">Rekap Presensi</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Laporan Kehadiran</p>
                </div>
              </button>

              {/* 2. Verifikasi Izin - Sky Blue Theme */}
              <button
                type="button"
                onClick={handleOpenPermissionModal}
                className="group flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-2.5 transition-all duration-200 hover:border-sky-400 hover:shadow-sm dark:border-emerald-800/60 dark:bg-slate-900/50 dark:hover:border-sky-600 text-left cursor-pointer"
              >
                <div className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <FileCheck2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 pr-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-700 dark:group-hover:text-sky-300">Verifikasi Izin</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{pendingPermissions.length} Menunggu</p>
                </div>
              </button>

              {/* 3. Tindak Lanjut - Rose Theme */}
              <button
                type="button"
                onClick={handleOpenFollowUpModal}
                className="group flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-2.5 transition-all duration-200 hover:border-rose-400 hover:shadow-sm dark:border-emerald-800/60 dark:bg-slate-900/50 dark:hover:border-rose-600 text-left cursor-pointer"
              >
                <div className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <HeartPulse className="h-5 w-5" />
                </div>
                <div className="min-w-0 pr-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-rose-700 dark:group-hover:text-rose-300">Tindak Lanjut</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{followUps.length} Kasus Siswa</p>
                </div>
              </button>

              {/* 4. Rekap Tahfizh & Mutabaah - Violet Theme */}
              <button
                type="button"
                onClick={() => navigate('/portal-guru/workspace?tab=tahfizh')}
                className="group flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-2.5 transition-all duration-200 hover:border-violet-400 hover:shadow-sm dark:border-emerald-800/60 dark:bg-slate-900/50 dark:hover:border-violet-600 text-left cursor-pointer"
              >
                <div className="flex h-9 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div className="min-w-0 pr-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate group-hover:text-violet-700 dark:group-hover:text-violet-300">Rekap Tahfizh</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Hafalan Al-Qur'an</p>
                </div>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Bagian Dua Kolom: Izin Menunggu & Tindak Lanjut */}
        <motion.div variants={itemVariants} className="grid gap-6 lg:grid-cols-2">
          {/* Kolom 1: Pengajuan Izin Menunggu Verifikasi */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/25 bg-white p-5 sm:p-6 shadow-md shadow-sm space-y-4 dark:border-emerald-600/35 dark:bg-[#1B2433] flex flex-col justify-between h-full">

            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-emerald-500/15 dark:border-emerald-800/40">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <FileCheck2 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Pengajuan Izin Menunggu Verifikasi
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Surat izin dan sakit siswa rombel binaan
                    </p>
                  </div>
                </div>
                <AppButton
                  variant="secondary"
                  size="sm"
                  onClick={handleOpenPermissionModal}
                  className="shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Kelola Semua</span>
                </AppButton>
              </div>

              {loading ? (
                <AppSkeleton rows={3} />
              ) : pendingPermissions.length === 0 ? (
                <AppEmptyState
                  icon={FileCheck2}
                  title="Belum Ada Surat Izin"
                  description="Tidak ada surat izin atau sakit siswa yang menunggu verifikasi saat ini."
                />
              ) : (
                <div className="space-y-2.5">
                  {pendingPermissions.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3 transition-all hover:border-emerald-400 dark:border-emerald-800/60 dark:bg-slate-900/40"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.student?.full_name || item.siswa_nama || 'Nama Siswa'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Jenis: <span className="font-semibold text-slate-700 dark:text-slate-300">{item.permission_type || item.jenis}</span> • Tanggal: {item.start_date || item.tanggal}
                        </p>
                      </div>
                      <AppButton
                        variant="primary"
                        size="sm"
                        onClick={() => navigate('/absensi/rekap-kehadiran?tab=verifikasi')}
                      >
                        <FileCheck2 className="size-3.5" />
                        <span>Verifikasi</span>
                      </AppButton>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Kolom 2: Tindak Lanjut Absensi Siswa */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-rose-500/25 bg-white p-5 sm:p-6 shadow-md shadow-sm space-y-4 dark:border-rose-600/35 dark:bg-[#1B2433] flex flex-col justify-between h-full">

            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-rose-500/15 dark:border-rose-800/40">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
                    <HeartPulse className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Tindak Lanjut Absensi Siswa
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Catatan siswa yang membutuhkan bimbingan & pembinaan
                    </p>
                  </div>
                </div>
                <AppButton
                  variant="danger"
                  size="sm"
                  onClick={handleOpenFollowUpModal}
                  className="shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Lihat Detail</span>
                </AppButton>
              </div>

              {loading ? (
                <AppSkeleton rows={3} />
              ) : followUps.length === 0 ? (
                <AppEmptyState
                  icon={HeartPulse}
                  title="Belum Ada Kasus Aktif"
                  description="Tidak ada catatan tindak lanjut presensi siswa yang aktif."
                />
              ) : (
                <div className="space-y-2.5">
                  {followUps.slice(0, 5).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3 transition-all hover:border-emerald-400 dark:border-emerald-800/60 dark:bg-slate-900/40"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.student?.full_name || item.siswa_nama || 'Siswa'}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Tindakan: <span className="font-medium text-slate-700 dark:text-slate-300">{item.action_taken || '-'}</span>
                        </p>
                      </div>
                      <AppBadge variant="danger">Tindak Lanjut</AppBadge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {isKepsekOrDivisi && (
          <motion.div variants={itemVariants} className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/25 bg-white shadow-md shadow-sm dark:border-emerald-600/35 dark:bg-[#1B2433]">
            <div className="bg-[#F2FBF7] dark:bg-slate-900/50 p-5 border-b border-emerald-500/20 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /> Monitoring Seluruh Kelas & Wali Kelas
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ringkasan daftar rombel, wali kelas penanggung jawab, mata pelajaran, dan total siswa per kelas. Klik baris untuk melihat detail siswa.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {unitOptions.length > 1 && (
                  <HeroUiFilterSelect
                    value={unitFilter}
                    onChange={(val) => { setUnitFilter(val); setClsPage(1) }}
                    options={[
                      { value: '', label: 'Semua Unit' },
                      ...unitOptions.map((u) => ({ value: u, label: u })),
                    ]}
                    placeholder="Semua Unit"
                    icon={Building2}
                    ariaLabel="Filter unit rombel"
                    className="min-w-[165px]"
                  />
                )}

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                  <input
                    type="text"
                    placeholder="Cari kelas, wali kelas, mapel..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setClsPage(1) }}
                    className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] bg-white pl-9 pr-8 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); setClsPage(1) }}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {(searchQuery || unitFilter) && (
                  <AppButton
                    variant="secondary"
                    size="sm"
                    onClick={() => { setSearchQuery(''); setUnitFilter(''); setClsPage(1) }}
                    className="h-10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Atur Ulang</span>
                  </AppButton>
                )}
              </div>
            </div>

            <div className="p-5">
            {loading ? (
              <AppSkeleton rows={4} />
            ) : filteredClasses.length === 0 ? (
              <AppEmptyState
                icon={BookOpen}
                title="Kelas Tidak Ditemukan"
                description="Tidak ada data kelas yang sesuai dengan filter atau pencarian."
              />
            ) : (
              <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                <TableRoot fullBleed={false}>
                  <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
                    <TableRow>
                      <TableHead className="text-xs font-bold">Kelas & Unit</TableHead>
                      <TableHead className="text-xs font-bold">Wali Kelas</TableHead>
                      <TableHead className="text-xs font-bold">Mata Pelajaran</TableHead>
                      <TableHead className="text-center text-xs font-bold">Jumlah Siswa / Rombel</TableHead>
                      <TableHead className="w-16 text-right select-none" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(filteredClasses || []).slice(String(clsPerPage) === 'all' ? 0 : (clsPage - 1) * (Number(clsPerPage) || 10), String(clsPerPage) === 'all' ? (filteredClasses || []).length : clsPage * (Number(clsPerPage) || 10)).map((item, idx) => (
                      <TableRow
                        key={item.id || idx}
                        className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                        onClick={() => handleViewClassDetail(item)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900 dark:text-white text-xs">{item.nama_kelas}</span>
                            <span className={`rounded-lg px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-2xs ${getUnitBadgeStyle(item.unit_name)}`}>
                              {item.unit_name}
                            </span>
                          </div>
                          {item.kode_kelas && (
                            <span className="text-xs text-slate-400 block font-mono mt-0.5">{item.kode_kelas}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <PersonAvatar
                              name={item.wali_kelas}
                              gender={item.wali_kelas_gender}
                              src={item.wali_kelas_photo}
                              category="teacher"
                              size="sm"
                            />
                            <div>
                              <p className="text-xs font-bold text-slate-900 dark:text-white">{item.wali_kelas}</p>
                              {item.wali_kelas_niy && (
                                <p className="text-xs text-slate-400">NIY: {item.wali_kelas_niy}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {Array.isArray(item.mata_pelajaran) && item.mata_pelajaran.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {item.mata_pelajaran.map((mapel, mIdx) => (
                                <span
                                  key={mIdx}
                                  className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold shadow-2xs ${getSubjectBadgeStyle(mapel, mIdx)}`}
                                >
                                  {mapel}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <span className="text-xs italic text-amber-600 dark:text-amber-400 font-medium">Belum ada jadwal mapel</span>
                              <AppButton
                                variant="warning"
                                size="sm"
                                onClick={() => handleOpenAddScheduleModal(item)}
                              >
                                <Plus className="size-3.5" />
                                <span>Tambah Jadwal</span>
                              </AppButton>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <AppBadge variant="info">
                            <Users className="h-3.5 w-3.5 mr-1 inline" />
                            {item.jumlah_siswa} Siswa
                          </AppBadge>
                        </TableCell>
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <AppButton
                            variant="view"
                            size="sm"
                            title="Lihat Detail Siswa & Rombel"
                            aria-label="Lihat Detail Siswa & Rombel"
                            onClick={() => handleViewClassDetail(item)}
                          >
                            <Eye className="size-4" />
                          </AppButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </TableRoot>

                {(filteredClasses || []).length > 0 && (
                  <div className="border-t border-emerald-200/80 dark:border-emerald-800/60 px-4 py-3">
                    <AppPagination
                      currentPage={clsPage}
                      totalItems={(filteredClasses || []).length}
                      itemsPerPage={clsPerPage}
                      onPageChange={setClsPage}
                      onItemsPerPageChange={(val) => { setClsPerPage(val); setClsPage(1) }}
                    />
                  </div>
                )}
              </div>
            )}
            </div>
          </motion.div>
        )}

      </motion.div>

      {/* ── 1. Pop-up Detail Modal for Class & Students ─────────────────────────────── */}
      <AppModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title={`Detail Rombel & Siswa ${selectedClass?.nama_kelas || ''}`}
        description="Rincian informasi kelas, wali kelas penanggung jawab, serta daftar siswa terdaftar dalam rombel ini."
        icon={Eye}
        maxWidth="max-w-3xl"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            {(!Array.isArray(selectedClass?.mata_pelajaran) || selectedClass.mata_pelajaran.length === 0) && (
              <AppButton variant="warning" size="sm" onClick={() => handleOpenAddScheduleModal(selectedClass)}>
                <Plus className="size-4" />
                <span>Tambah Jadwal</span>
              </AppButton>
            )}
            <AppButton variant="print" size="sm" onClick={() => handlePrintModalReport('classDetail')}>
              <Printer className="size-4" />
              <span>Cetak</span>
            </AppButton>
            <AppButton variant="danger" size="sm" onClick={() => setIsDetailModalOpen(false)}>
              Tutup
            </AppButton>
            <AppButton variant="primary" size="sm" onClick={handleOpenRombelRecap}>
              <FileText className="size-4" />
              <span>Rekap Kehadiran Rombel Ini</span>
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-white border border-sky-200/80 rounded-xl dark:bg-slate-900/60 dark:border-sky-800/60">
              <span className="text-xs font-bold uppercase text-sky-600 dark:text-sky-400 block">Unit Pendidikan</span>
              <span className="text-xs font-black text-slate-900 dark:text-white mt-0.5 block">{selectedClass?.unit_name || '-'}</span>
            </div>
            <div className="p-3.5 bg-[#F2FBF7] border border-emerald-200/80 rounded-xl dark:bg-emerald-950/40 dark:border-emerald-800/60">
              <span className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400 block">Wali Kelas</span>
              <span className="text-xs font-black text-slate-900 dark:text-white mt-0.5 block">{selectedClass?.wali_kelas || 'Belum Ditentukan'}</span>
            </div>
            <div className="p-3.5 bg-white border border-violet-200/80 rounded-xl dark:bg-slate-900/60 dark:border-violet-800/60">
              <span className="text-xs font-bold uppercase text-violet-600 dark:text-violet-400 block">Jumlah Siswa</span>
              <span className="text-xs font-black text-violet-700 dark:text-violet-300 mt-0.5 block">{selectedClass?.jumlah_siswa || classDetailStudents.length || 0} Siswa</span>
            </div>
            <div className="p-3.5 bg-white border border-amber-200/80 rounded-xl dark:bg-slate-900/60 dark:border-amber-800/60">
              <span className="text-xs font-bold uppercase text-amber-600 dark:text-amber-400 block">Kapasitas</span>
              <span className="text-xs font-black text-slate-900 dark:text-white mt-0.5 block">{selectedClass?.kapasitas ?? '-'} Siswa</span>
            </div>
          </div>

          {Array.isArray(selectedClass?.mata_pelajaran) && selectedClass.mata_pelajaran.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">Mata Pelajaran &amp; Guru Pengampu:</span>
                <AppButton variant="secondary" size="sm" onClick={handleOpenTeachersListModal}>
                  <Users className="size-3.5" />
                  <span>Daftar Guru Pengampu</span>
                </AppButton>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedClass.mata_pelajaran.map((mapel, mIdx) => (
                  <span
                    key={mIdx}
                    className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold shadow-2xs ${getSubjectBadgeStyle(mapel, mIdx)}`}
                  >
                    {mapel}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-3.5 bg-white border border-amber-300 rounded-xl dark:bg-amber-950/30 dark:border-amber-800/60">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">Belum ada jadwal mata pelajaran untuk rombel ini.</span>
              </div>
              <AppButton variant="warning" size="sm" onClick={() => handleOpenAddScheduleModal(selectedClass)} className="shrink-0">
                <Plus className="size-4" />
                <span>Tambah Jadwal</span>
              </AppButton>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Daftar Siswa dalam Rombel</span>
              <span className="text-xs text-slate-500 font-normal">Total {classDetailStudents.length} Siswa</span>
            </h4>

            {loadingStudents ? (
              <AppSkeleton rows={4} />
            ) : classDetailStudents.length === 0 ? (
              <AppEmptyState
                icon={Users}
                title="Belum Ada Siswa"
                description="Belum ada data siswa terdaftar di rombel ini."
              />
            ) : (
              <div className="max-h-[350px] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                <TableRoot fullBleed={false}>
                  <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                    <TableRow>
                      <TableHead className="w-10 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                      <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">NIS / NISN</TableHead>
                      <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Nama Siswa</TableHead>
                      <TableHead className="text-center text-xs font-bold text-slate-700 dark:text-slate-300">L/P</TableHead>
                      <TableHead className="text-center text-xs font-bold text-slate-700 dark:text-slate-300">Status</TableHead>
                      <TableHead className="w-16 text-center text-xs font-bold text-slate-700 dark:text-slate-300"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classDetailStudents.map((siswaItem, sIdx) => (
                      <TableRow key={siswaItem.id || sIdx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                        <TableCell className="text-center text-xs font-semibold text-slate-500">{sIdx + 1}</TableCell>
                        <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-400">
                          {getStudentIdentifier(siswaItem)}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-slate-900 dark:text-white">
                          {siswaItem.full_name || siswaItem.nama || siswaItem.name || 'Nama Siswa'}
                        </TableCell>
                        <TableCell className="text-center text-xs font-semibold">
                          {getStudentGenderKind(siswaItem) === 'L' ? (
                            <AppBadge variant="info">Laki-laki</AppBadge>
                          ) : getStudentGenderKind(siswaItem) === 'P' ? (
                            <AppBadge variant="purple">Perempuan</AppBadge>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <AppBadge variant="success">{siswaItem.status || 'Aktif'}</AppBadge>
                        </TableCell>
                        <TableCell className="text-center">
                          <AppButton
                            variant="view"
                            size="sm"
                            title="Lihat Riwayat Absensi Siswa (Pop-up)"
                            aria-label="Riwayat Absensi Siswa"
                            onClick={() => handleOpenStudentHistory(siswaItem)}
                          >
                            <FileText className="size-3.5" />
                          </AppButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </TableRoot>
              </div>
            )}
          </div>
        </div>
      </AppModal>

      {/* ── 2. Pop-up Modal Riwayat Absensi Siswa ─────────────────────────────────── */}
      <AppModal
        isOpen={isStudentHistoryModalOpen}
        onClose={() => setIsStudentHistoryModalOpen(false)}
        title={`Riwayat Presensi - ${selectedStudent?.full_name || selectedStudent?.nama || ''}`}
        description={`Catatan presensi dan absensi siswa ${selectedStudent?.full_name || ''} di Rombel ${selectedClass?.nama_kelas || ''}.`}
        icon={FileText}
        maxWidth="max-w-xl"
        footer={
          <div className="flex justify-end gap-2">
            <AppButton variant="print" size="sm" onClick={() => handlePrintModalReport('studentHistory')}>
              <Printer className="size-4" />
              <span>Cetak</span>
            </AppButton>
            <AppButton variant="danger" size="sm" onClick={() => setIsStudentHistoryModalOpen(false)}>
              Tutup
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Student Info Card */}
          <div className="flex items-center justify-between p-3.5 bg-[#F2FBF7] border border-emerald-200/80 rounded-xl dark:bg-sky-950/40 dark:border-sky-800/60">
            <div>
              <p className="text-xs font-black text-slate-900 dark:text-white">{selectedStudent?.full_name || selectedStudent?.nama}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">NIS: {getStudentIdentifier(selectedStudent)}</p>
            </div>
            <AppBadge variant="info">{selectedClass?.nama_kelas || 'Rombel'}</AppBadge>
          </div>

          {loadingStudentHistory ? (
            <AppSkeleton rows={3} />
          ) : studentHistoryLogs.length === 0 ? (
            <AppEmptyState
              icon={FileText}
              title="Belum Ada Catatan Presensi"
              description="Belum ada log catatan presensi spesifik untuk siswa ini."
            />
          ) : (
            <div className="max-h-[320px] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
              <TableRoot fullBleed={false}>
                <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                  <TableRow>
                    <TableHead className="w-10 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Tanggal</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Mapel / Pertemuan</TableHead>
                    <TableHead className="text-center text-xs font-bold text-slate-700 dark:text-slate-300">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentHistoryLogs.map((log, lIdx) => (
                    <TableRow key={log.id || lIdx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                      <TableCell className="text-center text-xs font-semibold text-slate-500">{lIdx + 1}</TableCell>
                      <TableCell className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {log.tanggal || log.attendance_date || '-'}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {log.jadwal?.subject?.name || log.subject_name || `Pertemuan ke-${log.pertemuan_ke || 1}`}
                      </TableCell>
                      <TableCell className="text-center">
                        <AppBadge
                          variant={
                            log.status_hadir === 'hadir'
                              ? 'success'
                              : log.status_hadir === 'terlambat'
                                ? 'warning'
                                : log.status_hadir === 'izin' || log.status_hadir === 'sakit'
                                  ? 'info'
                                  : 'danger'
                          }
                        >
                          {log.status_hadir || 'hadir'}
                        </AppBadge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableRoot>
            </div>
          )}
        </div>
      </AppModal>

      {/* ── 3. Pop-up Modal Rekap Presensi Rombel ───────────────────────────────────── */}
      <AppModal
        isOpen={isRombelRecapModalOpen}
        onClose={() => setIsRombelRecapModalOpen(false)}
        title={`Rekap Presensi Rombel ${selectedClass?.nama_kelas || ''}`}
        description={`Ringkasan rekapitulasi kehadiran seluruh siswa di Rombel ${selectedClass?.nama_kelas || ''}.`}
        icon={FileText}
        maxWidth="max-w-3xl"
        footer={
          <div className="flex justify-end gap-2">
            <AppButton variant="print" size="sm" onClick={() => handlePrintModalReport('rombelRecap')}>
              <Printer className="size-4" />
              <span>Cetak</span>
            </AppButton>
            <AppButton variant="danger" size="sm" onClick={() => setIsRombelRecapModalOpen(false)}>
              Tutup
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Ringkasan Kartu Rekap */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-[#F2FBF7] border border-emerald-200/80 rounded-xl dark:bg-emerald-950/40 dark:border-emerald-800/60">
              <span className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400 block">Tingkat Kehadiran</span>
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-0.5 block">{rombelAttendanceRate}%</span>
            </div>
            <div className="p-3.5 bg-white border border-sky-200/80 rounded-xl dark:bg-sky-950/40 dark:border-sky-800/60">
              <span className="text-xs font-bold uppercase text-sky-600 dark:text-sky-400 block">Total Siswa</span>
              <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">{classDetailStudents.length || selectedClass?.jumlah_siswa || 0} Siswa</span>
            </div>
            <div className="p-3.5 bg-white border border-amber-200/80 rounded-xl dark:bg-amber-950/40 dark:border-amber-800/60">
              <span className="text-xs font-bold uppercase text-amber-600 dark:text-amber-400 block">Total Izin / Sakit</span>
              <span className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5 block">{pendingPermissions.length} Pengajuan</span>
            </div>
            <div className="p-3.5 bg-white border border-rose-200/80 rounded-xl dark:bg-rose-950/40 dark:border-rose-800/60">
              <span className="text-xs font-bold uppercase text-rose-600 dark:text-rose-400 block">Perlu Tindak Lanjut</span>
              <span className="text-lg font-black text-rose-600 dark:text-rose-400 mt-0.5 block">{followUps.length} Kasus</span>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Rekap Kehadiran Siswa Rombel</h4>

            {loadingRombelRecap ? (
              <AppSkeleton rows={4} />
            ) : classDetailStudents.length === 0 ? (
              <AppEmptyState
                icon={FileText}
                title="Belum Ada Data Presensi"
                description="Tidak ada data presensi rombel untuk ditampilkan."
              />
            ) : (
              <div className="max-h-[350px] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                <TableRoot fullBleed={false}>
                  <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                    <TableRow>
                      <TableHead className="w-10 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                      <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">NIS</TableHead>
                      <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Nama Siswa</TableHead>
                      <TableHead className="text-center text-xs font-bold text-emerald-700 dark:text-emerald-400">Hadir</TableHead>
                      <TableHead className="text-center text-xs font-bold text-sky-700 dark:text-sky-400">Izin</TableHead>
                      <TableHead className="text-center text-xs font-bold text-amber-700 dark:text-amber-400">Sakit</TableHead>
                      <TableHead className="text-center text-xs font-bold text-rose-700 dark:text-rose-400">Alpa</TableHead>
                      <TableHead className="text-center text-xs font-bold text-slate-700 dark:text-slate-300">% Hadir</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {classDetailStudents.map((siswaItem, sIdx) => {
                      const sStats = getStudentRecapStats(siswaItem, rombelRecapData)
                      return (
                        <TableRow key={siswaItem.id || sIdx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                          <TableCell className="text-center text-xs font-semibold text-slate-500">{sIdx + 1}</TableCell>
                          <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-400">
                            {getStudentIdentifier(siswaItem)}
                          </TableCell>
                          <TableCell className="text-xs font-bold text-slate-900 dark:text-white">
                            {siswaItem.full_name || siswaItem.nama || siswaItem.name || 'Nama Siswa'}
                          </TableCell>
                          <TableCell className="text-center text-xs font-bold text-emerald-600">{sStats.hadir}</TableCell>
                          <TableCell className="text-center text-xs font-semibold text-sky-600">{sStats.izin}</TableCell>
                          <TableCell className="text-center text-xs font-semibold text-amber-600">{sStats.sakit}</TableCell>
                          <TableCell className="text-center text-xs font-semibold text-rose-600">{sStats.alpa}</TableCell>
                          <TableCell className="text-center">
                            <AppBadge variant="success">{sStats.pct == null ? '-' : `${sStats.pct}%`}</AppBadge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </TableRoot>
              </div>
            )}
          </div>
        </div>
      </AppModal>

      {/* ── 4. Pop-up Modal Pengajuan Izin Menunggu Verifikasi ──────────────────────── */}
      <AppModal
        isOpen={isPermissionModalOpen}
        onClose={() => setIsPermissionModalOpen(false)}
        title="Pengajuan Izin Menunggu Verifikasi"
        description="Daftar pengajuan izin/sakit siswa yang diambil langsung dari data pengajuan berstatus menunggu verifikasi."
        icon={FileCheck2}
        maxWidth="max-w-4xl"
        footer={
          <div className="flex justify-end">
            <AppButton variant="danger" size="sm" onClick={() => setIsPermissionModalOpen(false)}>
              Tutup
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-[#F2FBF7] px-4 py-3 dark:border-emerald-900/40 dark:bg-emerald-950/30">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Total Pengajuan</p>
              <p className="mt-0.5 text-lg font-black text-emerald-800 dark:text-emerald-200">{pendingPermissions.length}</p>
            </div>
            <AppBadge variant="warning" dot>Menunggu Verifikasi</AppBadge>
          </div>

          {loadingPermissionModal ? (
            <AppSkeleton rows={5} />
          ) : permissionModalError ? (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-300 bg-white px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{permissionModalError}</span>
            </div>
          ) : pendingPermissions.length === 0 ? (
            <AppEmptyState
              icon={FileCheck2}
              title="Belum Ada Pengajuan Izin"
              description="Tidak ada surat izin atau sakit siswa yang menunggu verifikasi saat ini."
            />
          ) : (
            <div className="max-h-[430px] overflow-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
              <TableRoot fullBleed={false}>
                <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                  <TableRow>
                    <TableHead className="w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                    <TableHead className="min-w-[190px] text-xs font-bold text-slate-700 dark:text-slate-300">Siswa</TableHead>
                    <TableHead className="min-w-[110px] text-xs font-bold text-slate-700 dark:text-slate-300">Jenis</TableHead>
                    <TableHead className="min-w-[150px] text-xs font-bold text-slate-700 dark:text-slate-300">Periode</TableHead>
                    <TableHead className="min-w-[150px] text-xs font-bold text-slate-700 dark:text-slate-300">Alasan / Catatan</TableHead>
                    <TableHead className="min-w-[150px] text-xs font-bold text-slate-700 dark:text-slate-300">Diajukan</TableHead>
                    <TableHead className="min-w-[145px] text-center text-xs font-bold text-slate-700 dark:text-slate-300">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingPermissions.map((item, index) => (
                    <TableRow key={item.id || index} className="transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30">
                      <TableCell className="text-center text-xs font-semibold text-slate-500">{index + 1}</TableCell>
                      <TableCell>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{getStudentName(item)}</p>
                        <p className="mt-0.5 font-mono text-xs text-slate-400">NIS/NISN: {getStudentIdentifier(item)}</p>
                      </TableCell>
                      <TableCell className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {formatWorkflowLabel(item.type || item.permission_type || item.jenis)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                        <p>{formatDate(item.start_date)}</p>
                        {item.end_date && item.end_date !== item.start_date && <p className="text-xs text-slate-400">s.d. {formatDate(item.end_date)}</p>}
                      </TableCell>
                      <TableCell className="max-w-[220px] text-xs text-slate-600 dark:text-slate-300">
                        <p className="line-clamp-2">{item.reason || item.notes || '-'}</p>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                        {formatDate(item.submitted_at || item.created_at, true)}
                      </TableCell>
                      <TableCell className="text-center">
                        <AppBadge variant="warning" dot>{formatWorkflowLabel(item.status)}</AppBadge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableRoot>
            </div>
          )}
        </div>
      </AppModal>

      {/* ── 5. Pop-up Modal Tindak Lanjut Absensi Siswa ─────────────────────────────── */}
      <AppModal
        isOpen={isFollowUpModalOpen}
        onClose={() => setIsFollowUpModalOpen(false)}
        title="Tindak Lanjut Absensi Siswa"
        description="Daftar kasus tindak lanjut absensi siswa yang masih aktif, diambil langsung dari data sistem."
        icon={HeartPulse}
        maxWidth="max-w-4xl"
        footer={
          <div className="flex justify-end">
            <AppButton variant="danger" size="sm" onClick={() => setIsFollowUpModalOpen(false)}>
              Tutup
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-rose-300 bg-white px-4 py-3 dark:border-rose-900/40 dark:bg-rose-950/30">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-rose-700 dark:text-rose-300">Total Kasus Aktif</p>
              <p className="mt-0.5 text-lg font-black text-rose-800 dark:text-rose-200">{followUps.length}</p>
            </div>
            <AppBadge variant="danger" dot>Perlu Tindak Lanjut</AppBadge>
          </div>

          {loadingFollowUpModal ? (
            <AppSkeleton rows={5} />
          ) : followUpModalError ? (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-300 bg-white px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{followUpModalError}</span>
            </div>
          ) : followUps.length === 0 ? (
            <AppEmptyState
              icon={HeartPulse}
              title="Belum Ada Kasus Tindak Lanjut"
              description="Tidak ada catatan tindak lanjut presensi siswa yang aktif."
            />
          ) : (
            <div className="max-h-[430px] overflow-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
              <TableRoot fullBleed={false}>
                <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                  <TableRow>
                    <TableHead className="w-12 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                    <TableHead className="min-w-[190px] text-xs font-bold text-slate-700 dark:text-slate-300">Siswa</TableHead>
                    <TableHead className="min-w-[160px] text-xs font-bold text-slate-700 dark:text-slate-300">Kasus</TableHead>
                    <TableHead className="min-w-[145px] text-xs font-bold text-slate-700 dark:text-slate-300">Tanggal</TableHead>
                    <TableHead className="min-w-[120px] text-xs font-bold text-slate-700 dark:text-slate-300">Prioritas</TableHead>
                    <TableHead className="min-w-[220px] text-xs font-bold text-slate-700 dark:text-slate-300">Tindakan</TableHead>
                    <TableHead className="min-w-[145px] text-center text-xs font-bold text-slate-700 dark:text-slate-300">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {followUps.map((item, index) => (
                    <TableRow key={item.id || index} className="transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30">
                      <TableCell className="text-center text-xs font-semibold text-slate-500">{index + 1}</TableCell>
                      <TableCell>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{getStudentName(item)}</p>
                        <p className="mt-0.5 font-mono text-xs text-slate-400">NIS/NISN: {getStudentIdentifier(item)}</p>
                      </TableCell>
                      <TableCell className="text-xs text-slate-700 dark:text-slate-300">
                        <p className="font-semibold">{formatWorkflowLabel(item.case_type || item.type)}</p>
                        {item.occurrence_count && <p className="mt-0.5 text-xs text-slate-400">{item.occurrence_count} kejadian</p>}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                        <p>{formatDate(item.case_date || item.tanggal)}</p>
                        {(item.follow_up_date || item.due_date) && (
                          <p className="mt-0.5 text-xs text-slate-400">
                            Jadwal: {formatDate(item.follow_up_date || item.due_date)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <AppBadge variant={getPriorityVariant(item.priority)} dot>{formatWorkflowLabel(item.priority)}</AppBadge>
                      </TableCell>
                      <TableCell className="max-w-[260px] text-xs text-slate-600 dark:text-slate-300">
                        <p className="font-semibold">{item.action || item.action_taken || item.action_type || '-'}</p>
                        {item.notes && <p className="mt-0.5 line-clamp-2 text-xs text-slate-400">{item.notes}</p>}
                      </TableCell>
                      <TableCell className="text-center">
                        <AppBadge variant={getFollowUpStatusVariant(item.status)} dot>{formatWorkflowLabel(item.status)}</AppBadge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableRoot>
            </div>
          )}
        </div>
      </AppModal>

      {/* ── 6. Pop-up Modal Tambah Jadwal Pelajaran Rombel ──────────────────────────── */}
      <AppModal
        isOpen={isAddScheduleModalOpen}
        onClose={() => setIsAddScheduleModalOpen(false)}
        title={`Tambah Jadwal Pelajaran - ${selectedClass?.nama_kelas || ''}`}
        description={`Tambahkan mata pelajaran dan jadwal untuk rombel ${selectedClass?.nama_kelas || ''} (${selectedClass?.unit_name || ''}).`}
        icon={Plus}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveSchedule} className="space-y-4">
          {scheduleSuccessMessage && (
            <div role="status" className="flex items-center gap-2 rounded-xl bg-[#F2FBF7] border border-emerald-300 px-4 py-3 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              <span>{scheduleSuccessMessage}</span>
            </div>
          )}

          {scheduleError && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-300 bg-white px-4 py-3 text-xs font-bold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="size-4 shrink-0" />
              <span>{scheduleError}</span>
            </div>
          )}

          <HeroUiModalSelect
            label="Mata Pelajaran"
            required
            value={scheduleForm.subjectId}
            onChange={(val) => setScheduleForm({ ...scheduleForm, subjectId: val })}
            disabled={loadingScheduleOptions}
            searchable
            placeholder={loadingScheduleOptions ? 'Memuat mata pelajaran...' : '-- Pilih Mata Pelajaran --'}
            options={(scheduleOptions.mata_pelajaran || [])
              .filter((subject) => !selectedClass?.unit_pendidikan_id || String(subject.unit_pendidikan_id) === String(selectedClass.unit_pendidikan_id))
              .map((subject) => ({ value: subject.id, label: subject.nama_mapel || subject.name }))}
          />

          {/* Row 2: Guru Pengampu */}
          <div className="space-y-1.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Guru Pengampu <span className="text-rose-500">*</span>
              </label>
              <AppButton variant="secondary" size="sm" type="button" onClick={handleOpenTeachersListModal}>
                <Users className="size-3.5" />
                <span>Daftar Guru Pengampu</span>
              </AppButton>
            </div>
            <HeroUiModalSelect
              value={scheduleForm.employeeId}
              onChange={(val) => setScheduleForm({ ...scheduleForm, employeeId: val })}
              disabled={loadingScheduleOptions}
              searchable
              placeholder={loadingScheduleOptions ? 'Memuat guru...' : '-- Pilih Guru Pengampu --'}
              options={teachersList.map((t) => ({
                value: t.id,
                label: `${t.name} (${t.subject})`,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <HeroUiModalSelect
              label="Tahun Ajaran"
              required
              value={scheduleForm.academicYearId}
              onChange={(val) => setScheduleForm({ ...scheduleForm, academicYearId: val, semesterId: '' })}
              disabled={loadingScheduleOptions}
              placeholder="-- Pilih Tahun Ajaran --"
              options={(scheduleOptions.tahun_ajaran || scheduleOptions.academic_years || []).map((year) => ({
                value: year.id,
                label: year.name,
              }))}
            />
            <HeroUiModalSelect
              label="Semester"
              required
              value={scheduleForm.semesterId}
              onChange={(val) => setScheduleForm({ ...scheduleForm, semesterId: val })}
              disabled={loadingScheduleOptions}
              placeholder="-- Pilih Semester --"
              options={(scheduleOptions.semester || [])
                .filter((semester) => !scheduleForm.academicYearId || semester.academic_year_id === scheduleForm.academicYearId)
                .map((semester) => ({ value: semester.id, label: semester.name }))}
            />
          </div>

          {/* Row 3: Hari & Jam Pelaksanaan (2 Columns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <HeroUiModalSelect
              label="Hari Pelaksanaan"
              required
              value={scheduleForm.dayOfWeek}
              onChange={(val) => setScheduleForm({ ...scheduleForm, dayOfWeek: val })}
              disabled={loadingScheduleOptions}
              placeholder="-- Pilih Hari --"
              options={(scheduleOptions.hari || []).map((day) => ({ value: day.id, label: day.name }))}
            />

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">Waktu Pelaksanaan</label>
              <div className="flex items-center gap-2">
                <TimePicker
                  value={scheduleForm.startTime}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, startTime: e.target.value })}
                  required
                  placeholder="07:30"
                  className="w-full"
                />
                <span className="text-xs text-slate-400 font-bold shrink-0">s.d</span>
                <TimePicker
                  value={scheduleForm.endTime}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })}
                  required
                  placeholder="08:45"
                  className="w-full"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-emerald-200/80 dark:border-emerald-800/60 pt-4 flex justify-end gap-2.5">
            <AppButton type="button" variant="danger" size="sm" onClick={() => setIsAddScheduleModalOpen(false)}>
              Batal
            </AppButton>
            <AppButton type="submit" variant="primary" size="sm" disabled={savingSchedule}>
              <Plus className="size-4" />
              <span>{savingSchedule ? 'Menyimpan...' : 'Simpan Jadwal'}</span>
            </AppButton>
          </div>
        </form>
      </AppModal>

      {/* ── 7. Pop-up Modal Daftar Guru Pengampu ──────────────────────────────────── */}
      <AppModal
        isOpen={isTeachersModalOpen}
        onClose={() => setIsTeachersModalOpen(false)}
        title="Daftar Guru Pengampu & Tenaga Pengajar"
        description="Daftar seluruh guru pengampu mata pelajaran yang terdaftar dalam sistem."
        icon={Users}
        maxWidth="max-w-2xl"
        footer={
          <div className="flex justify-end">
            <AppButton variant="danger" size="sm" onClick={() => setIsTeachersModalOpen(false)}>
              Tutup
            </AppButton>
          </div>
        }
      >
        <div className="space-y-4">
          {loadingScheduleOptions ? (
            <AppSkeleton rows={5} />
          ) : teachersList.length === 0 ? (
            <AppEmptyState
              icon={Users}
              title="Belum Ada Guru Pengampu"
              description="Belum ada data guru pengampu yang terdaftar."
            />
          ) : (
            <div className="max-h-[380px] overflow-y-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
              <TableRoot fullBleed={false}>
                <TableHeader className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                  <TableRow>
                    <TableHead className="w-10 text-center text-xs font-bold text-slate-700 dark:text-slate-300">No</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Nama Guru Pengampu</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">NIY / NIP</TableHead>
                    <TableHead className="text-xs font-bold text-slate-700 dark:text-slate-300">Mata Pelajaran / Bidang</TableHead>
                    <TableHead className="text-center text-xs font-bold text-slate-700 dark:text-slate-300">Status</TableHead>
                    <TableHead className="w-24 text-center text-xs font-bold text-slate-700 dark:text-slate-300"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teachersList.map((teacher, tIdx) => (
                    <TableRow key={teacher.id || tIdx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                      <TableCell className="text-center text-xs font-semibold text-slate-500">{tIdx + 1}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <PersonAvatar
                            name={teacher.name}
                            gender={teacher.gender}
                            src={teacher.photo}
                            category="teacher"
                            size="sm"
                          />
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{teacher.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-400">{teacher.niy}</TableCell>
                      <TableCell className="text-xs font-medium text-slate-700 dark:text-slate-300">{teacher.subject}</TableCell>
                      <TableCell className="text-center">
                        <AppBadge variant="success">{teacher.status || 'Aktif'}</AppBadge>
                      </TableCell>
                      <TableCell className="text-center">
                        {isAddScheduleModalOpen ? (
                          <AppButton variant="primary" size="sm" onClick={() => handleSelectTeacher(teacher)}>
                            Pilih
                          </AppButton>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Tersedia</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableRoot>
            </div>
          )}
        </div>
      </AppModal>
    </motion.div>
    </PageContainer>
  )
}
