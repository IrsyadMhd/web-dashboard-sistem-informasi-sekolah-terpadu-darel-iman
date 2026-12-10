import AppPagination from '../../components/app/AppPagination'
import CustomSelect from '../../components/ui/CustomSelect'
import { HeroUiHeader } from '../../components/ui/HeroUiHeader'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuthStore } from '../../stores/authStore'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
 AlertCircle,
 AlertTriangle,
 ArrowRight,
 Award,
 BookOpen,
 Calendar,
 CalendarCheck,
 Clock,
 ExternalLink,
 Eye,
 FileCheck2,
 FileEdit,
 FileSpreadsheet,
 FileText,
 Filter,
 GraduationCap,
 HeartPulse,
 Info,
 Printer,
 RefreshCcw,
 Search,
 ShieldAlert,
 Sparkles,
 UserCheck,
 UserMinus,
 UserPlus,
 UserRound,
 Users,
 UsersRound,
} from 'lucide-react'
import {
 ArrowRightLeft as ArrowBothDirectionHorizontal2,
 CheckCircle2 as CheckCircle1,
 ChevronDown,
 Download as Download1,
 Info as InfoCircle,
 Plus,
 Upload as Upload1,
 X as Xmark2x,
} from 'lucide-react'
import { lmsPresensiService } from '../../services/lmsPresensiService'
import { studentService } from '../../services/studentService'
import { subjectService } from '../../services/subjectService'
import { employeeService } from '../../services/employeeService'
import { kelasService } from '../../services/kelasService'
import AppBreadcrumb from '../../components/app/AppBreadcrumb'
import AppSkeleton from '../../components/app/AppSkeleton'
import AppEmptyState from '../../components/app/AppEmptyState'
import { useToast, KpiStatCard, IconButton } from '../../components/app'
import { SmartScrollFab } from '../../components/common'
import AppSearch from '../../components/app/AppSearch'
import HeroUiFilterSelect from '../../components/ui/HeroUiFilterSelect'
import ActionDropdown from '../../components/app/ActionDropdown'
import { PrintOptionModal } from '../../components/master-data'
import { downloadPdfTable, printCleanTable } from '../../utils/printHelper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { DatePicker } from '@/components/ui/date-picker'
import { Pagination } from '@/components/ui/pagination'
import { TableBody, TableCell, TableHead, TableHeader, TableRoot, TableRow } from '@/components/ui/table'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
 Card,
 CardAction,
 CardContent,
 CardDescription,
 CardHeader,
 CardTitle,
} from '@/components/ui/card'
import {
 Dialog,
 DialogBody,
 DialogClose,
 DialogDescription,
 DialogFooter,
 DialogHeader,
 DialogTitle,
} from '@/components/ui/dialog'
import { Backdrop } from '@/components/ui/dialog'
import { IconInput, IconTextarea } from '@/components/ui/IconField'
import AppModal from '@/components/app/AppModal'
import PageContainer from '../../components/app/PageContainer'



export default function StudentAttendanceManagementPage({ initialTab = 'rekap' }) {
 const authUser = useAuthStore((s) => s.user)
 const canAccessCorrections = useMemo(() => {
 const perms = Array.isArray(authUser?.permissions) ? authUser.permissions : []
 const roles = Array.isArray(authUser?.roles)
 ? authUser.roles.map((r) => String(typeof r === 'string' ? r : r?.name || '').toLowerCase())
 : []
 if (roles.some((r) => ['super_admin', 'super admin', 'admin', 'kepala_sekolah', 'kepala sekolah', 'wakur', 'waka kurikulum', 'guru', 'wali kelas', 'wali_kelas'].includes(r))) {
 return true
 }
 return perms.some((p) => ['lesson_attendance.correct', 'lesson_attendance.unlock', 'homeroom_attendance.view'].includes(p))
 }, [authUser])
 const permReviewInFlightRef = useRef(false)
 const corrReviewInFlightRef = useRef(false)
 const [searchParams, setSearchParams] = useSearchParams()
 const activeTab = searchParams.get('tab') || initialTab
 const toast = useToast()
 const toastSuccess = (title, message) => toast.success(title, message)
 const toastError = (title, message) => toast.error(title, message)
 const toastWarning = (title, message) => toast.warning(title, message)
 const toastInfo = (title, message) => toast.info(title, message)

 const handleTabChange = (tabKey) => {
 setSearchParams({ tab: tabKey })
 if (tabKey === 'verifikasi') setPermStatusFilter('pending')
 if (tabKey === 'koreksi') setCorrStatusFilter('submitted')
 if (tabKey === 'tindak-lanjut') setFollowUpStatusFilter('all')
 }

 // ── States ──────────────────────────────────────────────────────────────────
 const [loading, setLoading] = useState(true)
 const [search, setSearch] = useState('')
 const [perPage, setPerPage] = useState(10)
 const [currentPage, setCurrentPage] = useState(1)

 // Data Collections from Real Database APIs
 const [recapData, setRecapData] = useState([])
 const [lessonSessions, setLessonSessions] = useState([])
 const [permissions, setPermissions] = useState([])
 const [corrections, setCorrections] = useState([])
 const [followUps, setFollowUps] = useState([])

 // Options loaded live from Database
 const [studentOptions, setStudentOptions] = useState([])
 const [subjectOptions, setSubjectOptions] = useState([])
 const [teacherOptions, setTeacherOptions] = useState([])
 const [classOptions, setClassOptions] = useState([])

 // Specific Filters
 const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7))
 const [selectedSubjectId, setSelectedSubjectId] = useState('')
 const [selectedTeacherId, setSelectedTeacherId] = useState('')
 const [selectedClassId, setSelectedClassId] = useState('')
 const [selectedSessionDate, setSelectedSessionDate] = useState('')
 const [permStatusFilter, setPermStatusFilter] = useState('pending')
 const [corrStatusFilter, setCorrStatusFilter] = useState('submitted')
 const [followUpStatusFilter, setFollowUpStatusFilter] = useState('all')

 // Modals & Action States
 const [busy, setBusy] = useState(false)
 const [selectedItem, setSelectedItem] = useState(null)
 const [reviewAction, setReviewAction] = useState('approved')
 const [reviewNote, setReviewNote] = useState('')

 // Modals Open States
 const [permReviewModalOpen, setPermReviewModalOpen] = useState(false)
 const [corrReviewModalOpen, setCorrReviewModalOpen] = useState(false)
 const [followUpCreateModalOpen, setFollowUpCreateModalOpen] = useState(false)
 const [sessionDetailModalOpen, setSessionDetailModalOpen] = useState(false)
 const [printOptionModalOpen, setPrintOptionModalOpen] = useState(false)

 // Form Data for FollowUp Create
 const [followUpForm, setFollowUpForm] = useState({
 student_id: '',
 action_type: 'panggilan_orang_tua',
 follow_up_date: new Date().toISOString().slice(0, 10),
 notes: '',
 })

 // ── Load Real Options from Database ──────────────────────────────────────────
 useEffect(() => {
 studentService.getDaftar({ per_page: 300 })
 .then((res) => {
 const list = res?.data?.data || res?.data || res || []
 if (Array.isArray(list)) setStudentOptions(list)
 })
 .catch(() => {})

 subjectService.getDaftar({ per_page: 300 })
 .then((res) => {
 const list = res?.data?.data || res?.data || res || []
 if (Array.isArray(list)) setSubjectOptions(list)
 })
 .catch(() => {})

 employeeService.getDaftar({ per_page: 300 })
 .then((res) => {
 const list = res?.data?.data || res?.data || res || []
 if (Array.isArray(list)) setTeacherOptions(list)
 })
 .catch(() => {})

 kelasService.getDaftar({ per_page: 300 })
 .then((res) => {
 const list = res?.data?.data || res?.data || res || []
 if (Array.isArray(list)) setClassOptions(list)
 })
 .catch(() => {})
 }, [])

 // ── Data Loaders per Tab (Database Driven) ──────────────────────────────────
 const loadData = useCallback(async () => {
 setLoading(true)
 try {
 const [recapRes, sessionRes, permRes, corrRes, followUpRes] = await Promise.allSettled([
 lmsPresensiService.getReport({ month: selectedMonth, per_page: 200 }),
 lmsPresensiService.getSessions({
 subject_id: selectedSubjectId || undefined,
 employee_id: selectedTeacherId || undefined,
 class_id: selectedClassId || undefined,
 date_from: selectedSessionDate || undefined,
 date_to: selectedSessionDate || undefined,
 per_page: 200,
 }),
 lmsPresensiService.getHomeroomPermissions({
 status: activeTab === 'verifikasi' && permStatusFilter !== 'all' ? permStatusFilter : undefined,
 }),
 canAccessCorrections
 ? lmsPresensiService.getCorrections({
 status: activeTab === 'koreksi' && corrStatusFilter !== 'all' ? corrStatusFilter : undefined,
 })
 : Promise.resolve({ skipped: true }),
 lmsPresensiService.getFollowUps({
 status: activeTab === 'tindak-lanjut' && followUpStatusFilter !== 'all' ? followUpStatusFilter : undefined,
 }),
 ])

 if (recapRes.status === 'fulfilled') {
 const raw = recapRes.value?.data?.data || recapRes.value?.data?.students || recapRes.value?.data || []
 setRecapData(Array.isArray(raw) ? raw : [])
 }
 if (sessionRes.status === 'fulfilled') {
 const payload = sessionRes.value?.data?.data || sessionRes.value?.data || sessionRes.value || []
 const sessionsList = Array.isArray(payload.data) ? payload.data : Array.isArray(payload) ? payload : []
 setLessonSessions(sessionsList)
 }
 if (permRes.status === 'fulfilled') {
 const raw = permRes.value?.data?.data || permRes.value?.data || []
 setPermissions(Array.isArray(raw) ? raw : [])
 } else if (activeTab === 'verifikasi' && permRes.reason?.response?.status === 403) {
 setPermissions([])
 toastError('Akses Ditolak (403)', permRes.reason?.response?.data?.message || 'Anda tidak memiliki hak akses untuk melihat daftar verifikasi izin.')
 }
 if (corrRes.status === 'fulfilled') {
 if (corrRes.value?.skipped) {
 setCorrections([])
 } else {
 const raw = corrRes.value?.data?.data || corrRes.value?.data || []
 setCorrections(Array.isArray(raw) ? raw : [])
 }
 }
 if (followUpRes.status === 'fulfilled') {
 const raw = followUpRes.value?.data?.data || followUpRes.value?.data || []
 setFollowUps(Array.isArray(raw) ? raw : [])
 }
 } catch (err) {
 console.error(`Failed to load authentic DB data:`, err)
 } finally {
 setLoading(false)
 }
 }, [activeTab, canAccessCorrections, selectedMonth, selectedSubjectId, selectedTeacherId, selectedClassId, selectedSessionDate, permStatusFilter, corrStatusFilter, followUpStatusFilter])

 useEffect(() => {
 loadData()
 }, [loadData])

 useEffect(() => {
 setCurrentPage(1)
 setSearch('')
 }, [activeTab, permStatusFilter, corrStatusFilter, followUpStatusFilter, selectedMonth, selectedSubjectId, selectedTeacherId, selectedClassId, selectedSessionDate])

 // ── Metrics Calculation ──────────────────────────────────────────────────────
 const metrics = useMemo(() => {
 return {
 recapTotal: recapData.length,
 sessionTotal: lessonSessions.length,
 permPending: permissions.filter((p) => p.status === 'submitted' || p.status === 'reviewing' || p.status === 'pending').length,
 corrPending: corrections.filter((c) => c.status === 'submitted' || c.status === 'reviewing' || c.status === 'pending').length,
 followUpOpen: followUps.filter((f) => f.status === 'open' || f.status === 'in_progress' || f.status === 'submitted').length,
 }
 }, [recapData, lessonSessions, permissions, corrections, followUps])

 // ── Filtered & Paginated Lists ───────────────────────────────────────────────
 const filteredList = useMemo(() => {
 const term = search.toLowerCase()
 if (activeTab === 'rekap') {
 return recapData.filter((item) => {
 const name = (item.student_name || item.nama || item.name || '').toLowerCase()
 const nisn = (item.nisn || '').toLowerCase()
 return !term || name.includes(term) || nisn.includes(term)
 })
 }
 if (activeTab === 'sesi-pelajaran') {
 return lessonSessions.filter((item) => {
 const subjectName = (item.schedule?.subject?.name || item.subject_name || '').toLowerCase()
 const teacherName = (item.schedule?.employee?.nama_lengkap || item.teacher_name || '').toLowerCase()
 const className = (item.schedule?.kelas?.nama_kelas || item.class_name || '').toLowerCase()
 return !term || subjectName.includes(term) || teacherName.includes(term) || className.includes(term)
 })
 }
 if (activeTab === 'verifikasi') {
 return permissions.filter((item) => {
 const studentName = (item.student?.full_name || item.student_name || item.siswa_nama || '').toLowerCase()
 const type = (item.permission_type || item.jenis || '').toLowerCase()
 return !term || studentName.includes(term) || type.includes(term)
 })
 }
 if (activeTab === 'koreksi') {
 return corrections.filter((item) => {
 const studentName = (item.student?.full_name || item.student_name || item.siswa_nama || '').toLowerCase()
 const subject = (item.subject || item.nama_matpel || '').toLowerCase()
 return !term || studentName.includes(term) || subject.includes(term)
 })
 }
 if (activeTab === 'tindak-lanjut') {
 return followUps.filter((item) => {
 const studentName = (item.student?.full_name || item.student_name || item.siswa_nama || '').toLowerCase()
 const action = (item.action_taken || item.action_type || '').toLowerCase()
 return !term || studentName.includes(term) || action.includes(term)
 })
 }
 return []
 }, [activeTab, search, recapData, lessonSessions, permissions, corrections, followUps])

 const totalPages = Math.ceil(filteredList.length / perPage) || 1
 const paginatedList = useMemo(() => {
 const start = (currentPage - 1) * perPage
 return filteredList.slice(start, start + perPage)
 }, [filteredList, currentPage, perPage])

 // ── Actions & Modals ────────────────────────────────────────────────────────
 const handleOpenPermReview = (item, action) => {
 setSelectedItem(item)
 setReviewAction(action)
 setReviewNote('')
 setPermReviewModalOpen(true)
 }

 const handleConfirmPermReview = async () => {
 if (!selectedItem || permReviewInFlightRef.current || busy) return
 permReviewInFlightRef.current = true
 setBusy(true)
 try {
 await lmsPresensiService.reviewPermission(selectedItem.id, {
 status: reviewAction,
 review_notes: reviewNote,
 review_note: reviewNote,
 })
 toastSuccess(
 reviewAction === 'approved' ? 'Izin Disetujui' : 'Izin Ditolak',
 `Pengajuan izin siswa berhasil di-${reviewAction === 'approved' ? 'setujui' : 'tolak'}.`
 )
 setPermReviewModalOpen(false)
 loadData()
 } catch (err) {
 toastError(
 'Gagal memproses verifikasi',
 err.response?.data?.message || 'Terjadi kesalahan saat memproses izin.'
 )
 } finally {
 permReviewInFlightRef.current = false
 setBusy(false)
 }
 }

 const handleOpenCorrReview = (item, action) => {
 setSelectedItem(item)
 setReviewAction(action)
 setReviewNote('')
 setCorrReviewModalOpen(true)
 }

 const handleConfirmCorrReview = async () => {
 if (!selectedItem || corrReviewInFlightRef.current || busy) return
 corrReviewInFlightRef.current = true
 setBusy(true)
 try {
 await lmsPresensiService.reviewCorrection(selectedItem.id, {
 status: reviewAction,
 review_note: reviewNote,
 })
 toastSuccess(
 reviewAction === 'approved' ? 'Koreksi Disetujui' : 'Koreksi Ditolak',
 `Pengajuan koreksi presensi berhasil di-${reviewAction === 'approved' ? 'setujui' : 'tolak'}.`
 )
 setCorrReviewModalOpen(false)
 loadData()
 } catch (err) {
 toastError(
 'Gagal memproses koreksi',
 err.response?.data?.message || 'Terjadi kesalahan saat memproses koreksi presensi.'
 )
 } finally {
 corrReviewInFlightRef.current = false
 setBusy(false)
 }
 }

 const handleCreateFollowUp = async (e) => {
 e.preventDefault()
 setBusy(true)
 try {
 await lmsPresensiService.createFollowUp(followUpForm)
 toastSuccess('Tindak Lanjut Berhasil Ditambahkan', 'Catatan penanganan siswa telah disimpan.')
 setFollowUpCreateModalOpen(false)
 setFollowUpForm({
 student_id: '',
 action_type: 'panggilan_orang_tua',
 follow_up_date: new Date().toISOString().slice(0, 10),
 notes: '',
 })
 loadData()
 } catch (err) {
 toastError(
 'Gagal menyimpan tindak lanjut',
 err.response?.data?.message || 'Terjadi kesalahan saat menambahkan catatan tindak lanjut.'
 )
 } finally {
 setBusy(false)
 }
 }

 const handleExport = () => {
 setPrintOptionModalOpen(true)
 }

 // ── Handlers for Print Clean & Download PDF ────────────────────────────────
 const handlePrintClean = () => {
 let headers = []
 let rows = []
 let title = 'Laporan Presensi Siswa'

 if (activeTab === 'rekap') {
 title = 'Laporan Rekapitulasi Presensi Siswa'
 headers = ['#', 'Nama Siswa', 'NISN', 'Kelas', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Terlambat', 'Kehadiran (%)']
 rows = filteredList.map((item, idx) => {
 const hadir = item.hadir || item.present || 0
 const sakit = item.sakit || item.sick || 0
 const izin = item.izin || item.permission || 0
 const alpa = item.alpa || item.absent || 0
 const terlambat = item.terlambat || item.late || 0
 const totalDays = hadir + sakit + izin + alpa + terlambat || 1
 const pct = Math.round(((hadir + terlambat) / totalDays) * 100)
 return [
 idx + 1,
 item.student_name || item.nama || item.name || 'Siswa',
 item.nisn || '-',
 item.kelas || item.class_name || '-',
 hadir, sakit, izin, alpa, terlambat,
 `${pct}%`
 ]
 })
 } else if (activeTab === 'sesi-pelajaran') {
 title = 'Laporan Presensi Sesi Pelajaran'
 headers = ['#', 'Mata Pelajaran', 'Guru Pengajar', 'Kelas', 'Tanggal', 'Pertemuan', 'Kehadiran', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.schedule?.subject?.name || item.subject_name || '-',
 item.schedule?.employee?.nama_lengkap || item.teacher_name || '-',
 item.schedule?.kelas?.nama_kelas || item.class_name || '-',
 item.attendance_date || item.tanggal || '-',
 `Pertemuan ${item.meeting_number || 1}`,
 `${(item.attendances || []).filter(a => a.status === 'HADIR' || a.status_hadir === 'hadir').length} / ${(item.attendances || []).length} Siswa`,
 item.status || 'Final'
 ])
 } else if (activeTab === 'verifikasi') {
 title = 'Laporan Verifikasi Izin / Sakit Siswa'
 headers = ['#', 'Nama Siswa', 'Kelas', 'Jenis Izin', 'Tanggal Mulai', 'Tanggal Selesai', 'Alasan', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.student?.kelas?.nama_kelas || item.class_name || '-',
 (item.permission_type || item.jenis || 'Izin').toUpperCase(),
 item.start_date || '-',
 item.end_date || '-',
 item.reason || item.alasan || '-',
 item.status || 'Submitted'
 ])
 } else if (activeTab === 'koreksi') {
 title = 'Laporan Permohonan Koreksi Presensi'
 headers = ['#', 'Nama Siswa', 'Pelajaran', 'Tanggal', 'Status Awal', 'Usulan Koreksi', 'Alasan', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.subject || item.nama_matpel || '-',
 item.attendance_date || item.tanggal || '-',
 item.original_status || 'ALPHA',
 item.requested_status || 'HADIR',
 item.reason || item.alasan || '-',
 item.status || 'Submitted'
 ])
 } else if (activeTab === 'tindak-lanjut') {
 title = 'Laporan Tindak Lanjut Siswa'
 headers = ['#', 'Nama Siswa', 'Kelas', 'Bentuk Tindakan', 'Tanggal Penanganan', 'Catatan / Rekomendasi', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.student?.kelas?.nama_kelas || item.class_name || '-',
 (item.action_taken || item.action_type || '-').replace(/_/g, ' ').toUpperCase(),
 item.follow_up_date || item.tanggal || '-',
 item.notes || item.catatan || '-',
 item.status || 'Open'
 ])
 }

 printCleanTable({
 title,
 subtitle: `Daftar ${rows.length} Data Kehadiran`,
 headers,
 rows,
 })
 }

 const handleDownloadPdfTable = () => {
 let headers = []
 let rows = []
 let title = 'Laporan Presensi Siswa'

 if (activeTab === 'rekap') {
 title = 'Laporan Rekapitulasi Presensi Siswa'
 headers = ['#', 'Nama Siswa', 'NISN', 'Kelas', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Terlambat', 'Kehadiran (%)']
 rows = filteredList.map((item, idx) => {
 const hadir = item.hadir || item.present || 0
 const sakit = item.sakit || item.sick || 0
 const izin = item.izin || item.permission || 0
 const alpa = item.alpa || item.absent || 0
 const terlambat = item.terlambat || item.late || 0
 const totalDays = hadir + sakit + izin + alpa + terlambat || 1
 const pct = Math.round(((hadir + terlambat) / totalDays) * 100)
 return [
 idx + 1,
 item.student_name || item.nama || item.name || 'Siswa',
 item.nisn || '-',
 item.kelas || item.class_name || '-',
 hadir, sakit, izin, alpa, terlambat,
 `${pct}%`
 ]
 })
 } else if (activeTab === 'sesi-pelajaran') {
 title = 'Laporan Presensi Sesi Pelajaran'
 headers = ['#', 'Mata Pelajaran', 'Guru Pengajar', 'Kelas', 'Tanggal', 'Pertemuan', 'Kehadiran', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.schedule?.subject?.name || item.subject_name || '-',
 item.schedule?.employee?.nama_lengkap || item.teacher_name || '-',
 item.schedule?.kelas?.nama_kelas || item.class_name || '-',
 item.attendance_date || item.tanggal || '-',
 `Pertemuan ${item.meeting_number || 1}`,
 `${(item.attendances || []).filter(a => a.status === 'HADIR' || a.status_hadir === 'hadir').length} / ${(item.attendances || []).length} Siswa`,
 item.status || 'Final'
 ])
 } else if (activeTab === 'verifikasi') {
 title = 'Laporan Verifikasi Izin / Sakit Siswa'
 headers = ['#', 'Nama Siswa', 'Kelas', 'Jenis Izin', 'Tanggal Mulai', 'Tanggal Selesai', 'Alasan', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.student?.kelas?.nama_kelas || item.class_name || '-',
 (item.permission_type || item.jenis || 'Izin').toUpperCase(),
 item.start_date || '-',
 item.end_date || '-',
 item.reason || item.alasan || '-',
 item.status || 'Submitted'
 ])
 } else if (activeTab === 'koreksi') {
 title = 'Laporan Permohonan Koreksi Presensi'
 headers = ['#', 'Nama Siswa', 'Pelajaran', 'Tanggal', 'Status Awal', 'Usulan Koreksi', 'Alasan', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.subject || item.nama_matpel || '-',
 item.attendance_date || item.tanggal || '-',
 item.original_status || 'ALPHA',
 item.requested_status || 'HADIR',
 item.reason || item.alasan || '-',
 item.status || 'Submitted'
 ])
 } else if (activeTab === 'tindak-lanjut') {
 title = 'Laporan Tindak Lanjut Siswa'
 headers = ['#', 'Nama Siswa', 'Kelas', 'Bentuk Tindakan', 'Tanggal Penanganan', 'Catatan / Rekomendasi', 'Status']
 rows = filteredList.map((item, idx) => [
 idx + 1,
 item.student?.full_name || item.student_name || item.siswa_nama || '-',
 item.student?.kelas?.nama_kelas || item.class_name || '-',
 (item.action_taken || item.action_type || '-').replace(/_/g, ' ').toUpperCase(),
 item.follow_up_date || item.tanggal || '-',
 item.notes || item.catatan || '-',
 item.status || 'Open'
 ])
 }

 downloadPdfTable({
 title,
 subtitle: `Daftar ${rows.length} Data Kehadiran`,
 headers,
 rows,
 })
 }

 // ── Render Badges (HeroUI Badge Prompt Rules) ───────────────────────────
 const getStatusBadge = (status) => {
 const s = (status || '').toLowerCase()
 if (s === 'approved' || s === 'completed' || s === 'verified' || s === 'final') {
 return <Badge color="success" size="sm" prefixIcon={<CheckCircle1 className="size-3.5" />}>{status}</Badge>
 }
 if (s === 'rejected' || s === 'closed' || s === 'cancelled') {
 return <Badge color="error" size="sm" prefixIcon={<Xmark2x className="size-3.5" />}>{status}</Badge>
 }
 if (s === 'in_progress' || s === 'reviewing' || s === 'draft') {
 return <Badge color="sky" size="sm" prefixIcon={<Clock size={12} />}>{status}</Badge>
 }
 return <Badge color="warning" size="sm" prefixIcon={<InfoCircle className="size-3.5" />}>{status || 'Submitted'}</Badge>
 }

 const containerVariants = {
 hidden: { opacity: 0 },
 visible: {
 opacity: 1,
 transition: { staggerChildren: 0.04, delayChildren: 0.02 },
 },
 }

 const itemVariants = {
 hidden: { opacity: 0, y: 12 },
 visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
 }

 // ── SUB-KOMPONEN MODERN KPI CARDS (Spesifikasi Sesuai Dashboard Kepala Sekolah) ──
 const MODERN_CARD_TONES = {
 emerald: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-emerald-400 dark:border-emerald-700/50 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900',
 glow: 'bg-emerald-400/20 group-hover:bg-emerald-400/30',
 iconBox: 'bg-slate-100 border border-emerald-200/70 text-slate-700 shadow-xs dark:bg-slate-800 dark:border-emerald-700/80 dark:text-slate-300',
 tag: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
 title: 'text-emerald-700 dark:text-emerald-400',
 val: 'text-emerald-700 dark:text-emerald-300',
 sub: 'text-emerald-600/80 dark:text-emerald-400/80',
 cta: 'text-emerald-600/60 dark:text-emerald-500/60',
 },
 blue: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-blue-400 dark:border-blue-700/50 dark:from-blue-950/40 dark:via-cyan-950/20 dark:to-slate-900',
 glow: 'bg-blue-400/20 group-hover:bg-blue-400/30',
 iconBox: 'bg-white dark:bg-[#1B2433] shadow-sm',
 tag: 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300',
 title: 'text-blue-700 dark:text-blue-400',
 val: 'text-blue-700 dark:text-blue-300',
 sub: 'text-blue-600/80 dark:text-blue-400/80',
 cta: 'text-blue-600/60 dark:text-blue-500/60',
 },
 amber: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-amber-400 dark:border-amber-700/50 dark:from-amber-950/40 dark:via-orange-950/20 dark:to-slate-900',
 glow: 'bg-amber-400/20 group-hover:bg-amber-400/30',
 iconBox: 'bg-white dark:bg-[#1B2433] shadow-sm',
 tag: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300',
 title: 'text-amber-700 dark:text-amber-400',
 val: 'text-amber-700 dark:text-amber-300',
 sub: 'text-amber-600/80 dark:text-amber-400/80',
 cta: 'text-amber-600/60 dark:text-amber-500/60',
 },
 rose: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-rose-400 dark:border-rose-700/50 dark:from-rose-950/40 dark:via-pink-950/20 dark:to-slate-900',
 glow: 'bg-rose-400/20 group-hover:bg-rose-400/30',
 iconBox: 'bg-white dark:bg-[#1B2433] shadow-sm',
 tag: 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300',
 title: 'text-rose-700 dark:text-rose-400',
 val: 'text-rose-700 dark:text-rose-300',
 sub: 'text-rose-600/80 dark:text-rose-400/80',
 cta: 'text-rose-600/60 dark:text-rose-500/60',
 },
 purple: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-purple-400 dark:border-purple-700/50 dark:from-purple-950/40 dark:via-indigo-950/20 dark:to-slate-900',
 glow: 'bg-purple-400/20 group-hover:bg-purple-400/30',
 iconBox: 'bg-slate-100 border border-emerald-200/70 text-slate-700 dark:bg-slate-800 dark:border-emerald-700/80 dark:text-slate-300 shadow-sm',
 tag: 'bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300',
 title: 'text-purple-700 dark:text-purple-400',
 val: 'text-purple-700 dark:text-purple-300',
 sub: 'text-purple-600/80 dark:text-purple-400/80',
 cta: 'text-purple-600/60 dark:text-purple-500/60',
 },
 }

 function ModernKpiCard({ icon: Icon, label, subtext, value, tag, tone = 'emerald', onClick, active }) {
  const isClickable = typeof onClick === 'function'

  return (
   <div
    onClick={onClick}
    role={isClickable ? 'button' : undefined}
    tabIndex={isClickable ? 0 : undefined}
    onKeyDown={isClickable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    className={`group relative overflow-hidden rounded-[20px] border-2 p-4 sm:p-5 shadow-sm transition-all duration-200 text-left ${
     isClickable ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 active:translate-y-0' : 'cursor-default'
    } ${
     active
      ? 'ring-2 ring-emerald-500 border-emerald-500 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/40 dark:from-emerald-950/40 dark:via-[#1B2433] dark:to-teal-950/20 shadow-md shadow-emerald-500/10'
      : 'border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] hover:border-emerald-400'
    }`}
   >
    {/* Header with Gradient Icon Box & Pill Tag */}
    <div className="flex items-center justify-between mb-3">
     <div className="flex items-center gap-2.5">
      <div className={`flex size-9 items-center justify-center rounded-xl shadow-xs ${
       active ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
      }`}>
       <Icon className="size-4.5" />
      </div>
      <div>
       <p className="text-xs font-extrabold text-slate-700 dark:text-slate-300">{label}</p>
      </div>
     </div>
     {tag && (
      <span className={`rounded-lg px-2 py-0.5 text-[10px] font-black border ${
       active
        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-300'
        : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
      }`}>
       {tag}
      </span>
     )}
    </div>

    {/* Metric Value */}
    <p className="text-3xl sm:text-4xl font-black tabular-nums text-slate-900 dark:text-white">
     {value ?? '0'}
    </p>
    {subtext && (
     <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
      {subtext}
     </p>
    )}

    {/* Click Affordance Footer */}
    {isClickable && (
     <p className={`mt-3 text-[10px] font-bold flex items-center gap-1 ${
      active ? 'text-emerald-700 dark:text-emerald-300 font-black' : 'text-slate-400 hover:text-emerald-600'
     }`}>
      <Eye className="size-3" /> {active ? 'Tab Sedang Dipilih' : 'Klik untuk Buka Tab'}
     </p>
    )}
   </div>
  )
 }

 return (
 <PageContainer maxW="7xl" className="space-y-6 pb-12">

 {/* BREADCRUMB NAV */}
 <AppBreadcrumb items={[{ label: 'Absensi', href: '/absensi/rekap-kehadiran' }, { label: 'Manajemen Kehadiran Siswa' }]} />

 {/* MODERN HERO CARD HEADER (Canonical HeroUI Header Standard) */}
 <HeroUiHeader
   title="Rekapitulasi & Manajemen Kehadiran Siswa"
   description="Kelola matriks rekapitulasi presensi bulanan, absensi per mata pelajaran & guru, verifikasi surat izin/sakit, koreksi presensi, serta tindak lanjut siswa."
   icon={CalendarCheck}
   roleBadge={{ text: 'Manajemen Presensi Terpadu', icon: Sparkles }}
   chips={['Rekapitulasi Kehadiran Siswa']}
   actions={
     <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
       <button
         type="button"
         className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all cursor-pointer border border-indigo-500 active:scale-95"
         onClick={() => setPrintOptionModalOpen(true)}
       >
         <Printer className="size-4" />
         <span>Cetak / PDF</span>
       </button>
       <button
         type="button"
         disabled={loading}
         className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold shadow-sm transition-all cursor-pointer border border-emerald-500 active:scale-95 disabled:opacity-60"
         onClick={loadData}
       >
         <RefreshCcw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
         <span>Segarkan Data</span>
       </button>
     </div>
   }
 />

 {/* HeroUI Standard KPI Metric Grid */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
 <KpiStatCard
 icon={Users}
 title="Rekapitulasi Siswa"
 value={metrics.recapTotal}
 description="Periode Bulan Ini"
 badge="Rekap Matriks"
 tone="blue"
 onClick={() => handleTabChange('rekap')}
 ctaText="Buka Tab"
 />
 <KpiStatCard
 icon={BookOpen}
 title="Sesi Pelajaran"
 value={metrics.sessionTotal}
 description="Matpel & Guru"
 badge="Sesi Mapel"
 tone="emerald"
 onClick={() => handleTabChange('sesi-pelajaran')}
 ctaText="Buka Tab"
 />
 <KpiStatCard
 icon={FileCheck2}
 title="Verifikasi Izin"
 value={metrics.permPending}
 description="Menunggu Persetujuan"
 badge="Perlu Approval"
 tone="amber"
 onClick={() => handleTabChange('verifikasi')}
 ctaText="Buka Tab"
 />
 {canAccessCorrections && (
 <KpiStatCard
 icon={FileEdit}
 title="Koreksi Presensi"
 value={metrics.corrPending}
 description="Pengajuan Siswa"
 badge="Koreksi Data"
 tone="purple"
 onClick={() => handleTabChange('koreksi')}
 ctaText="Buka Tab"
 />
 )}
 <KpiStatCard
 icon={ShieldAlert}
 title="Tindak Lanjut"
 value={metrics.followUpOpen}
 description="Penanganan Siswa Alpa"
 badge="Perlu Tindakan"
 tone="rose"
 onClick={() => handleTabChange('tindak-lanjut')}
 ctaText="Buka Tab"
 />
 </div>

 {/* Main Master Datatable Container Card (Canonical Emerald Datatable) */}
 <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
 {/* Workspace Navigation Tabs Toolbar Header (HeroUI Segmented Tabs Standard) */}
 <div className="relative z-30 bg-emerald-50/70 dark:bg-emerald-950/30 border-b border-emerald-200/90 dark:border-emerald-800/60 px-4 py-3 sm:px-6">
 <nav role="tablist" className="flex w-full items-center gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap p-1.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700/80 shadow-xs" aria-label="Modul Presensi Siswa">
 {[
   { id: 'rekap', label: 'Rekap Matriks', icon: Users, count: metrics.recapTotal },
   { id: 'sesi-pelajaran', label: 'Sesi Pelajaran', icon: BookOpen, count: metrics.sessionTotal },
   { id: 'verifikasi', label: 'Verifikasi Izin', icon: FileCheck2, count: metrics.permPending },
   ...(canAccessCorrections ? [{ id: 'koreksi', label: 'Koreksi Presensi', icon: FileEdit, count: metrics.corrPending }] : []),
   { id: 'tindak-lanjut', label: 'Tindak Lanjut', icon: ShieldAlert, count: metrics.followUpOpen },
 ].map(({ id, label: tabLabel, icon: TabIcon, count }) => {
   const isActive = activeTab === id
   return (
     <button
       key={id}
       type="button"
       role="tab"
       aria-selected={isActive}
       onClick={() => handleTabChange(id)}
       className={`flex-1 min-w-fit rounded-xl px-3.5 py-2 text-xs font-black transition-all flex items-center justify-center text-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95 ${
         isActive
           ? 'bg-emerald-600 text-white shadow-sm'
           : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
       }`}
     >
       <TabIcon className="size-4 shrink-0" />
       <span>{tabLabel}</span>
       <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
         isActive
           ? 'bg-white text-emerald-800'
           : 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200'
       }`}>
         {count}
       </span>
     </button>
   )
 })}
 </nav>
 </div>

 {/* Card Header (Row 1): Title / Description on Left, IconButton Actions on Right (EmployeesPage Benchmark) */}
 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent px-4 py-4 sm:px-6 md:px-8 print:hidden">
  <div className="flex min-w-0 flex-1 items-center gap-3.5">
   <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 border-0">
    {activeTab === 'rekap' && <Users className="size-5 text-white" strokeWidth={2.2} />}
    {activeTab === 'sesi-pelajaran' && <BookOpen className="size-5 text-white" strokeWidth={2.2} />}
    {activeTab === 'verifikasi' && <FileCheck2 className="size-5 text-white" strokeWidth={2.2} />}
    {activeTab === 'koreksi' && <FileEdit className="size-5 text-white" strokeWidth={2.2} />}
    {activeTab === 'tindak-lanjut' && <ShieldAlert className="size-5 text-white" strokeWidth={2.2} />}
   </div>
   <div className="min-w-0 flex-1">
    <div className="flex items-center gap-2.5 flex-wrap">
     <h2 className="text-base font-bold leading-tight text-slate-900 dark:text-white">
      {activeTab === 'rekap' && 'Matriks Rekapitulasi Presensi Siswa'}
      {activeTab === 'sesi-pelajaran' && 'Presensi Sesi Kelas Per Mata Pelajaran & Guru'}
      {activeTab === 'verifikasi' && 'Daftar Pengajuan Izin & Sakit Siswa'}
      {activeTab === 'koreksi' && 'Permohonan Koreksi Presensi Guru'}
      {activeTab === 'tindak-lanjut' && 'Catatan Penanganan & Tindak Lanjut Siswa'}
     </h2>
     <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold shrink-0 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
      {Number(filteredList.length).toLocaleString('id-ID')} data
     </span>
    </div>
    <p className="mt-0.5 text-xs leading-normal text-slate-500 dark:text-slate-400">
     {activeTab === 'rekap' && 'Rekapitulasi kehadiran, sakit, izin, alpa, dan keterlambatan siswa per periode.'}
     {activeTab === 'sesi-pelajaran' && 'Monitoring sesi kelas aktif, guru pengajar, rombel, dan ringkasan kehadiran siswa.'}
     {activeTab === 'verifikasi' && 'Verifikasi pengajuan izin dan sakit siswa beserta lampiran dokumen pendukung.'}
     {activeTab === 'koreksi' && 'Validasi permohonan koreksi presensi yang diajukan oleh guru mata pelajaran.'}
     {activeTab === 'tindak-lanjut' && 'Log penanganan pembinaan dan tindak lanjut siswa dengan ketidakhadiran berulang.'}
    </p>
   </div>
  </div>

  <div className="flex items-center gap-2.5 flex-nowrap shrink-0 overflow-x-auto py-1 self-start sm:self-auto">
   <IconButton
    icon={Upload1}
    variant="import"
    size="md"
    onClick={() => toastInfo('Import Data Presensi', 'Membuka dialog pengunggahan berkas masal...')}
    tooltip="Impor Data (.csv, .xls, .xlsx)"
    aria-label="Impor Data Presensi"
   />
   <IconButton
    icon={Download1}
    variant="export"
    size="md"
    onClick={handleExport}
    tooltip="Ekspor Data (Excel/CSV)"
    aria-label="Ekspor Data Presensi"
   />
   <IconButton
    icon={RefreshCcw}
    variant="view"
    size="md"
    className="!bg-sky-600 hover:!bg-sky-700 !text-white !border-0 shadow-xs"
    onClick={loadData}
    tooltip="Segarkan Data Terkini"
    aria-label="Segarkan Data Terkini"
   />
   <IconButton
    icon={Printer}
    variant="print"
    size="md"
    onClick={() => setPrintOptionModalOpen(true)}
    tooltip="Cetak Data Laporan (Print)"
    aria-label="Cetak Data Laporan"
   />
   {activeTab === 'tindak-lanjut' && (
    <IconButton
     icon={Plus}
     variant="primary"
     size="md"
     onClick={() => setFollowUpCreateModalOpen(true)}
     tooltip="Tambah Catatan Tindak Lanjut"
     aria-label="Tambah Catatan Tindak Lanjut"
    />
   )}
  </div>
 </div>

 {/* Toolbar: Row 2 Full-width AppSearch + Row 3 HeroUiFilterSelect Controls (EmployeesPage Benchmark) */}
 <div className="flex flex-col gap-3.5 px-4 py-3 sm:px-6 md:px-8 border-b border-emerald-200/80 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-emerald-50/50 dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 print:hidden">
  {/* Row 2: Full-width Search Input */}
  <div className="w-full min-w-0">
   <AppSearch
    value={search}
    onChange={(e) => {
     setSearch(e.target.value)
     setCurrentPage(1)
    }}
    placeholder={
     activeTab === 'rekap'
      ? 'Cari NISN atau nama siswa...'
      : activeTab === 'sesi-pelajaran'
       ? 'Cari mata pelajaran, guru, atau rombel...'
       : activeTab === 'verifikasi'
        ? 'Cari nama siswa atau jenis izin...'
        : activeTab === 'koreksi'
         ? 'Cari nama siswa atau matpel...'
         : 'Cari nama siswa atau bentuk tindakan...'
    }
    size="sm"
   />
  </div>

  {/* Row 3: Filter Controls */}
  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 w-full pt-0.5">
   {/* Filter Tab 1: Month */}
   {activeTab === 'rekap' && (
    <div className="flex items-center gap-2 w-full sm:w-auto">
     <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 shrink-0">
      <Calendar size={14} className="text-emerald-600" /> Periode:
     </label>
     <IconInput
      type="month"
      value={selectedMonth}
      onChange={(e) => setSelectedMonth(e.target.value)}
      className="h-9 w-full sm:w-auto min-w-[155px] rounded-xl border-2 border-emerald-200/80 dark:border-emerald-800/60 bg-white px-3 text-xs font-bold text-slate-800 shadow-xs focus:border-emerald-500 focus:outline-none dark:bg-slate-900 dark:text-slate-200"
     />
    </div>
   )}

   {/* Filter Tab 2: Sesi Pelajaran (Mata Pelajaran, Guru, Rombel, Tanggal) */}
   {activeTab === 'sesi-pelajaran' && (
    <>
     <HeroUiFilterSelect
      value={selectedSubjectId}
      onChange={(val) => { setSelectedSubjectId(val); setCurrentPage(1) }}
      options={[
       { value: '', label: 'Semua Mata Pelajaran' },
       ...subjectOptions.map((subj) => ({
        value: String(subj.id),
        label: subj.name || subj.nama_matpel || subj.code,
       })),
      ]}
      placeholder="Semua Mata Pelajaran"
      icon={BookOpen}
      ariaLabel="Filter mata pelajaran"
      size="sm"
      searchable
      className="w-full sm:w-auto min-w-[180px]"
     />

     <HeroUiFilterSelect
      value={selectedTeacherId}
      onChange={(val) => { setSelectedTeacherId(val); setCurrentPage(1) }}
      options={[
       { value: '', label: 'Semua Guru Pengajar' },
       ...teacherOptions.map((t) => ({
        value: String(t.id),
        label: `${t.nama_lengkap || t.full_name || t.name} (${t.niy || t.nip || '-'})`,
       })),
      ]}
      placeholder="Semua Guru Pengajar"
      icon={UserRound}
      ariaLabel="Filter guru pengajar"
      size="sm"
      searchable
      className="w-full sm:w-auto min-w-[180px]"
     />

     <HeroUiFilterSelect
      value={selectedClassId}
      onChange={(val) => { setSelectedClassId(val); setCurrentPage(1) }}
      options={[
       { value: '', label: 'Semua Rombel' },
       ...classOptions.map((c) => ({
        value: String(c.id),
        label: c.nama_kelas || c.name,
       })),
      ]}
      placeholder="Semua Rombel"
      icon={GraduationCap}
      ariaLabel="Filter rombel"
      size="sm"
      searchable
      className="w-full sm:w-auto min-w-[150px]"
     />

     <DatePicker
      value={selectedSessionDate}
      onChange={(e) => { setSelectedSessionDate(e.target.value); setCurrentPage(1) }}
      className="w-full sm:w-auto min-w-[155px]"
      inputClassName="h-9 rounded-xl border-2 border-emerald-200/80 dark:border-emerald-800/60 text-xs font-bold"
     />
    </>
   )}

   {/* Filter Tab 3: Status Izin */}
   {activeTab === 'verifikasi' && (
    <HeroUiFilterSelect
     value={permStatusFilter}
     onChange={(val) => { setPermStatusFilter(val); setCurrentPage(1) }}
     options={[
      { value: 'pending', label: 'Menunggu Verifikasi (Pending)' },
      { value: 'submitted', label: 'Submitted (Legacy)' },
      { value: 'approved', label: 'Disetujui (Approved)' },
      { value: 'rejected', label: 'Ditolak (Rejected)' },
      { value: 'all', label: 'Semua Status' },
     ]}
     placeholder="Status Verifikasi"
     icon={Filter}
     ariaLabel="Filter status izin"
     size="sm"
     className="w-full sm:w-auto min-w-[200px]"
    />
   )}

   {/* Filter Tab 4: Status Koreksi */}
   {activeTab === 'koreksi' && (
    <HeroUiFilterSelect
     value={corrStatusFilter}
     onChange={(val) => { setCorrStatusFilter(val); setCurrentPage(1) }}
     options={[
      { value: 'submitted', label: 'Menunggu Persetujuan' },
      { value: 'approved', label: 'Disetujui (Approved)' },
      { value: 'rejected', label: 'Ditolak (Rejected)' },
      { value: 'all', label: 'Semua Status' },
     ]}
     placeholder="Status Koreksi"
     icon={Filter}
     ariaLabel="Filter status koreksi"
     size="sm"
     className="w-full sm:w-auto min-w-[190px]"
    />
   )}

   {/* Filter Tab 5: Status Tindak Lanjut */}
   {activeTab === 'tindak-lanjut' && (
    <HeroUiFilterSelect
     value={followUpStatusFilter}
     onChange={(val) => { setFollowUpStatusFilter(val); setCurrentPage(1) }}
     options={[
      { value: 'all', label: 'Semua Status Tindakan' },
      { value: 'new', label: 'Belum Ditangani (New)' },
      { value: 'in_progress', label: 'Dalam Proses' },
      { value: 'resolved', label: 'Selesai (Resolved)' },
      { value: 'closed', label: 'Closed (Ditutup)' },
     ]}
     placeholder="Status Tindakan"
     icon={Filter}
     ariaLabel="Filter status tindak lanjut"
     size="sm"
     className="w-full sm:w-auto min-w-[190px]"
    />
   )}

   {/* Baris per Halaman */}
   <div className="flex items-center gap-2 shrink-0 sm:ml-auto">
    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Tampilkan:</span>
    <HeroUiFilterSelect
     value={String(perPage)}
     onChange={(val) => {
      setPerPage(Number(val))
      setCurrentPage(1)
     }}
     options={[
      { value: '10', label: '10 baris' },
      { value: '20', label: '20 baris' },
      { value: '50', label: '50 baris' },
      { value: '100', label: '100 baris' },
     ]}
     ariaLabel="Jumlah baris per halaman"
     size="sm"
     className="w-[115px]"
    />
   </div>

   {(search || selectedSubjectId || selectedTeacherId || selectedClassId || selectedSessionDate) && (
    <Button
     variant="ghost"
     appearance="outline"
     size="xs"
     onClick={() => {
      setSearch('')
      setSelectedSubjectId('')
      setSelectedTeacherId('')
      setSelectedClassId('')
      setSelectedSessionDate('')
      setCurrentPage(1)
     }}
     className="h-9 px-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800/60 dark:text-rose-400 dark:hover:bg-rose-950/30 font-bold text-xs shrink-0"
    >Atur Ulang Filter</Button>
   )}
  </div>
 </div>

 {/* Content Table Body (px-4 sm:px-6 md:px-8) */}
 {loading ? (
 <div className="p-8">
 <AppSkeleton rows={6} />
 </div>
 ) : paginatedList.length === 0 ? (
 <div className="p-12">
 <AppEmptyState
 title="Tidak Ada Data Presensi Siswa"
 description="Belum ada catatan presensi dari database yang sesuai dengan kriteria pencarian dan filter yang dipilih."
 />
 </div>
 ) : (
 <div className="app-data-table__viewport min-w-0 w-full overflow-x-auto">
 {/* Tab 1: Rekapitulasi Presensi */}
 {activeTab === 'rekap' && (
 <TableRoot fullBleed={true} className="w-full border-collapse min-w-full rounded-none border-x-0 border-y border-emerald-200/80 dark:border-emerald-800/60">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
 <TableRow className="hover:bg-transparent border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent">
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="flex items-center gap-1">Siswa <ArrowBothDirectionHorizontal2 className="size-3.5" /></div>
 </TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Hadir (H)</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Sakit (S)</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Izin (I)</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Alpa (A)</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Terlambat (T)</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pr-5 sm:pr-6 md:pr-8">Persentase Kehadiran</TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedList.map((item, idx) => {
 const rowNum = (currentPage - 1) * perPage + idx + 1
 const hadir = item.hadir || item.present || 0
 const sakit = item.sakit || item.sick || 0
 const izin = item.izin || item.permission || 0
 const alpa = item.alpa || item.absent || 0
 const terlambat = item.terlambat || item.late || 0
 const totalDays = hadir + sakit + izin + alpa + terlambat || 1
 const percentage = Math.round(((hadir + terlambat) / totalDays) * 100)

 return (
 <TableRow key={item.student_id || item.id || idx} className="border-b border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:shadow-xs">
 <TableCell className="py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="flex items-center gap-3">
 <Avatar size="sm">
 <AvatarFallback className="bg-blue-100 text-blue-700 font-bold dark:bg-blue-900 dark:text-blue-300">
 {(item.student_name || item.nama || item.name || 'S')[0]}
 </AvatarFallback>
 </Avatar>
 <div>
 <div className="font-extrabold text-slate-900 dark:text-white">
 {item.student_name || item.nama || item.name || 'Siswa'}
 </div>
 <div className="text-xs font-medium text-slate-500">
 NISN: {item.nisn || '-'} | Kelas: {item.kelas || item.class_name || '-'}
 </div>
 </div>
 </div>
 </TableCell>
 <TableCell className="text-center font-bold text-emerald-600 dark:text-emerald-400">{hadir}</TableCell>
 <TableCell className="text-center font-bold text-blue-600 dark:text-blue-400">{sakit}</TableCell>
 <TableCell className="text-center font-bold text-amber-600 dark:text-amber-400">{izin}</TableCell>
 <TableCell className="text-center font-bold text-rose-600 dark:text-rose-400">{alpa}</TableCell>
 <TableCell className="text-center font-bold text-purple-600 dark:text-purple-400">{terlambat}</TableCell>
 <TableCell className="text-center">
 <div className="inline-flex items-center gap-2">
 <div className="h-2 w-20 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
 <div
 className={`h-full rounded-full ${
 percentage >= 90 ? 'bg-emerald-500' : percentage >= 75 ? 'bg-amber-500' : 'bg-rose-500'
 }`}
 style={{ width: `${Math.min(100, percentage)}%` }}
 />
 </div>
 <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{percentage}%</span>
 </div>
 </TableCell>
 </TableRow>
 )
 })}
 </TableBody>
 </TableRoot>
 )}

 {/* Tab 2: Sesi Pelajaran (Presensi Per Matpel & Guru) */}
 {activeTab === 'sesi-pelajaran' && (
 <TableRoot fullBleed={true} className="w-full border-collapse min-w-full rounded-none border-x-0 border-y border-emerald-200/80 dark:border-emerald-800/60">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
 <TableRow className="hover:bg-transparent border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent">
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">Mata Pelajaran</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Guru Pengajar</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Rombel / Kelas</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Tanggal & Pertemuan</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Ringkasan Kehadiran</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Status Sesi</TableHead>
 <TableHead className="text-right w-24 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pr-5 sm:pr-6 md:pr-8"></TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedList.map((item, idx) => {
 const rowNum = (currentPage - 1) * perPage + idx + 1
 const subjectName = item.schedule?.subject?.name || item.subject_name || 'Mata Pelajaran'
 const teacherName = item.schedule?.employee?.nama_lengkap || item.teacher_name || '-'
 const className = item.schedule?.kelas?.nama_kelas || item.class_name || '-'
 const attendances = item.attendances || []
 const hadirCount = attendances.filter((a) => a.status === 'HADIR' || a.status_hadir === 'hadir').length
 const totalCount = attendances.length || 0

 return (
 <TableRow
 key={item.id || idx}
 onClick={() => {
 setSelectedItem(item)
 setSessionDetailModalOpen(true)
 }}
 className="cursor-pointer border-b border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:shadow-xs"
 >
 <TableCell className="py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
 <BookOpen size={14} className="text-emerald-600" /> {subjectName}
 </div>
 <div className="text-xs font-medium text-slate-500">
 Kode: {item.schedule?.subject?.code || '-'}
 </div>
 </TableCell>
 <TableCell>
 <div className="font-semibold text-slate-800 dark:text-slate-200">{teacherName}</div>
 <div className="text-xs text-slate-500">NIP: {item.schedule?.employee?.nip || '-'}</div>
 </TableCell>
 <TableCell>
 <Badge color="cyan" size="sm">{className}</Badge>
 </TableCell>
 <TableCell className="text-center text-xs font-semibold text-slate-700 dark:text-slate-300">
 <div>{item.attendance_date || item.tanggal}</div>
 <div className="text-xs text-slate-400">Pertemuan Ke-{item.meeting_number || item.pertemuan_ke || 1}</div>
 </TableCell>
 <TableCell className="text-center">
 <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
 {hadirCount} / {totalCount} Siswa Hadir
 </span>
 </TableCell>
 <TableCell className="text-center">
 {getStatusBadge(item.status)}
 </TableCell>
 <TableCell className="text-right py-3.5 px-4 pr-5 sm:pr-6 md:pr-8" onClick={(e) => e.stopPropagation()}>
 <div className="flex items-center justify-end">
 <div className="group relative inline-flex">
 <button
 type="button"
 title="Lihat Detail Absen Sesi"
 aria-label="Lihat Detail Absen Sesi"
 className="flex size-8 items-center justify-center rounded-xl bg-indigo-100/90 text-indigo-600 hover:bg-indigo-600 hover:text-white dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-600 dark:hover:text-white transition-colors duration-200 hover:shadow-md cursor-pointer"
 onClick={(e) => {
 e.stopPropagation()
 setSelectedItem(item)
 setSessionDetailModalOpen(true)
 }}
 >
 <BookOpen className="size-4 transition-colors" />
 </button>
 <div className="pointer-events-none absolute bottom-full right-0 mb-2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-[9999] whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold shadow-2xl dark:bg-slate-100 dark:text-slate-900 border border-emerald-700/80 dark:border-emerald-300">
 <div className="absolute top-full right-3 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Lihat Detail Absen Sesi
 </div>
 </div>
 </div>
 </TableCell>
 </TableRow>
 )
 })}
 </TableBody>
 </TableRoot>
 )}

 {/* Tab 3: Verifikasi Izin / Sakit */}
 {activeTab === 'verifikasi' && (
 <TableRoot fullBleed={true} className="w-full border-collapse min-w-full rounded-none border-x-0 border-y border-emerald-200/80 dark:border-emerald-800/60">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
 <TableRow className="hover:bg-transparent border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent">
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">Siswa & Kelas</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Jenis Izin</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Tanggal Mulai - Selesai</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Alasan / Keterangan</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Status Verifikasi</TableHead>
 <TableHead className="text-right w-24 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pr-5 sm:pr-6 md:pr-8"></TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedList.map((item, idx) => {
 const rowNum = (currentPage - 1) * perPage + idx + 1
 const studentName = item.student?.full_name || item.student_name || item.siswa_nama || 'Siswa'
 const className = item.student?.kelas?.nama_kelas || item.class_name || '-'

 return (
 <TableRow
 key={item.id || idx}
 onClick={() => handleOpenPermReview(item, 'approved')}
 className="cursor-pointer border-b border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:shadow-xs"
 >
 <TableCell className="py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="font-extrabold text-slate-900 dark:text-white">{studentName}</div>
 <div className="text-xs font-medium text-slate-500">Kelas: {className}</div>
 </TableCell>
 <TableCell>
 <Badge color={item.permission_type === 'sakit' ? 'blue' : 'cyan'} size="sm">
 {(item.permission_type || item.jenis || 'Izin').toUpperCase()}
 </Badge>
 </TableCell>
 <TableCell className="whitespace-nowrap text-xs font-semibold text-slate-700 dark:text-slate-300">
 {item.start_date || item.tanggal} s/d {item.end_date || item.tanggal}
 </TableCell>
 <TableCell className="max-w-md truncate text-xs text-slate-600 dark:text-slate-400">
 {item.reason || item.alasan || '-'}
 </TableCell>
 <TableCell className="text-center">
 {getStatusBadge(item.status)}
 </TableCell>
 <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
 {['pending', 'submitted', 'reviewing', 'needs_revision'].includes(String(item.status || '').toLowerCase()) ? (
 <div className="flex items-center justify-end gap-2">
 {/* Setujui Button */}
 <div className="group relative inline-flex">
 <button
 type="button"
 disabled={busy}
 title="Setujui Izin"
 aria-label="Setujui Izin"
 className="flex size-8 items-center justify-center rounded-xl bg-emerald-100/90 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white transition-colors duration-200 hover:shadow-md hover:shadow-sm cursor-pointer disabled:opacity-50"
 onClick={(e) => {
 e.stopPropagation()
 handleOpenPermReview(item, 'approved')
 }}
 >
 <CheckCircle1 className="size-4 transition-colors" />
 </button>
 <div className="pointer-events-none absolute bottom-full right-0 mb-2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-[9999] whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold shadow-2xl dark:bg-slate-100 dark:text-slate-900 border border-emerald-700/80 dark:border-emerald-300">
 <div className="absolute top-full right-3 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Setujui Izin
 </div>
 </div>

 {/* Tolak Button */}
 <div className="group relative inline-flex">
 <button
 type="button"
 disabled={busy}
 title="Tolak Izin"
 aria-label="Tolak Izin"
 className="flex size-8 items-center justify-center rounded-xl bg-rose-100/90 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white transition-colors duration-200 hover:shadow-md hover:shadow-sm cursor-pointer disabled:opacity-50"
 onClick={(e) => {
 e.stopPropagation()
 handleOpenPermReview(item, 'rejected')
 }}
 >
 <Xmark2x className="size-4 transition-colors" />
 </button>
 <div className="pointer-events-none absolute bottom-full right-0 mb-2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-[9999] whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold shadow-2xl dark:bg-slate-100 dark:text-slate-900 border border-emerald-700/80 dark:border-emerald-300">
 <div className="absolute top-full right-3 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Tolak Izin
 </div>
 </div>
 </div>
 ) : (
 <span className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
 Sudah Diproses
 </span>
 )}
 </TableCell>
 </TableRow>
 )
 })}
 </TableBody>
 </TableRoot>
 )}

 {/* Tab 4: Koreksi Presensi */}
 {activeTab === 'koreksi' && (
 <TableRoot fullBleed={true} className="w-full border-collapse min-w-full rounded-none border-x-0 border-y border-emerald-200/80 dark:border-emerald-800/60">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
 <TableRow className="hover:bg-transparent border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent">
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">Siswa</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Mata Pelajaran & Tanggal</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Status Awal</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Usulan Koreksi</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Alasan Koreksi</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Status Koreksi</TableHead>
 <TableHead className="text-right w-24 whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pr-5 sm:pr-6 md:pr-8"></TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedList.map((item, idx) => {
 const rowNum = (currentPage - 1) * perPage + idx + 1
 const studentName = item.student?.full_name || item.student_name || item.siswa_nama || 'Siswa'

 return (
 <TableRow
 key={item.id || idx}
 onClick={() => handleOpenCorrReview(item, 'approved')}
 className="cursor-pointer border-b border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:shadow-xs"
 >
 <TableCell className="py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="font-extrabold text-slate-900 dark:text-white">{studentName}</div>
 <div className="text-xs font-medium text-slate-500">Guru: {item.requested_by_name || '-'}</div>
 </TableCell>
 <TableCell className="text-xs font-semibold text-slate-700 dark:text-slate-300">
 <div>{item.subject || item.nama_matpel || 'Pelajaran'}</div>
 <div className="text-xs text-slate-400">{item.attendance_date || item.tanggal}</div>
 </TableCell>
 <TableCell>
 <Badge
 color={
 String(item.original_status || 'ALPHA').toUpperCase() === 'HADIR'
 ? 'success'
 : String(item.original_status || '').toUpperCase() === 'SAKIT'
 ? 'blue'
 : String(item.original_status || '').toUpperCase() === 'IZIN'
 ? 'warning'
 : 'error'
 }
 size="sm"
 >
 {item.original_status || 'ALPHA'}
 </Badge>
 </TableCell>
 <TableCell>
 <Badge color="success" size="sm">{item.requested_status || 'HADIR'}</Badge>
 </TableCell>
 <TableCell className="max-w-md truncate text-xs text-slate-600 dark:text-slate-400">
 {item.reason || item.alasan || '-'}
 </TableCell>
 <TableCell className="text-center">
 {getStatusBadge(item.status)}
 </TableCell>
 <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
 <div className="flex items-center justify-end gap-2">
 {/* Setujui Koreksi Button */}
 <div className="group relative inline-flex">
 <button
 type="button"
 title="Setujui Koreksi"
 aria-label="Setujui Koreksi"
 className="flex size-8 items-center justify-center rounded-xl bg-emerald-100/90 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white transition-colors duration-200 hover:shadow-md hover:shadow-sm cursor-pointer"
 onClick={(e) => {
 e.stopPropagation()
 handleOpenCorrReview(item, 'approved')
 }}
 >
 <CheckCircle1 className="size-4 transition-colors" />
 </button>
 <div className="pointer-events-none absolute bottom-full right-0 mb-2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-[9999] whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold shadow-2xl dark:bg-slate-100 dark:text-slate-900 border border-emerald-700/80 dark:border-emerald-300">
 <div className="absolute top-full right-3 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Setujui Koreksi
 </div>
 </div>

 {/* Tolak Koreksi Button */}
 <div className="group relative inline-flex">
 <button
 type="button"
 title="Tolak Koreksi"
 aria-label="Tolak Koreksi"
 className="flex size-8 items-center justify-center rounded-xl bg-rose-100/90 text-rose-600 hover:bg-rose-600 hover:text-white dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white transition-colors duration-200 hover:shadow-md hover:shadow-sm cursor-pointer"
 onClick={(e) => {
 e.stopPropagation()
 handleOpenCorrReview(item, 'rejected')
 }}
 >
 <Xmark2x className="size-4 transition-colors" />
 </button>
 <div className="pointer-events-none absolute bottom-full right-0 mb-2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-[9999] whitespace-nowrap rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold shadow-2xl dark:bg-slate-100 dark:text-slate-900 border border-emerald-700/80 dark:border-emerald-300">
 <div className="absolute top-full right-3 -mt-1 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Tolak Koreksi
 </div>
 </div>
 </div>
 </TableCell>
 </TableRow>
 )
 })}
 </TableBody>
 </TableRoot>
 )}

 {/* Tab 5: Tindak Lanjut Siswa */}
 {activeTab === 'tindak-lanjut' && (
 <TableRoot fullBleed={true} className="w-full border-collapse min-w-full rounded-none border-x-0 border-y border-emerald-200/80 dark:border-emerald-800/60">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
 <TableRow className="hover:bg-transparent border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent">
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">Siswa & Rombel</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Bentuk Tindak Lanjut</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Tanggal Penanganan</TableHead>
 <TableHead className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4">Catatan / Rekomendasi</TableHead>
 <TableHead className="text-center whitespace-nowrap text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-emerald-200 bg-transparent py-3.5 px-4 pr-5 sm:pr-6 md:pr-8">Status Penanganan</TableHead>
 </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedList.map((item, idx) => {
 const rowNum = (currentPage - 1) * perPage + idx + 1
 const studentName = item.student?.full_name || item.student_name || item.siswa_nama || 'Siswa'
 const className = item.student?.kelas?.nama_kelas || item.class_name || '-'

 return (
 <TableRow key={item.id || idx} className="border-b border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 hover:shadow-xs">
 <TableCell className="py-3.5 px-4 pl-5 sm:pl-6 md:pl-8">
 <div className="font-extrabold text-slate-900 dark:text-white">{studentName}</div>
 <div className="text-xs font-medium text-slate-500">Kelas: {className}</div>
 </TableCell>
 <TableCell>
 <Badge color="purple" size="sm">
 {(item.action_taken || item.action_type || 'Panggilan Ortu').replace(/_/g, ' ').toUpperCase()}
 </Badge>
 </TableCell>
 <TableCell className="text-xs font-semibold text-slate-700 dark:text-slate-300">
 {item.follow_up_date || item.tanggal || '-'}
 </TableCell>
 <TableCell className="max-w-md truncate text-xs text-slate-600 dark:text-slate-400">
 {item.notes || item.catatan || '-'}
 </TableCell>
 <TableCell className="text-center">
 {getStatusBadge(item.status)}
 </TableCell>
 </TableRow>
 )
 })}
 </TableBody>
 </TableRoot>
 )}
 </div>
 )}

 {/* Footer Pagination */}
 <div className="w-full border-t border-emerald-200/80 px-4 py-3.5 sm:px-6 md:px-8 dark:border-emerald-800/60">
 <AppPagination
          currentPage={currentPage}
          totalItems={filteredList.length}
          itemsPerPage={perPage}
          onPageChange={(p) => setCurrentPage(p)}
          onItemsPerPageChange={(val) => { setPerPage(val === 'all' ? 99999 : Number(val) || 10); setCurrentPage(1) }}
        />
 </div>
  </div>

 {/* ── HeroUI Dialog Modals ──────────────────────────────────────────── */}

 {/* Modal 1: Detail Sesi Absensi Pelajaran */}
 <Backdrop isOpen={sessionDetailModalOpen} onOpenChange={setSessionDetailModalOpen}>
 <AppModal isOpen={sessionDetailModalOpen} onOpenChange={setSessionDetailModalOpen} className="max-w-xl">
 <DialogHeader>
 <DialogTitle className="flex items-center gap-2">
 <BookOpen className="text-emerald-600" size={18} /> Detail Presensi Sesi Pelajaran
 </DialogTitle>
 <DialogDescription>
 Mata Pelajaran: <strong>{selectedItem?.schedule?.subject?.name || selectedItem?.subject_name}</strong> | Guru: <strong>{selectedItem?.schedule?.employee?.nama_lengkap || selectedItem?.teacher_name}</strong>
 </DialogDescription>
 </DialogHeader>

 <DialogBody className="space-y-4">
 <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl dark:bg-slate-900/60">
 <div>
 <span className="text-slate-500 font-medium">Tanggal Sesi:</span>
 <div className="font-bold text-slate-800 dark:text-slate-200">{selectedItem?.attendance_date || selectedItem?.tanggal}</div>
 </div>
 <div>
 <span className="text-slate-500 font-medium">Rombel:</span>
 <div className="font-bold text-slate-800 dark:text-slate-200">{selectedItem?.schedule?.kelas?.nama_kelas || selectedItem?.class_name}</div>
 </div>
 </div>

 <div className="max-h-60 overflow-y-auto space-y-1.5 divide-y divide-emerald-100/80 dark:divide-emerald-900/40 pr-1">
 <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Daftar Kehadiran Siswa Sesi Ini:</h4>
 {(selectedItem?.attendances || []).map((att, i) => (
 <div key={att.id || i} className="flex items-center justify-between pt-2">
 <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
 {att.siswa?.nama_lengkap || att.student_name || `Siswa #${i+1}`}
 </div>
 <Badge color={att.status === 'HADIR' || att.status_hadir === 'hadir' ? 'success' : 'warning'} size="sm">
 {att.status || att.status_hadir || 'HADIR'}
 </Badge>
 </div>
 ))}
 </div>
 </DialogBody>

 <DialogFooter className="flex items-center justify-end gap-2">
 <div className="group relative inline-flex">
 <DialogClose asChild>
 <Button variant="ghost" size="sm" iconOnly className="rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700" aria-label="Tutup">
 <Xmark2x className="size-5 transition-colors" />
 </Button>
 </DialogClose>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Tutup
 </div>
 </div>
 </DialogFooter>
 </AppModal>
 </Backdrop>

 {/* Modal 2: Verifikasi Izin / Sakit */}
 <Backdrop isOpen={permReviewModalOpen} onOpenChange={setPermReviewModalOpen}>
 <AppModal isOpen={permReviewModalOpen} onOpenChange={setPermReviewModalOpen} className="max-w-md">
 <DialogHeader>
 <DialogTitle>
 {reviewAction === 'approved' ? 'Setujui Pengajuan Izin' : 'Tolak Pengajuan Izin'}
 </DialogTitle>
 <DialogDescription>
 Konfirmasi status pengajuan izin/sakit siswa <strong>{selectedItem?.student?.full_name || selectedItem?.student_name}</strong>.
 </DialogDescription>
 </DialogHeader>

 <DialogBody className="space-y-4">
 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
 Catatan Verifikasi (Opsional)
 </label>
 <IconTextarea
 rows={3}
 placeholder="Tuliskan alasan persetujuan atau penolakan..."
 value={reviewNote}
 onChange={(e) => setReviewNote(e.target.value)}
 className="w-full rounded-2xl border-2 border-[#b6f6d9] bg-white p-3 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
 />
 </div>
 </DialogBody>

 <DialogFooter className="flex items-center justify-end gap-2">
 <div className="group relative inline-flex">
 <DialogClose asChild>
 <Button variant="ghost" size="sm" iconOnly className="rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700" disabled={busy} aria-label="Batal">
 <Xmark2x className="size-5 transition-colors" />
 </Button>
 </DialogClose>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Batal
 </div>
 </div>

 <div className="group relative inline-flex">
 <Button
 variant={reviewAction === 'approved' ? 'success' : 'danger'}
 appearance="fill"
 size="sm"
 iconOnly
 className="rounded-xl"
 pending={busy}
 disabled={busy}
 onClick={handleConfirmPermReview}
 aria-label={reviewAction === 'approved' ? 'Setujui Izin' : 'Tolak Izin'}
 >
 {reviewAction === 'approved' ? <CheckCircle1 className="size-5 transition-colors" /> : <Xmark2x className="size-5 transition-colors" />}
 </Button>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 {reviewAction === 'approved' ? 'Setujui Izin' : 'Tolak Izin'}
 </div>
 </div>
 </DialogFooter>
 </AppModal>
 </Backdrop>

 {/* Modal 3: Koreksi Presensi */}
 <Backdrop isOpen={corrReviewModalOpen} onOpenChange={setCorrReviewModalOpen}>
 <AppModal isOpen={corrReviewModalOpen} onOpenChange={setCorrReviewModalOpen} className="max-w-md">
 <DialogHeader>
 <DialogTitle>
 {reviewAction === 'approved' ? 'Setujui Koreksi Presensi' : 'Tolak Koreksi Presensi'}
 </DialogTitle>
 <DialogDescription>
 Konfirmasi perubahan presensi siswa <strong>{selectedItem?.student?.full_name || selectedItem?.student_name}</strong>.
 </DialogDescription>
 </DialogHeader>

 <DialogBody className="space-y-4">
 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
 Catatan Persetujuan / Penolakan
 </label>
 <IconTextarea
 rows={3}
 placeholder="Tuliskan catatan verifikasi..."
 value={reviewNote}
 onChange={(e) => setReviewNote(e.target.value)}
 className="w-full rounded-2xl border-2 border-[#b6f6d9] bg-white p-3 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
 />
 </div>
 </DialogBody>

 <DialogFooter className="flex items-center justify-end gap-2">
 <div className="group relative inline-flex">
 <DialogClose asChild>
 <Button variant="ghost" size="sm" iconOnly className="rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700" disabled={busy} aria-label="Batal">
 <Xmark2x className="size-5 transition-colors" />
 </Button>
 </DialogClose>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Batal
 </div>
 </div>

 <div className="group relative inline-flex">
 <Button
 variant={reviewAction === 'approved' ? 'success' : 'danger'}
 appearance="fill"
 size="sm"
 iconOnly
 className="rounded-xl"
 pending={busy}
 disabled={busy}
 onClick={handleConfirmCorrReview}
 aria-label={reviewAction === 'approved' ? 'Setujui Koreksi' : 'Tolak Koreksi'}
 >
 {reviewAction === 'approved' ? <CheckCircle1 className="size-5 transition-colors" /> : <Xmark2x className="size-5 transition-colors" />}
 </Button>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 {reviewAction === 'approved' ? 'Setujui Koreksi' : 'Tolak Koreksi'}
 </div>
 </div>
 </DialogFooter>
 </AppModal>
 </Backdrop>

 {/* Modal 4: Tambah Catatan Tindak Lanjut Siswa */}
 <Backdrop isOpen={followUpCreateModalOpen} onOpenChange={setFollowUpCreateModalOpen}>
 <AppModal isOpen={followUpCreateModalOpen} onOpenChange={setFollowUpCreateModalOpen} className="max-w-xl">
 <form onSubmit={handleCreateFollowUp}>
 <DialogHeader>
 <DialogTitle>Tambah Catatan Tindak Lanjut Siswa</DialogTitle>
 <DialogDescription>
 Buat tindakan penanganan (Panggilan Orang Tua, Konseling BK, atau Surat Peringatan) bagi siswa.
 </DialogDescription>
 </DialogHeader>

 <DialogBody className="space-y-4">
 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Pilih Siswa <span className="text-rose-500">*</span>
 </label>
 <CustomSelect
 required
 value={followUpForm.student_id}
 onChange={(e) => setFollowUpForm({ ...followUpForm, student_id: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 shadow-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
 >
 <option value="">-- Pilih Siswa --</option>
 {studentOptions.map((s) => (
 <option key={s.id} value={s.id}>
 {s.nama_lengkap || s.full_name} ({s.nisn || s.nis || 'NISN'}) - {s.kelas?.nama_kelas || 'Rombel'}
 </option>
 ))}
 </CustomSelect>
 </div>

 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Bentuk Tindakan / Penanganan <span className="text-rose-500">*</span>
 </label>
 <CustomSelect
 value={followUpForm.action_type}
 onChange={(e) => setFollowUpForm({ ...followUpForm, action_type: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 shadow-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
 >
 <option value="panggilan_orang_tua">Panggilan Orang Tua / Wali</option>
 <option value="konseling_bk">Konseling Bimbingan Konseling (BK)</option>
 <option value="surat_peringatan">Surat Peringatan (SP)</option>
 <option value="home_visit">Kunjungan Rumah (Home Visit)</option>
 <option value="pembinaan_khusus">Pembinaan Khusus Rombel</option>
 </CustomSelect>
 </div>

 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Tanggal Pelaksanaan <span className="text-rose-500">*</span>
 </label>
 <DatePicker
 required
 value={followUpForm.follow_up_date}
 onChange={(e) => setFollowUpForm({ ...followUpForm, follow_up_date: e.target.value })}
 inputClassName="p-2.5 text-xs"
 />
 </div>

 <div>
 <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
 Catatan & Rekomendasi Penanganan
 </label>
 <IconTextarea
 rows={3}
 placeholder="Detail hasil penanganan atau kesepakatan dengan orang tua..."
 value={followUpForm.notes}
 onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })}
 className="w-full rounded-2xl border-2 border-[#b6f6d9] bg-white p-3 text-xs text-slate-900 shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-white"
 />
 </div>
 </DialogBody>

 <DialogFooter className="flex items-center justify-end gap-2">
 <div className="group relative inline-flex">
 <DialogClose asChild>
 <Button variant="ghost" size="sm" iconOnly className="rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700" disabled={busy} aria-label="Batal">
 <Xmark2x className="size-5 transition-colors" />
 </Button>
 </DialogClose>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Batal
 </div>
 </div>

 <div className="group relative inline-flex">
 <Button variant="primary" appearance="fill" size="sm" iconOnly className="rounded-xl" pending={busy} type="submit" aria-label="Simpan Catatan">
 <CheckCircle1 className="size-5 transition-colors" />
 </Button>
 <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200 ease-out z-50 whitespace-nowrap rounded-lg bg-emerald-950/95 border border-emerald-700/60 px-2.5 py-1 text-xs font-bold shadow-xl text-emerald-100 dark:bg-emerald-900/90 dark:text-emerald-100">
 <div className="absolute top-full left-1/2 -mt-1 -translate-x-1/2 border-4 border-transparent border-t-slate-900 dark:border-t-slate-100" />
 Simpan Catatan
 </div>
 </div>
 </DialogFooter>
 </form>
 </AppModal>
 </Backdrop>

 {/* Modal 5: HeroUI Opsi Cetak & Unduh PDF / Clean Print */}
 <PrintOptionModal
 isOpen={printOptionModalOpen}
 onClose={() => setPrintOptionModalOpen(false)}
 onPrint={handlePrintClean}
 onDownload={handleDownloadPdfTable}
 title="Data Presensi Siswa"
 />
 <SmartScrollFab targetId="tabel-verifikasi-izin" downTooltip="Langsung ke Tabel Presensi" />
  </PageContainer>
 )
}
