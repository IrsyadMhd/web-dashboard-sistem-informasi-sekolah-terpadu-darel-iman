import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
 BookOpen,
 CheckCircle2,
 Trash2,
 RotateCcw,
 RefreshCcw,
 Eye,
 Upload,
 Download,
 FileSpreadsheet,
 FileText,
 Archive,
 Library,
 Save,
 Clock3,
 Target,
 ChartNoAxesColumn,
 Printer,
 Plus,
 X,
 XCircle,
 AlertTriangle,
 Info,
 Sparkles,
 ShieldCheck,
 Power,
 Palette,
 Layers,
 GraduationCap,
 Building,
 Building2,
 Lock,
 Hash,
 Loader2,
 Check,
 Tag,
 Users,
} from 'lucide-react'
import { api } from '../services/api'
import { cn } from '../lib/utils'
import { useDebounce } from '../hooks/useDebounce'
import { subjectService } from '../services/subjectService'
import { masterKurikulumService } from '../services/masterKurikulumService'
import { educationUnitService } from '../services/educationUnitService'
import { getUnitJenjang } from './MasterCapaianPembelajaranPage'
import {
  HeroUiHeader, ActionDropdown, useToast, PageToolbarActions, KpiStatCard } from '../components/app'
import { Checkbox } from '../components/ui/checkbox'
import { Button } from '../components/ui/button'
import { TableRoot, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/ui/table'
import PageContainer from '../components/app/PageContainer'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import AppDataTable from '../components/app/AppDataTable'
import AppModal from '../components/app/AppModal'
import { useAuthStore } from '../stores/authStore'
import { getUserRoleLevel, ROLE_LEVELS, hasRoleLevel, isFoundationUser } from '../auth/portalResolver'
import { SmartScrollFab } from '../components/common'
import { printCleanTable, downloadPdfTable } from '../utils/printHelper'
import { downloadFileFromApi } from '../utils/exportUtils'
import {
 PrintOptionModal,
 MasterFilterSelect,
} from '../components/master-data'
import HeroUiFilterSelect from '../components/ui/HeroUiFilterSelect'
import {
 Select as HeroSelect,
 SelectTrigger as HeroSelectTrigger,
 SelectValue as HeroSelectValue,
 SelectContent as HeroSelectContent,
 SelectItem as HeroSelectItem,
} from '../components/ui/select'

const KELOMPOK_LIST = ['Pelajaran Wajib', 'Pelajaran Pendukung', 'Kekhasan SIT', 'Muatan Lokal', "Al-Qur'an/Tahfizh", 'Lainnya']
const KATEGORI_LIST = ['Wajib', 'Pilihan', 'Tahfizh/Diniyah', 'Ekstrakurikuler', 'Vokasi']

// ── 1. DEFINISI TONE WARNA KARTU KPI MODERN ──────────────────────────────────
const MODERN_CARD_TONES = {
 emerald: {
 card: 'border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433] hover:border-emerald-400 dark:border-emerald-700/50 dark:from-emerald-950/40 dark:via-teal-950/20 dark:to-slate-900',
 glow: 'bg-emerald-400/20 group-hover:bg-emerald-400/30',
 iconBox: 'bg-slate-100 border border-emerald-200/70 text-slate-700 shadow-xs dark:bg-slate-800 dark:border-emerald-800/60 dark:text-slate-300',
 tag: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
 title: 'text-emerald-700 dark:text-emerald-400',
 val: 'text-emerald-700 dark:text-emerald-300',
 sub: 'text-emerald-600/80 dark:text-emerald-400/80',
 cta: 'text-emerald-600/60 dark:text-emerald-500/60',
 },
 teal: {
 card: 'border-emerald-/70 bg-white dark:bg-[#1B2433] hover:border-emerald- dark:border-emerald-/50 dark:from-teal-950/40 dark:via-emerald-950/20 dark:to-slate-900',
 glow: 'bg-emerald-/20 group-hover:bg-emerald-/30',
 iconBox: 'bg-white dark:bg-[#1B2433] shadow-sm',
 tag: 'bg-emerald- text-emerald- dark:bg-emerald-/60 dark:text-emerald-',
 title: 'text-emerald- dark:text-emerald-',
 val: 'text-emerald- dark:text-emerald-',
 sub: 'text-emerald-/80 dark:text-emerald-/80',
 cta: 'text-emerald-/60 dark:text-emerald-/60',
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
}

function ModernKpiCard({
 icon: Icon,
 label,
 subtext,
 value,
 tag,
 tone = 'emerald',
 onClick,
}) {
 const toneMap = { emerald: 'emerald', indigo: 'indigo', blue: 'sky', sky: 'sky', amber: 'amber', rose: 'rose' }
 return (
 <KpiStatCard
 title={label}
 value={value ?? '0'}
 description={subtext}
 badge={tag}
 icon={Icon}
 variant={toneMap[tone] || 'emerald'}
 onClick={onClick}
 />
 )
}

// ── 3. KOMPONEN UTAMA HALAMAN MASTER MATA PELAJARAN ──────────────────────────
export default function MasterSubjectPage({
 embedded = false,
 hideBreadcrumb = false,
 hidePageHeader = false,
}) {
 const queryClient = useQueryClient()

 // Filter States with Debounce
 const [search, setSearch] = useState('')
 const debouncedSearch = useDebounce(search, 350)
 const [selectedUnitFilter, setSelectedUnitFilter] = useState('')
 const [selectedKurikulumFilter, setSelectedKurikulumFilter] = useState('')
 const [selectedKelompokFilter, setSelectedKelompokFilter] = useState('')
 const [selectedKategoriFilter, setSelectedKategoriFilter] = useState('')
 const [selectedJenjangFilter, setSelectedJenjangFilter] = useState('')
 const [selectedStatusFilter, setSelectedStatusFilter] = useState('')
 const [denganSampahFilter, setDenganSampahFilter] = useState('')
 const [page, setPage] = useState(1)
 const perPage = 15

 // Selection & Bulk States
 const [selectedIds, setSelectedIds] = useState([])

 // Modal States
 const [isFormModalOpen, setIsFormModalOpen] = useState(false)
 const [selectedForEdit, setSelectedForEdit] = useState(null)
 const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
 const [selectedForDetail, setSelectedForDetail] = useState(null)
 const [isImportModalOpen, setIsImportModalOpen] = useState(false)
 const [kpiModalKey, setKpiModalKey] = useState(null)
 const [isExportModalOpen, setIsExportModalOpen] = useState(false)
 const [exportFormat, setExportFormat] = useState('xlsx')
 const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
 const [deleteTarget, setDeleteTarget] = useState(null)
 const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false)
 const [importFile, setImportFile] = useState(null)
 const [overwriteExisting, setOverwriteExisting] = useState(false)
 const [duplicateModalData, setDuplicateModalData] = useState(null)
 // Toast Helper (Global)
 const toast = useToast()
 const notify = (title, message = '', type = 'success') => toast(title, message, type)

 // Form State
 const [formData, setFormData] = useState({
 unit_pendidikan_id: '',
 kurikulum_id: '',
 kode_mapel: '',
 nama_mapel: '',
 nama_singkat: '',
 kelompok_mapel: 'Pelajaran Wajib',
 kategori: 'Wajib',
 jenjang: 'SD',
 tingkat_kelas: 'All',
 jam_pelajaran: 2,
 kkm: 75,
 bobot_pengetahuan: 40,
 bobot_keterampilan: 40,
 bobot_sikap: 20,
 warna: '#0E5C44',
 ikon: 'BookOpen',
 urutan_tampil: 1,
 status: true,
 deskripsi: '',
 teacher_ids: [],
 })

 // User Auth & Role Scoping
 const user = useAuthStore((state) => state.user)
 const userRoles = useMemo(() => {
 if (!user) return []
 const rawRoles = user.roles || (user.role ? [user.role] : []) || user.role_names || []
 const list = Array.isArray(rawRoles) ? rawRoles : [rawRoles]
 return list.map((r) => (typeof r === 'string' ? r : r?.name || r?.role_name || r?.nama || ''))
 }, [user])

 const userLevel = useMemo(() => getUserRoleLevel(user), [user])
 const isFoundation = useMemo(() => isFoundationUser(user), [user])
 const canManage = useMemo(() => {
 if (!user || isFoundation) return false
 const normalizedRoles = userRoles.map((r) => String(r).toLowerCase().replace(/[\s_-]+/g, ''))
 if (normalizedRoles.some((r) => ['superadmin', 'admin'].includes(r))) return true
 const perms = Array.isArray(user.permissions) ? user.permissions : []
 return perms.some((p) =>
 ['academic.subject.create', 'academic.subject.update', 'academic.subject.delete', 'sistem.master_data'].includes(p)
 )
 }, [isFoundation, user, userRoles])

 const canViewAllUnits = useMemo(() => {
 if (!user || userRoles.length === 0) return false
 if (isFoundation || userLevel <= ROLE_LEVELS.YAYASAN) return true
 return userRoles.some((r) => /divisi[\s_-]*pendidikan|kepala[\s_-]*bidang[\s_-]*pendidikan|bidang[\s_-]*pendidikan/i.test(String(r)))
 }, [user, userRoles, userLevel, isFoundation])

 // Queries
 const { data: unitDropdown = [] } = useQuery({
 queryKey: ['education-units-dropdown-options'],
 queryFn: async () => {
 const res = await educationUnitService.getDaftar()
 return res.data || []
 },
 })

 const userUnitId = useMemo(() => {
 const candidateIds = [
 user?.unit_id,
 user?.unit_pendidikan_id,
 user?.education_unit_id,
 user?.unit?.id,
 user?.education_unit?.id,
 user?.unit_pendidikan?.id,
 user?.employee?.unit_id,
 user?.employee?.unit_pendidikan_id,
 user?.employee?.education_unit_id,
 user?.employee?.unit?.id,
 user?.employee?.education_unit?.id,
 user?.school_info?.id,
 ].filter(Boolean)

 return candidateIds.length > 0 ? String(candidateIds[0]) : null
 }, [user])

 const userUnitName = useMemo(() => {
 const candidateNames = [
 typeof user?.education_unit === 'string' ? user.education_unit : null,
 typeof user?.unit === 'string' ? user.unit : null,
 user?.unit_name,
 user?.education_unit_name,
 user?.unit_pendidikan_name,
 user?.unit?.name || user?.unit?.nama,
 user?.education_unit?.name || user?.education_unit?.nama,
 user?.employee?.unit?.name || user?.employee?.education_unit?.name,
 user?.school_info?.nama || user?.school_info?.name,
 ]
 .filter(Boolean)
 .map((s) => String(s).toLowerCase().trim())

 return candidateNames.length > 0 ? candidateNames[0] : ''
 }, [user])

 const availableUnitOptions = useMemo(() => {
 const allUnits = unitDropdown || []
 if (canViewAllUnits) return allUnits

 if (userUnitId) {
 const filtered = allUnits.filter((u) => String(u.id) === String(userUnitId))
 if (filtered.length > 0) return filtered
 }

 if (userUnitName) {
 const matched = allUnits.filter((u) => {
 const uName = String(u.name || u.nama || '').toLowerCase().trim()
 const uCode = String(u.code || u.kode || '').toLowerCase().trim()
 return (
 uName === userUnitName ||
 uCode === userUnitName ||
 userUnitName.includes(uName) ||
 uName.includes(userUnitName)
 )
 })
 if (matched.length > 0) return matched
 }

 return allUnits.length > 0 ? [allUnits[0]] : []
 }, [unitDropdown, canViewAllUnits, userUnitId, userUnitName])

 const effectiveUserUnitId = useMemo(() => {
 if (canViewAllUnits) return ''
 if (userUnitId) return String(userUnitId)
 if (availableUnitOptions.length > 0) return String(availableUnitOptions[0].id)
 return ''
 }, [canViewAllUnits, userUnitId, availableUnitOptions])

 useEffect(() => {
 if (!canViewAllUnits && effectiveUserUnitId && selectedUnitFilter !== effectiveUserUnitId) {
 setSelectedUnitFilter(effectiveUserUnitId)
 }
 }, [canViewAllUnits, effectiveUserUnitId, selectedUnitFilter])

 const selectedUnitName = useMemo(() => {
 if (!selectedUnitFilter) return ''
 const found = (unitDropdown || []).find((u) => String(u.id) === String(selectedUnitFilter))
 return found?.name ?? found?.nama ?? found?.nama_unit ?? userUnitName ?? ''
 }, [unitDropdown, selectedUnitFilter, userUnitName])

 const { data: responseData = {}, isLoading, isError, refetch } = useQuery({
 queryKey: [
 'master-subjects-list',
 page,
 perPage,
 debouncedSearch,
 selectedUnitFilter,
 selectedKurikulumFilter,
 selectedKelompokFilter,
 selectedKategoriFilter,
 selectedJenjangFilter,
 selectedStatusFilter,
 denganSampahFilter,
 canViewAllUnits,
 effectiveUserUnitId,
 ],
 queryFn: () => {
 const targetUnitId = !canViewAllUnits ? (effectiveUserUnitId || selectedUnitFilter) : selectedUnitFilter
 return subjectService.getDaftar({
 page,
 per_page: perPage,
 search: debouncedSearch,
 unit_pendidikan_id: targetUnitId || undefined,
 kurikulum_id: selectedKurikulumFilter,
 kelompok_mapel: selectedKelompokFilter,
 kategori: selectedKategoriFilter,
 jenjang: selectedJenjangFilter,
 status: selectedStatusFilter,
 dengan_sampah: denganSampahFilter,
 order_by: 'created_at',
 order_dir: 'desc',
 })
 },
 })

 const { data: kurikulumDropdown = [] } = useQuery({
 queryKey: ['kurikulum-dropdown-options'],
 queryFn: async () => {
 const res = await masterKurikulumService.getDropdown()
 return Array.isArray(res) ? res : (res?.data || [])
 },
 })

 const { data: teacherDropdown = [] } = useQuery({
 queryKey: ['subject-teacher-options'],
 queryFn: async () => {
 try {
 const res = await api.get('/employees', { params: { per_page: 250, status: 'Aktif' } })
 const payload = res?.data?.data
 if (Array.isArray(payload?.data)) return payload.data
 if (Array.isArray(payload)) return payload
 return []
 } catch {
 return []
 }
 },
 })

 // Mutations with ToastStack Feedback (Zero SweetAlert2)
 const simpanMutation = useMutation({
 mutationFn: (payload) => {
 if (selectedForEdit) {
 return subjectService.ubah({ id: selectedForEdit.id, payload })
 }
 return subjectService.tambah(payload)
 },
 onSuccess: (res) => {
 notify('Berhasil Disimpan', res?.message || 'Data mata pelajaran berhasil disimpan.', 'success')
 setIsFormModalOpen(false)
 setSelectedForEdit(null)
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 },
 onError: (err) => {
 const msg = err.response?.data?.message || 'Gagal menyimpan data mata pelajaran.'
 notify('Gagal Menyimpan', msg, 'danger')
 },
 })

 const hapusMutation = useMutation({
 mutationFn: (id) => subjectService.hapus(id),
 onSuccess: (res) => {
 notify('Berhasil Dihapus', res?.message || 'Mata pelajaran berhasil dihapus.', 'success')
 setDeleteTarget(null)
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 },
 onError: (err) => {
 notify('Gagal Menghapus', err.response?.data?.message || 'Gagal menghapus mata pelajaran.', 'danger')
 },
 })

 const pulihkanMutation = useMutation({
 mutationFn: (id) => subjectService.pulihkan(id),
 onSuccess: (res) => {
 notify('Berhasil Dipulihkan', res?.message || 'Mata pelajaran berhasil dipulihkan.', 'success')
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 },
 onError: (err) => {
 notify('Gagal Memulihkan', err.response?.data?.message || 'Gagal memulihkan mata pelajaran.', 'danger')
 },
 })

 const bulkStatusMutation = useMutation({
 mutationFn: ({ ids, status }) => subjectService.bulkStatus(ids, status),
 onSuccess: (res) => {
 notify('Status Diperbarui', res?.message || 'Status berhasil diperbarui secara massal.', 'success')
 setSelectedIds([])
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 },
 onError: (err) => {
 notify('Gagal Memperbarui', err.response?.data?.message || 'Gagal memperbarui status massal.', 'danger')
 },
 })

 const bulkDeleteMutation = useMutation({
 mutationFn: (ids) => subjectService.bulkDelete(ids),
 onSuccess: (res) => {
 notify('Hapus Massal Berhasil', res?.message || 'Data terpilih berhasil dihapus.', 'success')
 setSelectedIds([])
 setBulkDeleteConfirmOpen(false)
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 },
 onError: (err) => {
 notify('Gagal Hapus Massal', err.response?.data?.message || 'Gagal menghapus data massal.', 'danger')
 },
 })

 const items = responseData.data || []
 const meta = responseData.meta || {}
 const stats = responseData.statistik || { total: 0, aktif: 0, tidak_aktif: 0, terhapus: 0 }
 const archiveCount = Number(stats.tidak_aktif || 0) + Number(stats.terhapus || 0)

 const resolveKurikulumForUnit = (unitId) => {
 if (!unitId) {
 return canViewAllUnits ? kurikulumDropdown : []
 }
 return kurikulumDropdown.filter(
 (k) => String(k.unit_pendidikan_id) === String(unitId) || String(k.unit_id) === String(unitId)
 )
 }

 const availableKurikulumForFilter = useMemo(() => {
 return resolveKurikulumForUnit(selectedUnitFilter)
 }, [selectedUnitFilter, kurikulumDropdown, unitDropdown])

 const availableKurikulumForForm = useMemo(() => {
 const list = resolveKurikulumForUnit(formData.unit_pendidikan_id)
 if (
 selectedForEdit?.kurikulum &&
 !list.some((k) => String(k.id) === String(selectedForEdit.kurikulum.id))
 ) {
 return [selectedForEdit.kurikulum, ...list]
 }
 return list
 }, [formData.unit_pendidikan_id, kurikulumDropdown, unitDropdown, selectedForEdit])

 // Otomatis pilih kurikulum mengikuti unit pendidikan jika belum terisi
 useEffect(() => {
 if (!isFormModalOpen || !formData.unit_pendidikan_id) return
 if (!formData.kurikulum_id && availableKurikulumForForm.length > 0) {
 setFormData((prev) => ({
 ...prev,
 kurikulum_id: String(availableKurikulumForForm[0].id),
 }))
 }
 }, [isFormModalOpen, formData.unit_pendidikan_id, formData.kurikulum_id, availableKurikulumForForm])

 const { data: modalSubjectsPreviewRes, isLoading: loadingModalSubjectsPreview } = useQuery({
 queryKey: ['subject-modal-preview', formData.unit_pendidikan_id, formData.kurikulum_id],
 queryFn: () =>
 subjectService.getDropdown({
 unit_pendidikan_id: formData.unit_pendidikan_id,
 kurikulum_id: formData.kurikulum_id || undefined,
 }),
 enabled: Boolean(isFormModalOpen && formData.unit_pendidikan_id),
 })

 const modalSubjectsPreview = useMemo(() => {
 if (Array.isArray(modalSubjectsPreviewRes?.data)) return modalSubjectsPreviewRes.data
 if (Array.isArray(modalSubjectsPreviewRes)) return modalSubjectsPreviewRes
 return []
 }, [modalSubjectsPreviewRes])

 const resetFilters = () => {
 setSearch('')
 setSelectedUnitFilter(canViewAllUnits ? '' : effectiveUserUnitId)
 setSelectedKurikulumFilter('')
 setSelectedKelompokFilter('')
 setSelectedKategoriFilter('')
 setSelectedJenjangFilter('')
 setSelectedStatusFilter('')
 setDenganSampahFilter('')
 setPage(1)
 }

 // Multi select logic
 const isAllSelected = items.length > 0 && selectedIds.length === items.length
 const toggleSelectAll = () => {
 if (isAllSelected) {
 setSelectedIds([])
 } else {
 setSelectedIds(items.map((i) => i.id))
 }
 }

 const toggleSelectRow = (id) => {
 setSelectedIds((prev) =>
 prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
 )
 }

 const handleOpenFormTambah = () => {
 if (!canManage) return
 setSelectedForEdit(null)
 const defaultUnit = selectedUnitFilter || (availableUnitOptions[0]?.id || unitDropdown[0]?.id || '')
 const matchingKur = resolveKurikulumForUnit(defaultUnit)
 const defaultKur = selectedKurikulumFilter && matchingKur.some((k) => String(k.id) === String(selectedKurikulumFilter))
 ? selectedKurikulumFilter
 : (matchingKur[0]?.id || '')

 const currentUnit = (unitDropdown || []).find((u) => String(u.id) === String(defaultUnit))
 const defaultJenjang = getUnitJenjang(currentUnit) || 'SD'

 setFormData({
 unit_pendidikan_id: defaultUnit,
 kurikulum_id: defaultKur,
 kode_mapel: '',
 nama_mapel: '',
 nama_singkat: '',
 kelompok_mapel: 'Pelajaran Wajib',
 kategori: 'Wajib',
 jenjang: defaultJenjang,
 tingkat_kelas: 'All',
 jam_pelajaran: 2,
 kkm: 75,
 bobot_pengetahuan: 40,
 bobot_keterampilan: 40,
 bobot_sikap: 20,
 warna: '#0E5C44',
 ikon: 'BookOpen',
 urutan_tampil: (meta.total || items.length) + 1,
 status: true,
 deskripsi: '',
 teacher_ids: [],
 })
 setIsFormModalOpen(true)
 }

 const handleOpenFormEdit = (row) => {
 if (!canManage) return
 setSelectedForEdit(row)
 const editUnitId = row.unit_pendidikan_id || ''
 const matchedKur = resolveKurikulumForUnit(editUnitId)
 const editTeacherIds = Array.isArray(row.teacher_ids) && row.teacher_ids.length > 0
 ? row.teacher_ids.map(String)
 : Array.isArray(row.teachers) && row.teachers.length > 0
 ? row.teachers.map((t) => String(t.id))
 : (row.guru_pengampu_id ? [String(row.guru_pengampu_id)] : [])

 setFormData({
 unit_pendidikan_id: editUnitId,
 kurikulum_id: row.kurikulum_id || matchedKur[0]?.id || '',
 kode_mapel: row.kode_mapel || row.code || '',
 nama_mapel: row.nama_mapel || row.name || '',
 nama_singkat: row.nama_singkat || '',
 kelompok_mapel: row.kelompok_mapel || 'Pelajaran Wajib',
 kategori: row.kategori || 'Wajib',
 jenjang: row.jenjang || 'SD',
 tingkat_kelas: row.tingkat_kelas || 'All',
 jam_pelajaran: row.jam_pelajaran || 2,
 kkm: row.kkm || 75,
 bobot_pengetahuan: row.bobot_pengetahuan || 40,
 bobot_keterampilan: row.bobot_keterampilan || 40,
 bobot_sikap: row.bobot_sikap || 20,
 warna: row.warna || '#0E5C44',
 ikon: row.ikon || 'BookOpen',
 urutan_tampil: row.urutan_tampil || 1,
 status: row.status ?? true,
 deskripsi: row.deskripsi || row.description || '',
 teacher_ids: editTeacherIds,
 })
 setIsFormModalOpen(true)
 }

 const handleOpenDetail = (row) => {
 setSelectedForDetail(row)
 setIsDetailModalOpen(true)
 }

 const handleSubmit = (e) => {
 e.preventDefault()
 if (!formData.kode_mapel || !formData.nama_mapel) {
 notify('Peringatan', 'Kode dan Nama Mata Pelajaran wajib diisi.', 'warning')
 return
 }
 const teacherIds = Array.isArray(formData.teacher_ids) ? formData.teacher_ids : []
 simpanMutation.mutate({
 ...formData,
 teacher_ids: teacherIds,
 guru_pengampu_id: teacherIds[0] || formData.guru_pengampu_id || null,
 nama_singkat: formData.nama_singkat || null,
 tingkat_kelas: formData.tingkat_kelas || 'All',
 })
 }

 // ── Harmonized Export Execution ───────────────────────────────────────────
 const handleProcessExport = async () => {
 setIsExportModalOpen(false)
 if (exportFormat === 'pdf') {
 const rowsToPrint = Array.isArray(items) ? items : []
 downloadPdfTable({
 title: 'Laporan Master Data Mata Pelajaran',
 subtitle: 'Daftar Mata Pelajaran Sekolah Islam Terpadu',
 headers: ['NO', 'KODE MAPEL', 'NAMA MATA PELAJARAN', 'NAMA SINGKAT', 'KELOMPOK', 'KATEGORI', 'JENJANG', 'STATUS'],
 rows: rowsToPrint.map((row, i) => [
 i + 1,
 row.kode_mapel || row.code || '-',
 row.nama_mapel || row.name || row.nama || '-',
 row.nama_singkat || row.short_name || '-',
 row.kelompok_mapel || row.kelompok || '-',
 row.kategori || row.category || '-',
 row.jenjang || row.unit_pendidikan?.name || '-',
 typeof row.status === 'string' ? row.status : row.status ? 'Aktif' : 'Nonaktif',
 ]),
 filename: `laporan_master_mata_pelajaran_${new Date().toISOString().slice(0, 10)}.pdf`,
 })
 notify('Export Berhasil', 'Dokumen PDF mata pelajaran siap diunduh.', 'success')
 return
 }

 notify('Menyiapkan Ekspor', `Sedang mengunduh berkas format .${exportFormat.toUpperCase()}...`, 'info')
 const result = await downloadFileFromApi(
 '/master/subjects/export/excel',
 {
 search: debouncedSearch,
 unit_pendidikan_id: selectedUnitFilter,
 kurikulum_id: selectedKurikulumFilter,
 kelompok_mapel: selectedKelompokFilter,
 kategori: selectedKategoriFilter,
 jenjang: selectedJenjangFilter,
 status: selectedStatusFilter,
 },
 exportFormat,
 'master_mata_pelajaran'
 )
 if (result?.success) {
 notify('Ekspor Berhasil', `Data mata pelajaran berhasil diekspor ke format .${exportFormat.toUpperCase()}.`, 'success')
 }
 }

 // ── Harmonized Import Execution ───────────────────────────────────────────
 const handleImportSubmit = async (e) => {
 e.preventDefault()
 if (!importFile) {
 notify('Peringatan', 'Pilih file Excel/CSV terlebih dahulu.', 'warning')
 return
 }
 const form = new FormData()
 form.append('file', importFile)
 form.append('overwrite', overwriteExisting ? '1' : '0')

 try {
 notify('Memproses Impor', 'Sedang memproses berkas data mata pelajaran...', 'info')
 const res = await subjectService.importFile(form)
 const resData = res?.data || {}
 const duplikatCount = resData.duplikat || 0
 const diperbaruiCount = resData.diperbarui || 0
 const berhasilCount = resData.berhasil || 0
 const totalCount = resData.total || 0

 if (duplikatCount > 0 || (diperbaruiCount > 0 && overwriteExisting)) {
 const titleMsg = overwriteExisting ? 'Impor Selesai (Data Ditimpa)' : 'Pemberitahuan Data Duplikat'
 const detailMsg = overwriteExisting
 ? `${berhasilCount} baru, ${diperbaruiCount} berhasil ditimpa dari total ${totalCount} baris.`
 : `${berhasilCount} berhasil, ${duplikatCount} baris dilewati karena sudah ada.`
 notify(titleMsg, detailMsg, overwriteExisting ? 'info' : 'warning')
 } else {
 notify('Impor Berhasil', res.message || `${berhasilCount} data mata pelajaran berhasil diimpor.`, 'success')
 }

 if (Array.isArray(resData.duplicates) && resData.duplicates.length > 0) {
 setDuplicateModalData(resData)
 }

 setIsImportModalOpen(false)
 setImportFile(null)
 setOverwriteExisting(false)
 queryClient.invalidateQueries(['master-subjects-list'])
 queryClient.invalidateQueries(['master-kurikulum-list'])
 queryClient.invalidateQueries(['schedules-options'])
 queryClient.invalidateQueries(['subject-modal-preview'])
 } catch (err) {
 notify('Gagal Impor', err.response?.data?.message || 'Proses impor gagal.', 'danger')
 }
 }

 const handleDownloadTemplate = () => {
 const headers = ['kode_mapel', 'nama_mapel', 'nama_singkat', 'kelompok_mapel', 'kategori', 'jenjang', 'jam_pelajaran', 'kkm', 'bobot_pengetahuan', 'bobot_keterampilan', 'bobot_sikap']
 const sample = ['MP-SD-PAI', 'Pendidikan Agama Islam', 'PAI', 'Pelajaran Wajib', 'Wajib', 'SD', '2', '75', '40', '40', '20']
 const csvContent = [headers.join(','), sample.map((v) => `"${v}"`).join(',')].join('\n')
 const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
 const url = URL.createObjectURL(blob)
 const a = document.createElement('a')
 a.href = url
 a.download = 'Template_Import_Mata_Pelajaran.csv'
 a.click()
 URL.revokeObjectURL(url)
 notify('Template Diunduh', 'Format template CSV berhasil disimpan.', 'success')
 }

 // Canonical PageToolbarActions
 const pageActions = (
 <PageToolbarActions
 onPrint={() => setIsPrintModalOpen(true)}
 onImport={canManage ? () => setIsImportModalOpen(true) : undefined}
 onExport={(canManage || (Array.isArray(user?.permissions) && user.permissions.includes('subject.export'))) ? () => setIsExportModalOpen(true) : undefined}
 primaryAction={canManage ? {
 label: 'Tambah Mapel',
 icon: Plus,
 onClick: handleOpenFormTambah,
 } : null}
 />
 )

 const filtersAreActive = Boolean(
 search ||
 (canViewAllUnits && selectedUnitFilter) ||
 selectedKurikulumFilter ||
 selectedKelompokFilter ||
 selectedKategoriFilter ||
 selectedJenjangFilter ||
 selectedStatusFilter ||
 denganSampahFilter
 )

  // Master Subject Datatable Columns (Canonical 5-column Benchmark)
  const subjectColumns = useMemo(() => [
    {
      key: 'name',
      label: 'Identitas Mapel',
      sortable: true,
      className: 'w-[32%]',
      render: (row) => {
        const subjectName = row.nama_mapel || row.name || 'Mata pelajaran'
        const subjectColor = row.warna || '#059669'
        return (
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs border text-white font-bold"
              style={{
                backgroundColor: subjectColor,
                borderColor: `${subjectColor}44`,
              }}
            >
              <BookOpen className="h-4 w-4 text-white" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-black leading-snug text-slate-900 dark:text-white" title={subjectName}>
                {subjectName}
              </p>
              <p className="truncate font-mono text-[10px] font-bold text-slate-400 mt-0.5">
                {row.kode_mapel || row.code} {row.nama_singkat ? `(${row.nama_singkat})` : ''}
              </p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'kurikulum',
      label: 'Kurikulum & Unit',
      sortable: true,
      className: 'w-[24%]',
      render: (row) => (
        <div>
          <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
            {row.kurikulum?.nama_kurikulum || 'Kurikulum Terpadu'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
            <Building className="size-3 text-slate-400 shrink-0" />
            <span className="truncate">{row.unit_pendidikan?.name || 'Semua Unit'}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'klasifikasi',
      label: 'Klasifikasi & Beban',
      sortable: true,
      className: 'w-[24%]',
      render: (row) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300 border border-emerald-200/80 dark:border-emerald-800/60">
              {row.kelompok_mapel || 'Wajib'}
            </span>
            <span className="inline-block rounded-md bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-extrabold text-[#059669] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {row.kategori || 'Wajib'}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/70 dark:bg-emerald-950/80 px-1.5 py-0.5 text-[9px] font-black text-emerald-900 dark:text-emerald-200">
            <Clock3 className="size-2.5 text-emerald-700 dark:text-emerald-400" />
            {row.jam_pelajaran || 2} JP · KKM {row.kkm || 75}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      className: 'w-[12%] text-center',
      render: (row) => (
        <span
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-black border ${
            row.status
              ? 'bg-emerald-50 text-[#0E5C44] border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80'
              : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80'
          }`}
        >
          <span className={`size-1.5 rounded-full shrink-0 ${row.status ? 'bg-emerald-500' : 'bg-rose-500'}`} />
          <span>{row.status ? 'Aktif' : 'Nonaktif'}</span>
        </span>
      ),
    },
  ], [])

 return (
 <PageContainer maxW="7xl">

 {/* Print Option Modal */}
 <PrintOptionModal
 isOpen={isPrintModalOpen}
 onClose={() => setIsPrintModalOpen(false)}
 title="Mata Pelajaran"
 onPrint={() => {
 const rowsToPrint = Array.isArray(items) ? items : []
 printCleanTable({
 title: 'Laporan Master Data Mata Pelajaran',
 subtitle: 'Daftar Mata Pelajaran Sekolah Islam Terpadu',
 headers: ['NO', 'KODE MAPEL', 'NAMA MATA PELAJARAN', 'NAMA SINGKAT', 'KELOMPOK', 'KATEGORI', 'JENJANG', 'STATUS'],
 rows: rowsToPrint.map((row, i) => [
 i + 1,
 row.kode_mapel || row.code || '-',
 row.nama_mapel || row.name || row.nama || '-',
 row.nama_singkat || row.short_name || '-',
 row.kelompok_mapel || row.kelompok || '-',
 row.kategori || row.category || '-',
 row.jenjang || row.unit_pendidikan?.name || '-',
 typeof row.status === 'string' ? row.status : row.status ? 'Aktif' : 'Nonaktif',
 ]),
 })
 }}
 onDownload={handleProcessExport}
 onDownloadPdf={handleProcessExport}
 />

 {/* Breadcrumb Navigation */}
 {!(embedded || hideBreadcrumb) && (
 <div className="print:hidden mb-4">
 <AppBreadcrumb
 items={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Master Data' }, { label: 'Mata Pelajaran' }]}
 />
 </div>
 )}

 {/* ── MODERN VIVID HERO HEADER CARD ────────────────────────────────────── */}
 {!hidePageHeader && !embedded && (
        <HeroUiHeader
          title="Master Mata Pelajaran"
          subtitle="Kelola referensi mata pelajaran, alokasi jam pelajaran, KKM, dan bobot penilaian rapor untuk seluruh kurikulum sekolah."
          icon={BookOpen}
          roleTag="Kurikulum & Akademik"
          badge="Kurikulum Terpadu"
          className="mb-6"
        />
      )}

 {/* ── Unit Performance & KPI Scope Bar (Hero UI Component) ── */}
 <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/20 dark:bg-emerald-950/20 p-4 sm:p-5 mb-6 shadow-sm">
 <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
 <div className="flex items-center gap-3">
 <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 border border-emerald-200/70 text-slate-700 dark:bg-slate-800 dark:border-emerald-800/60 dark:text-slate-300 shadow-md shadow-sm shrink-0 border-2 border-emerald-300/40">
 <Building2 className="size-5" />
 </div>
 <div>
 <p className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
 Cakupan Data & KPI Mata Pelajaran
 <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200/60">
 {canViewAllUnits ? (selectedUnitName ? `Unit: ${selectedUnitName}` : 'Semua Unit') : 'Unit Terkunci'}
 </span>
 </p>
 <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
 {canViewAllUnits
 ? 'Pilih unit pendidikan untuk melihat total mata pelajaran & KPI unit spesifik, atau pilih "Semua Unit" untuk melihat seluruh unit.'
 : `Menampilkan total mata pelajaran, keaktifan kurikulum, dan KPI khusus untuk unit ${selectedUnitName || userUnitName || 'sekolah Anda'}.`}
 </p>
 </div>
 </div>

 <div className="flex items-center gap-2.5 w-full sm:w-auto">
 {canViewAllUnits ? (
 <div className="relative min-w-[260px] sm:w-72">
 <HeroSelect
 value={selectedUnitFilter || ''}
 onChange={(val) => {
 setSelectedUnitFilter(String(val || ''))
 setPage(1)
 }}
 >
 <HeroSelectTrigger className="w-full h-9 rounded-xl border-2 border-emerald-300/80 bg-white px-3.5 text-xs font-bold text-slate-800 shadow-2xs transition-all hover:border-emerald-500 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-emerald-800/80 dark:bg-slate-900 dark:text-slate-100">
 <HeroSelectValue placeholder="Semua Unit" />
 </HeroSelectTrigger>
 <HeroSelectContent className="z-50 max-h-72 overflow-y-auto bg-white dark:bg-[#1B2433] border border-emerald-200 dark:border-emerald-800/80 rounded-xl shadow-2xl p-1.5 animate-in fade-in zoom-in-95">
 <HeroSelectItem id="" className="text-xs font-bold py-2 text-emerald-700 dark:text-emerald-400">
 Semua Unit
 </HeroSelectItem>
 {availableUnitOptions.map((u, idx) => {
 const val = String(u.id ?? u.unit_id ?? `unit-${idx}`)
 const label = u.name ?? u.nama ?? u.nama_unit ?? val
 return (
 <HeroSelectItem
 key={`kpi-unit-${val}-${idx}`}
 id={val}
 className="text-xs font-semibold py-2"
 >
 {label}
 </HeroSelectItem>
 )
 })}
 </HeroSelectContent>
 </HeroSelect>
 </div>
 ) : (
 <div className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-300/80 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-emerald-900 shadow-2xs dark:border-emerald-800/80 dark:bg-emerald-950/40 dark:text-emerald-200">
 <Lock className="size-4 text-emerald-600 dark:text-emerald-400" />
 <span>Unit: {selectedUnitName || userUnitName || user?.unit?.name || user?.unit_name || user?.employee?.unit?.name || user?.metadata?.unit_name || 'Unit Terkunci'}</span>
 </div>
 )}

 {canViewAllUnits && selectedUnitFilter && (
 <button
 type="button"
 onClick={() => {
 setSelectedUnitFilter('')
 setPage(1)
 }}
 title="Reset Filter Unit ke Semua Unit"
 className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-emerald-200/80 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
 >
 <X className="size-4" />
 </button>
 )}
 </div>
 </div>
 </div>

 {/* ── MODERN MULTI-TONE KPI CARDS ──────────────────────────────────────── */}
 <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
 <ModernKpiCard
 icon={BookOpen}
 label="Total Mata Pelajaran"
 value={Number(stats.total || 0).toLocaleString('id-ID')}
 subtext="Terdaftar di seluruh kurikulum"
 tone="emerald"
 onClick={() => setKpiModalKey('total')}
 />
 <ModernKpiCard
 icon={CheckCircle2}
 label="Mata Pelajaran Aktif"
 value={Number(stats.aktif || 0).toLocaleString('id-ID')}
 subtext="Siap digunakan dalam pembelajaran"
 tag="Aktif"
 tone="teal"
 onClick={() => setKpiModalKey('aktif')}
 />
 <ModernKpiCard
 icon={Archive}
 label="Arsip / Nonaktif"
 value={Number(archiveCount || 0).toLocaleString('id-ID')}
 subtext="Nonaktif atau dalam arsip"
 tone="amber"
 onClick={() => setKpiModalKey('archive')}
 />
 </div>

 {/* ── CANONICAL APPDATATABLE EMERALD OUTER CONTAINER ───────────────────── */}
 <div id="tabel-mata-pelajaran" className="scroll-mt-6">
 <AppDataTable
 title="Daftar Mata Pelajaran"
 icon={BookOpen}
 iconClassName="bg-slate-100 border border-emerald-200/70 text-slate-700 dark:bg-slate-800 dark:border-emerald-800/60 dark:text-slate-300 border-2 border-emerald-300/40 shadow-sm"
 description="Data mata pelajaran sesuai filter dan kewenangan pengguna."
 countLabel={`${Number(meta.total ?? stats.total ?? 0).toLocaleString('id-ID')} mapel`}
 actions={pageActions}
 search={search}
 onSearchChange={(value) => {
 setSearch(value)
 setPage(1)
 }}
 searchPlaceholder="Cari nama atau kode mata pelajaran..."
 filters={
 <>
 <HeroUiFilterSelect
 value={selectedUnitFilter}
 onChange={(unitId) => {
 const matchingKurikulum = resolveKurikulumForUnit(unitId)
 setSelectedUnitFilter(unitId)
 if (!matchingKurikulum.some((item) => String(item.id) === String(selectedKurikulumFilter))) setSelectedKurikulumFilter('')
 setPage(1)
 }}
 options={[
 ...(canViewAllUnits ? [{ value: '', label: 'Semua Unit' }] : []),
 ...availableUnitOptions.map((unit) => ({ value: String(unit.id), label: unit.name })),
 ]}
 disabled={!canViewAllUnits && availableUnitOptions.length <= 1}
 placeholder="Semua Unit"
 icon={Building2}
 ariaLabel="Filter unit pendidikan"
 size="sm"
 searchable
 className="w-full sm:w-auto min-w-[150px]"
 />

 <HeroUiFilterSelect
 value={selectedKurikulumFilter}
 onChange={(val) => { setSelectedKurikulumFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Semua Kurikulum' },
 ...availableKurikulumForFilter.map((kurikulum) => ({ value: String(kurikulum.id), label: kurikulum.nama_kurikulum })),
 ]}
 placeholder="Semua Kurikulum"
 icon={Layers}
 ariaLabel="Filter kurikulum"
 size="sm"
 searchable
 className="w-full sm:w-auto min-w-[160px]"
 />

 <HeroUiFilterSelect
 value={selectedKelompokFilter}
 onChange={(val) => { setSelectedKelompokFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Semua Kelompok' },
 ...KELOMPOK_LIST.map((kelompok) => ({ value: kelompok, label: kelompok })),
 ]}
 placeholder="Semua Kelompok"
 icon={Tag}
 ariaLabel="Filter kelompok mata pelajaran"
 size="sm"
 className="w-full sm:w-auto min-w-[140px]"
 />

 <HeroUiFilterSelect
 value={selectedKategoriFilter}
 onChange={(val) => { setSelectedKategoriFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Semua Kategori' },
 ...KATEGORI_LIST.map((kategori) => ({ value: kategori, label: kategori })),
 ]}
 placeholder="Semua Kategori"
 icon={BookOpen}
 ariaLabel="Filter kategori mata pelajaran"
 size="sm"
 className="w-full sm:w-auto min-w-[140px]"
 />

 <HeroUiFilterSelect
 value={selectedJenjangFilter}
 onChange={(val) => { setSelectedJenjangFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Semua Jenjang' },
 ...['PAUD', 'TK', 'SD', 'SMP', 'SMA', 'SMK'].map((jenjang) => ({ value: jenjang, label: jenjang })),
 ]}
 placeholder="Semua Jenjang"
 icon={GraduationCap}
 ariaLabel="Filter jenjang mata pelajaran"
 size="sm"
 className="w-full sm:w-auto min-w-[130px]"
 />

 <HeroUiFilterSelect
 value={selectedStatusFilter}
 onChange={(val) => { setSelectedStatusFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Semua Status' },
 { value: 'aktif', label: 'Aktif' },
 { value: 'tidak_aktif', label: 'Nonaktif' },
 ]}
 placeholder="Semua Status"
 icon={CheckCircle2}
 ariaLabel="Filter status mata pelajaran"
 size="sm"
 className="w-full sm:w-auto min-w-[130px]"
 />

 <HeroUiFilterSelect
 value={denganSampahFilter}
 onChange={(val) => { setDenganSampahFilter(val); setPage(1) }}
 options={[
 { value: '', label: 'Data Aktif' },
 { value: '1', label: 'Termasuk Arsip' },
 ]}
 placeholder="Data Aktif"
 icon={Archive}
 ariaLabel="Filter cakupan data"
 size="sm"
 className="w-full sm:w-auto min-w-[140px]"
 />
 </>
 }
 onResetFilters={resetFilters}
 hasActiveFilters={filtersAreActive}
 isLoading={isLoading}
 isError={isError}
 errorTitle="Data mata pelajaran gagal dimuat"
 errorMessage="Periksa koneksi jaringan atau coba muat ulang data kembali."
 onRetry={refetch}
 isEmpty={!isLoading && !isError && items.length === 0}
 emptyTitle="Mata pelajaran tidak ditemukan"
 emptyDescription="Ubah kata kunci pencarian atau sesuaikan opsi filter aktif Anda."
 page={page}
 totalPages={meta.last_page ?? 1}
 totalItems={meta.total ?? stats.total ?? items.length}
 itemsPerPage={perPage}
 onPageChange={setPage}
 meta={meta}
 serverControlled
          columns={subjectColumns}
          data={items}
          actionColumnLabel=""
          onView={(row) => handleOpenDetail(row)}
          onEdit={canManage ? (row) => handleOpenFormEdit(row) : undefined}
          onDelete={canManage ? (row) => setDeleteTarget(row) : undefined}
 />
 </div>

      {/* ── HARMONIZED FORM MODAL (CREATE / EDIT) ─────────────────────────────── */}
      <AppModal
        isOpen={isFormModalOpen}
        onClose={() => {
          if (!simpanMutation.isPending) {
            setIsFormModalOpen(false)
            setSelectedForEdit(null)
          }
        }}
        title={selectedForEdit ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran Baru'}
        badge={selectedForEdit ? 'Perbarui' : 'Data Baru'}
        description="Lengkapi referensi kurikulum, klasifikasi, alokasi JP, dan parameter penilaian rapor."
        icon={BookOpen}
        maxWidth="max-w-2xl"
        disableBackdropClose={simpanMutation.isPending}
        hideCloseButton={simpanMutation.isPending}
        footer={
          <>
            <button
              type="button"
              disabled={simpanMutation.isPending}
              onClick={() => setIsFormModalOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700 disabled:opacity-50"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              form="subject-form"
              disabled={simpanMutation.isPending}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              {simpanMutation.isPending ? (
                <Loader2 className="size-4 animate-spin text-white" />
              ) : (
                <Save className="size-4 text-white" strokeWidth={2.25} />
              )}
              <span>{simpanMutation.isPending ? 'Menyimpan...' : 'Simpan Data'}</span>
            </button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Unit Pendidikan */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Unit Pendidikan <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.unit_pendidikan_id}
 onChange={(newUnitId) => {
 const matchingKur = resolveKurikulumForUnit(newUnitId)
 const currentUnit = (unitDropdown || []).find((u) => String(u.id) === String(newUnitId))
 const jenjang = getUnitJenjang(currentUnit)
 const isStillValid = matchingKur.some((k) => String(k.id) === String(formData.kurikulum_id))
 setFormData({
 ...formData,
 unit_pendidikan_id: newUnitId,
 kurikulum_id: isStillValid ? formData.kurikulum_id : (matchingKur[0]?.id || ''),
 jenjang: jenjang || formData.jenjang,
 })
 }}
 options={[
 { value: '', label: 'Pilih Unit Pendidikan' },
 ...unitDropdown.map((u) => ({ value: String(u.id), label: u.name })),
 ]}
 placeholder="Pilih Unit Pendidikan"
 icon={Building}
 ariaLabel="Pilih unit pendidikan"
 searchable
 className="w-full"
 />
 </div>

 {/* Kurikulum */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Kurikulum <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.kurikulum_id}
 onChange={(val) => setFormData({ ...formData, kurikulum_id: val })}
 options={[
 { value: '', label: 'Pilih Kurikulum' },
 ...availableKurikulumForForm.map((k) => ({
 value: String(k.id),
 label: `${k.nama_kurikulum} ${k.jenjang ? `(${k.jenjang})` : ''}`,
 })),
 ]}
 placeholder="Pilih Kurikulum"
 icon={Layers}
 ariaLabel="Pilih kurikulum"
 searchable
 className="w-full"
 />
 </div>

 {/* Rincian Mata Pelajaran Terdaftar pada Unit & Kurikulum Terpilih */}
 <div className="sm:col-span-2 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/30 dark:bg-slate-900/50 p-3.5 space-y-2.5">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div className="flex items-center gap-2">
 <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-600 text-white">
 <BookOpen className="size-3.5" />
 </span>
 <div>
 <p className="text-xs font-black text-slate-800 dark:text-slate-100">
 Rincian Mata Pelajaran di Kurikulum Ini
 </p>
 <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
 Mapel baru yang disimpan akan langsung ditambahkan ke unit &amp; kurikulum terpilih.
 </p>
 </div>
 </div>
 <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
 {modalSubjectsPreview.length} Mapel
 </span>
 </div>

 {!formData.unit_pendidikan_id ? (
 <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 py-1">
 Pilih Unit Pendidikan terlebih dahulu untuk melihat rincian mata pelajaran yang sudah terdaftar.
 </p>
 ) : loadingModalSubjectsPreview ? (
 <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 py-2">
 <Loader2 className="size-3.5 animate-spin" />
 <span>Memuat rincian mata pelajaran...</span>
 </div>
 ) : modalSubjectsPreview.length === 0 ? (
 <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 py-1">
 Belum ada mata pelajaran pada unit &amp; kurikulum ini. Mapel baru yang Anda simpan akan langsung masuk ke kurikulum ini.
 </p>
 ) : (
 <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
 {modalSubjectsPreview.map((subj) => (
 <div
 key={subj.id}
 className="rounded-xl border border-[#b6f6d9] dark:border-emerald-700/70 bg-white dark:bg-slate-900 px-3 py-2 flex items-center justify-between gap-2"
 >
 <div className="min-w-0">
 <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
 {subj.nama_mapel || subj.name}
 </p>
 <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 truncate">
 <span className="font-mono text-emerald-700 dark:text-emerald-300">{subj.kode_mapel || subj.code}</span>
 {subj.kelompok_mapel ? ` • ${subj.kelompok_mapel}` : ''}
 </p>
 </div>
 {subj.kategori && (
 <span className="shrink-0 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold">
 {subj.kategori}
 </span>
 )}
 </div>
 ))}
 </div>
 )}
 </div>

 {/* Kode Mapel */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Kode Mapel <span className="text-rose-500">*</span>
 </label>
 <div className="relative">
 <Hash className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
 <input
 type="text"
 value={formData.kode_mapel}
 onChange={(e) => setFormData({ ...formData, kode_mapel: e.target.value })}
 required
 placeholder="Contoh: MP-SD-PAI"
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>
 </div>

 {/* Nama Mapel */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Nama Mapel <span className="text-rose-500">*</span>
 </label>
 <div className="relative">
 <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
 <input
 type="text"
 value={formData.nama_mapel}
 onChange={(e) => setFormData({ ...formData, nama_mapel: e.target.value })}
 required
 placeholder="Contoh: Pendidikan Agama Islam"
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>
 </div>

 {/* Nama Singkat */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Nama Singkat / Singkatan
 </label>
 <div className="relative">
 <Tag className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
 <input
 type="text"
 value={formData.nama_singkat}
 onChange={(e) => setFormData({ ...formData, nama_singkat: e.target.value })}
 placeholder="Contoh: PAI"
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>
 </div>

 {/* Kelompok Mapel */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Kelompok Mapel
 </label>
 <HeroUiFilterSelect
 value={formData.kelompok_mapel}
 onChange={(val) => setFormData({ ...formData, kelompok_mapel: val })}
 options={KELOMPOK_LIST.map((k) => ({ value: k, label: k }))}
 placeholder="Pilih Kelompok Mapel"
 icon={Tag}
 ariaLabel="Pilih kelompok mapel"
 className="w-full"
 />
 </div>

 {/* Kategori */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Kategori
 </label>
 <HeroUiFilterSelect
 value={formData.kategori}
 onChange={(val) => setFormData({ ...formData, kategori: val })}
 options={KATEGORI_LIST.map((k) => ({ value: k, label: k }))}
 placeholder="Pilih Kategori"
 icon={BookOpen}
 ariaLabel="Pilih kategori"
 className="w-full"
 />
 </div>

 {/* Jenjang */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Jenjang
 </label>
 <HeroUiFilterSelect
 value={formData.jenjang}
 onChange={(val) => setFormData({ ...formData, jenjang: val })}
 options={['PAUD', 'TK', 'SD', 'SMP', 'SMA', 'SMK'].map((j) => ({ value: j, label: j }))}
 placeholder="Pilih Jenjang"
 icon={GraduationCap}
 ariaLabel="Pilih jenjang"
 className="w-full"
 />
 </div>

 {/* Alokasi JP per Minggu */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Alokasi JP per Minggu
 </label>
 <div className="relative">
 <Clock3 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
 <input
 type="number"
 min="1"
 max="20"
 value={formData.jam_pelajaran}
 onChange={(e) => setFormData({ ...formData, jam_pelajaran: parseInt(e.target.value) || 0 })}
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>
 </div>

 {/* KKM Minimum */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 KKM Minimum
 </label>
 <div className="relative">
 <Target className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
 <input
 type="number"
 step="0.01"
 min="0"
 max="100"
 value={formData.kkm}
 onChange={(e) => setFormData({ ...formData, kkm: parseFloat(e.target.value) || 0 })}
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>
 </div>

 {/* Bobot Pengetahuan */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Bobot Pengetahuan (%)
 </label>
 <input
 type="number"
 min="0"
 max="100"
 value={formData.bobot_pengetahuan}
 onChange={(e) => setFormData({ ...formData, bobot_pengetahuan: parseInt(e.target.value) || 0 })}
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>

 {/* Bobot Keterampilan */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Bobot Keterampilan (%)
 </label>
 <input
 type="number"
 min="0"
 max="100"
 value={formData.bobot_keterampilan}
 onChange={(e) => setFormData({ ...formData, bobot_keterampilan: parseInt(e.target.value) || 0 })}
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>

 {/* Bobot Sikap */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Bobot Sikap (%)
 </label>
 <input
 type="number"
 min="0"
 max="100"
 value={formData.bobot_sikap}
 onChange={(e) => setFormData({ ...formData, bobot_sikap: parseInt(e.target.value) || 0 })}
 className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all"
 />
 </div>

 {/* Warna Badge / Identitas */}
 <div>
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Warna Identitas Mapel
 </label>
 <div className="flex items-center gap-3">
 <input
 type="color"
 value={formData.warna}
 onChange={(e) => setFormData({ ...formData, warna: e.target.value })}
 className="size-10 rounded-xl cursor-pointer border border-emerald-200/80 dark:border-emerald-800/60 p-0.5 bg-white"
 />
 <input
 type="text"
 value={formData.warna}
 onChange={(e) => setFormData({ ...formData, warna: e.target.value })}
 className="flex-1 rounded-xl border-2 border-[#b6f6d9] bg-slate-50/50 px-3.5 py-2.5 text-xs font-mono font-bold text-slate-800 focus:border-[#0E5C44] focus:bg-white focus:outline-none dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-100"
 />
 </div>
 </div>
 </div>

 {/* ── TIM GURU PENGAMPU (MULTI-GURU / SUBJECT_TEACHERS) ────────── */}
 <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/30 dark:bg-slate-900/50 p-3.5 space-y-2.5">
 <div className="flex items-center justify-between gap-2">
 <div className="flex items-center gap-2">
 <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-600 text-white">
 <Users className="size-3.5" />
 </span>
 <div>
 <label className="block text-xs font-black text-slate-800 dark:text-slate-100">
 Tim Guru Pengampu (Opsional, Bisa Lebih dari 1)
 </label>
 <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
 Guru yang dipilih di sini akan diprioritaskan saat menyusun jadwal pelajaran mapel ini.
 </p>
 </div>
 </div>
 <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
 {(formData.teacher_ids || []).length} Guru
 </span>
 </div>

 <HeroUiFilterSelect
 ariaLabel="Tambah guru pengampu mata pelajaran"
 value=""
 onChange={(val) => {
 if (!val) return
 const idStr = String(val)
 setFormData((prev) => {
 const current = (prev.teacher_ids || []).map(String)
 if (current.includes(idStr)) return prev
 return { ...prev, teacher_ids: [...current, idStr] }
 })
 }}
 options={teacherDropdown
 .filter((t) => {
 const matchesUnit = !formData.unit_pendidikan_id || !t.unit_id || String(t.unit_id) === String(formData.unit_pendidikan_id)
 const notSelected = !(formData.teacher_ids || []).map(String).includes(String(t.id))
 return matchesUnit && notSelected
 })
 .map((t) => ({
 value: String(t.id),
 label: t.nama_lengkap || t.name || 'Guru',
 subtext: t.niy ? `NIY: ${t.niy}` : undefined,
 }))}
 placeholder="+ Tambah Guru Pengampu..."
 icon={Users}
 searchable
 className="w-full"
 popoverWidth="w-full"
 />

 {(formData.teacher_ids || []).length > 0 && (
 <div className="flex flex-wrap gap-2 pt-1">
 {formData.teacher_ids.map((tid, idx) => {
 const tObj =
 teacherDropdown.find((t) => String(t.id) === String(tid)) ||
 (selectedForEdit?.teachers || []).find((t) => String(t.id) === String(tid))
 return (
 <span
 key={tid}
 className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-bold text-emerald-950 dark:text-emerald-100 shadow-2xs"
 >
 <span>{tObj?.nama_lengkap || tObj?.name || 'Guru'}</span>
 {idx === 0 && (
 <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-black uppercase">
 Utama
 </span>
 )}
 <button
 type="button"
 onClick={() =>
 setFormData((prev) => ({
 ...prev,
 teacher_ids: (prev.teacher_ids || []).map(String).filter((id) => id !== String(tid)),
 }))
 }
 className="ml-0.5 rounded-md p-0.5 text-slate-500 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 transition cursor-pointer"
 title="Hapus guru dari tim pengampu"
 >
 <X className="size-3.5" />
 </button>
 </span>
 )
 })}
 </div>
 )}
 </div>

 {/* ── INTERACTIVE OPERATIONAL STATUS TOGGLE CARD ─────────────── */}
 <div className="pt-2">
 <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
 Status Keaktifan Mapel
 </label>
 <div
 onClick={() => setFormData({ ...formData, status: !formData.status })}
 className={cn(
 'flex items-center justify-between p-4 rounded-xl border-2 transition-all cursor-pointer select-none',
 formData.status
 ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 shadow-xs dark:border-emerald-700/80'
 : 'border-[#b6f6d9] bg-slate-50/80 dark:border-emerald-700/80 dark:bg-slate-900/60'
 )}
 >
 <div className="flex items-center gap-3.5">
 <div
 className={cn(
 'flex size-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-all',
 formData.status
 ? 'bg-emerald-600 text-white shadow-emerald-600/20'
 : 'bg-slate-400 dark:bg-slate-700 text-white shadow-slate-400/20'
 )}
 >
 {formData.status ? (
 <ShieldCheck className="size-5.5" strokeWidth={2.3} />
 ) : (
 <Power className="size-5.5" strokeWidth={2.3} />
 )}
 </div>
 <div>
 <div className="flex items-center gap-2">
 <h4 className="text-xs font-black text-slate-900 dark:text-white">
 {formData.status ? 'Mata Pelajaran Aktif' : 'Mata Pelajaran Nonaktif'}
 </h4>
 <span
 className={cn(
 'inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[10px] font-bold border',
 formData.status
 ? 'bg-emerald-100 text-emerald-800 border-emerald-300/60 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
 : 'bg-slate-200 text-slate-700 border-emerald-300 dark:bg-sky-950/60 dark:text-sky-300 dark:border-emerald-800/60'
 )}
 >
 <Sparkles className="size-2.5" />
 {formData.status ? 'Aktif' : 'Arsip'}
 </span>
 </div>
 <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
 {formData.status
 ? 'Mata pelajaran ini aktif digunakan dalam penyusunan jadwal, KBM, dan rapor.'
 : 'Mata pelajaran tidak akan muncul pada pilihan jadwal baru dan nonaktif.'}
 </p>
 </div>
 </div>

 {/* Tactile Switch Button */}
 <div
 className={cn(
 'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out',
 formData.status ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-300 dark:bg-slate-700'
 )}
 >
 <span
 className={cn(
 'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out',
 formData.status ? 'translate-x-5' : 'translate-x-0'
 )}
 />
 </div>
 </div>
 </div>
        </form>
      </AppModal>

      {/* ── HARMONIZED DETAIL MODAL ──────────────────────────────────────────── */}
      <AppModal
        isOpen={Boolean(isDetailModalOpen && selectedForDetail)}
        onClose={() => setIsDetailModalOpen(false)}
        title={selectedForDetail?.nama_mapel || selectedForDetail?.name}
        badge="Detail Mapel"
        description={selectedForDetail?.kode_mapel || selectedForDetail?.code}
        icon={BookOpen}
        maxWidth="max-w-2xl"
        bodyClassName="space-y-3.5 text-xs"
        footer={
          <div className="flex w-full justify-end">
            <button
              type="button"
              onClick={() => setIsDetailModalOpen(false)}
              className="h-9.5 px-5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Tutup</span>
            </button>
          </div>
        }
      >
        {selectedForDetail && (
          <>
 {/* Identity Box */}
 <div className="space-y-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-slate-50/70 p-4 dark:bg-slate-900/40">
 <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2 dark:border-emerald-800/60">
 <span className="font-bold text-slate-500">Kode & Singkatan</span>
 <span className="font-mono font-extrabold text-slate-800 dark:text-slate-100">
 {selectedForDetail.kode_mapel || selectedForDetail.code} {selectedForDetail.nama_singkat ? `(${selectedForDetail.nama_singkat})` : ''}
 </span>
 </div>
 <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2 dark:border-emerald-800/60">
 <span className="font-bold text-slate-500">Kurikulum</span>
 <span className="font-bold text-emerald-800 dark:text-emerald-300">
 {selectedForDetail.kurikulum?.nama_kurikulum || 'Kurikulum Terpadu'}
 </span>
 </div>
 <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2 dark:border-emerald-800/60">
 <span className="font-bold text-slate-500">Unit Pendidikan</span>
 <span className="font-bold text-slate-800 dark:text-slate-100">
 {selectedForDetail.unit_pendidikan?.name || 'Semua Unit'}
 </span>
 </div>
 <div className="flex items-center justify-between">
 <span className="font-bold text-slate-500">Klasifikasi</span>
 <span className="font-bold text-slate-700 dark:text-slate-300">
 {selectedForDetail.kelompok_mapel || 'Pelajaran Wajib'} · {selectedForDetail.kategori || 'Wajib'}
 </span>
 </div>
 </div>

 {/* JP & KKM Metrics */}
 <div className="grid grid-cols-2 gap-3">
 <div className="flex items-center gap-3 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/70 p-3.5 dark:bg-emerald-950/40">
 <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs shrink-0">
 <Clock3 className="size-5" />
 </div>
 <div>
 <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">Alokasi Waktu</p>
 <p className="text-sm font-black text-emerald-900 dark:text-emerald-200">{selectedForDetail.jam_pelajaran || 2} JP / Minggu</p>
 </div>
 </div>
 <div className="flex items-center gap-3 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/70 p-3.5 dark:bg-emerald-950/40">
 <div className="flex size-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-xs shrink-0">
 <Target className="size-5" />
 </div>
 <div>
 <p className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">KKM Minimum</p>
 <p className="text-sm font-black text-emerald-900 dark:text-emerald-200">{selectedForDetail.kkm || 75}</p>
 </div>
 </div>
 </div>

 {/* Bobot Penilaian */}
 <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-slate-50/70 p-4 dark:bg-slate-900/40">
 <p className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
 <ChartNoAxesColumn className="size-3.5 text-emerald-700 dark:text-emerald-400" />
 Bobot Penilaian Rapor
 </p>
 <div className="grid grid-cols-3 gap-2 text-center">
 <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60">
 <span className="block text-[10px] text-slate-400 font-bold">Pengetahuan</span>
 <strong className="text-xs font-black text-slate-800 dark:text-slate-100">{selectedForDetail.bobot_pengetahuan || 40}%</strong>
 </div>
 <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60">
 <span className="block text-[10px] text-slate-400 font-bold">Keterampilan</span>
 <strong className="text-xs font-black text-slate-800 dark:text-slate-100">{selectedForDetail.bobot_keterampilan || 40}%</strong>
 </div>
 <div className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-800/60">
 <span className="block text-[10px] text-slate-400 font-bold">Sikap</span>
 <strong className="text-xs font-black text-slate-800 dark:text-slate-100">{selectedForDetail.bobot_sikap || 20}%</strong>
 </div>
 </div>
 </div>
          </>
        )}
      </AppModal>

      {/* ── HARMONIZED EXPORT MODAL ──────────────────────────────────────────── */}
      <AppModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Export Mata Pelajaran"
        badge="Unduh"
        description="Pilih format berkas untuk mengekspor data mata pelajaran"
        icon={Download}
        maxWidth="max-w-lg"
        bodyClassName="space-y-2.5 text-sm text-slate-700 dark:text-slate-200"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsExportModalOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="button"
              onClick={handleProcessExport}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20"
            >
              <Download className="size-4 text-white" strokeWidth={2.25} />
              <span>Unduh Berkas</span>
            </button>
          </>
        }
      >
 {[
 { value: 'xlsx', label: 'Excel (.xlsx)', desc: 'Format Microsoft Excel Modern (Disarankan)' },
 { value: 'xls', label: 'Excel Legacy (.xls)', desc: 'Format Microsoft Excel Standard 97-2003' },
 { value: 'csv', label: 'CSV (.csv)', desc: 'Format Comma-Separated Values universal' },
 { value: 'pdf', label: 'PDF (.pdf)', desc: 'Format Cetak Dokumen Resmi' },
 ].map((opt) => (
 <label
 key={opt.value}
 className={cn(
 'flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition-all',
 exportFormat === opt.value
 ? 'border-emerald-500 bg-emerald-50/70 shadow-xs ring-2 ring-emerald-500/20 dark:border-emerald-600 dark:bg-emerald-950/40'
 : 'border-[#b6f6d9] dark:border-emerald-700/80 hover:border-emerald-400 hover:bg-slate-50/50 dark:hover:bg-slate-800/40'
 )}
 >
 <input
 type="radio"
 name="export-format-subject"
 value={opt.value}
 checked={exportFormat === opt.value}
 onChange={() => setExportFormat(opt.value)}
 className="accent-emerald-600 size-4"
 />
 <div>
 <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{opt.label}</p>
 <p className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</p>
 </div>
 </label>
 ))}
      </AppModal>

      {/* ── HARMONIZED IMPORT MODAL ──────────────────────────────────────────── */}
      <AppModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false)
          setOverwriteExisting(false)
        }}
        title="Import Mata Pelajaran"
        badge="Batch"
        description="Unggah file Excel atau CSV sesuai template standar"
        icon={Upload}
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsImportModalOpen(false)
                setOverwriteExisting(false)
              }}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              form="subject-import-form"
              disabled={!importFile}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              <Upload className="size-4 text-white" strokeWidth={2.25} />
              <span>Upload & Impor</span>
            </button>
          </>
        }
      >
        <form id="subject-import-form" onSubmit={handleImportSubmit} className="space-y-4">
 {/* Download Template Banner */}
 <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border-2 border-[#b6f6d9] dark:border-emerald-700/80">
 <div className="flex items-center gap-2.5">
 <FileSpreadsheet className="size-5 text-emerald-700 dark:text-emerald-400" />
 <div>
 <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Unduh Format Template</p>
 <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80">Format CSV siap pakai dengan header lengkap</p>
 </div>
 </div>
 <button
 type="button"
 onClick={handleDownloadTemplate}
 className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition shadow-xs cursor-pointer border-2 border-emerald-600 h-9 inline-flex items-center justify-center active:scale-95"
 >
 Template
 </button>
 </div>

 {/* Dropzone */}
 <div className="rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center dark:border-emerald-700 dark:bg-emerald-950/20">
 <FileSpreadsheet className="mx-auto mb-2 size-10 text-emerald-600 dark:text-emerald-400" />
 <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Pilih berkas Excel (.xlsx, .xls) atau CSV</p>
 <p className="text-xs text-slate-400 mt-0.5">Ukuran maksimal file 10 MB</p>
 <input
 type="file"
 accept=".xlsx, .xls, .csv"
 onChange={(e) => setImportFile(e.target.files[0] || null)}
 className="mt-3 text-xs w-full text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-600 file:text-white file:cursor-pointer"
 />
 </div>

 {/* Opsi Timpa Data (Overwrite) */}
 <div className={cn(
 "rounded-xl border-2 p-4 transition-all duration-200",
 overwriteExisting
 ? "border-amber-400 bg-amber-50/40 dark:bg-amber-950/30 dark:border-amber-700/60"
 : "border-[#b6f6d9] bg-slate-50/60 dark:border-emerald-700/80 dark:bg-slate-900/40"
 )}>
 <label className="flex items-start gap-3 cursor-pointer select-none">
 <div className="pt-0.5">
 <input
 type="checkbox"
 id="overwrite-mapel-checkbox"
 checked={overwriteExisting}
 onChange={(e) => setOverwriteExisting(e.target.checked)}
 className="size-4.5 rounded-md border-emerald-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
 />
 </div>
 <div className="flex-1">
 <div className="flex items-center gap-2">
 <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
 Timpa Data Jika Kode Mapel Sudah Ada
 </span>
 {overwriteExisting ? (
 <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 border border-amber-300/80 dark:bg-amber-950 dark:text-amber-300">
 <RefreshCcw className="size-2.5" />
 Opsi Timpa Aktif
 </span>
 ) : (
 <span className="inline-flex items-center rounded-full bg-sky-50 border border-sky-200/80 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-emerald-950/60 dark:text-emerald-300">
 Lewati Duplikat (Default)
 </span>
 )}
 </div>
 <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
 {overwriteExisting
 ? 'Jika baris data pada berkas memiliki Kode Mapel yang sudah terdaftar, data mata pelajaran lama akan diperbarui otomatis.'
 : 'Jika baris data pada berkas memiliki Kode Mapel yang sudah ada di database, baris tersebut akan dilewati dan data lama tetap utuh.'}
 </p>
 </div>
 </label>
 </div>
        </form>
      </AppModal>

      {/* ── MODAL HASIL IMPOR & PEMBERITAHUAN DATA DUPLIKAT ── */}
      <AppModal
        isOpen={Boolean(duplicateModalData)}
        onClose={() => setDuplicateModalData(null)}
        title="Hasil Impor & Pemberitahuan Data"
        badge={duplicateModalData ? `Total ${duplicateModalData.total} Data` : undefined}
        description="Ringkasan sinkronisasi dan status pemrosesan data mata pelajaran"
        icon={duplicateModalData?.diperbarui > 0 ? RefreshCcw : CheckCircle2}
        maxWidth="max-w-xl"
        zIndex={70}
        disableBackdropClose
        bodyClassName="space-y-4 text-sm text-slate-700 dark:text-slate-200"
        footer={
          <div className="flex w-full justify-end">
            <button
              type="button"
              onClick={() => setDuplicateModalData(null)}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20"
            >
              <span>Mengerti</span>
            </button>
          </div>
        }
      >
        {duplicateModalData && (
          <>
 {/* KPI Cards */}
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
 <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 text-center dark:border-emerald-800/60 dark:bg-emerald-950/30">
 <p className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Baru</p>
 <p className="text-lg font-black text-emerald-700 dark:text-emerald-300 mt-0.5">{duplicateModalData.berhasil || 0}</p>
 </div>
 <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 text-center dark:border-amber-800/60 dark:bg-amber-950/30">
 <p className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">Ditimpa</p>
 <p className="text-lg font-black text-amber-700 dark:text-amber-300 mt-0.5">{duplicateModalData.diperbarui || 0}</p>
 </div>
 <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3 text-center dark:border-sky-800/60 dark:bg-sky-950/30">
 <p className="text-[10px] font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider">Dilewati</p>
 <p className="text-lg font-black text-sky-700 dark:text-sky-300 mt-0.5">{duplicateModalData.duplikat || 0}</p>
 </div>
 <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 text-center dark:border-rose-800/60 dark:bg-rose-950/30">
 <p className="text-[10px] font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider">Gagal</p>
 <p className="text-lg font-black text-rose-700 dark:text-rose-300 mt-0.5">{duplicateModalData.gagal || 0}</p>
 </div>
 </div>

 {/* Duplicate / Updated Rows List */}
 {Array.isArray(duplicateModalData.duplicates) && duplicateModalData.duplicates.length > 0 && (
 <div className="space-y-2">
 <p className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
 <span>Rincian Data Yang Sesuai / Terdeteksi Duplikat</span>
 <span className="text-xs text-slate-500 font-normal">
 {duplicateModalData.duplicates.length} item
 </span>
 </p>
 <div className="max-h-56 overflow-auto rounded-xl border border-emerald-200/80 bg-white dark:border-emerald-800/60 dark:bg-slate-900/60">
 <table className="w-full text-left text-xs">
 <thead className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
 <tr>
 <th className="px-3.5 py-2.5">Baris</th>
 <th className="px-3.5 py-2.5">Kode Mapel</th>
 <th className="px-3.5 py-2.5">Nama Mapel</th>
 <th className="px-3.5 py-2.5">Status</th>
 <th className="px-3.5 py-2.5">Keterangan</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-emerald-100/80 dark:divide-slate-800 text-xs">
 {duplicateModalData.duplicates.map((dup, idx) => (
 <tr key={idx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
 <td className="px-3.5 py-2 font-mono text-slate-500">#{dup.baris || idx + 1}</td>
 <td className="px-3.5 py-2 font-mono font-semibold text-slate-900 dark:text-white">{dup.kode || '-'}</td>
 <td className="px-3.5 py-2 font-medium text-slate-700 dark:text-slate-200">{dup.nama || '-'}</td>
 <td className="px-3.5 py-2">
 <span className={cn(
 "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold",
 dup.status === 'Ditimpa'
 ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
 : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300"
 )}>
 {dup.status}
 </span>
 </td>
 <td className="px-3.5 py-2 text-slate-500 dark:text-slate-400">{dup.keterangan || '-'}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}
          </>
        )}
      </AppModal>

      {/* ── HARMONIZED DELETE CONFIRMATION MODAL (z-[70]) ────────────────────── */}
      <AppModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !hapusMutation.isPending && setDeleteTarget(null)}
        title="Hapus Mata Pelajaran"
        badge="Konfirmasi"
        description="Tindakan ini akan mengarsipkan data mata pelajaran"
        icon={Trash2}
        variant="danger"
        maxWidth="max-w-md"
        zIndex={70}
        disableBackdropClose={hapusMutation.isPending}
        hideCloseButton={hapusMutation.isPending}
        bodyClassName="space-y-3.5"
        footer={
          <>
            <button
              type="button"
              disabled={hapusMutation.isPending}
              onClick={() => setDeleteTarget(null)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700 disabled:opacity-50"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="button"
              disabled={hapusMutation.isPending}
              onClick={() => hapusMutation.mutate(deleteTarget.id)}
              className="h-9.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-rose-600 shadow-md shadow-rose-600/20 disabled:opacity-50"
            >
              {hapusMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" strokeWidth={2.2} />
              )}
              <span>{hapusMutation.isPending ? 'Menghapus...' : 'Ya, Hapus Data'}</span>
            </button>
          </>
        }
      >
        {deleteTarget && (
          <>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border-2 border-[#b6f6d9] dark:border-emerald-700/80">
              <span className="text-[10px] uppercase font-bold text-slate-400">Target Mata Pelajaran</span>
              <h4 className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                {deleteTarget.nama_mapel || deleteTarget.name}
              </h4>
              <p className="text-xs font-mono text-slate-500 mt-0.5">
                Kode: {deleteTarget.kode_mapel || deleteTarget.code} · {deleteTarget.unit_pendidikan?.name || 'Unit'}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3.5 text-xs font-semibold text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 leading-relaxed flex items-start gap-2.5">
              <div className="size-6 shrink-0 rounded-lg bg-rose-600 flex items-center justify-center text-white mt-0.5">
                <AlertTriangle className="size-3.5" />
              </div>
              <p>
                Apakah Anda yakin ingin menghapus mata pelajaran ini? Data yang terhapus dapat dipulihkan kembali dari filter arsip jika diperlukan.
              </p>
            </div>
          </>
        )}
      </AppModal>

      {/* ── HARMONIZED BULK DELETE CONFIRMATION MODAL (z-[70]) ──────────────── */}
      <AppModal
        isOpen={bulkDeleteConfirmOpen}
        onClose={() => !bulkDeleteMutation.isPending && setBulkDeleteConfirmOpen(false)}
        title="Hapus Massal Mata Pelajaran"
        description="Konfirmasi penghapusan beberapa data sekaligus"
        icon={Trash2}
        variant="danger"
        maxWidth="max-w-md"
        zIndex={70}
        disableBackdropClose={bulkDeleteMutation.isPending}
        hideCloseButton={bulkDeleteMutation.isPending}
        bodyClassName="space-y-3.5"
        footer={
          <>
            <button
              type="button"
              disabled={bulkDeleteMutation.isPending}
              onClick={() => setBulkDeleteConfirmOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700 disabled:opacity-50"
            >
              <X className="size-4" strokeWidth={2} />
              <span>Batal</span>
            </button>
            <button
              type="button"
              disabled={bulkDeleteMutation.isPending}
              onClick={() => bulkDeleteMutation.mutate(selectedIds)}
              className="h-9.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-rose-600 shadow-md shadow-rose-600/20 disabled:opacity-50"
            >
              {bulkDeleteMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Trash2 className="size-4" strokeWidth={2.2} />
              )}
              <span>{bulkDeleteMutation.isPending ? 'Menghapus...' : 'Ya, Hapus Semua'}</span>
            </button>
          </>
        }
      >
        <div className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50">
          <span className="text-[10px] uppercase font-bold text-rose-500">Jumlah Data Terpilih</span>
          <h4 className="text-lg font-black text-rose-950 dark:text-rose-200 mt-0.5">
            {selectedIds.length} Mata Pelajaran
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Apakah Anda yakin ingin menghapus seluruh data mata pelajaran yang telah Anda centang?
          </p>
        </div>
      </AppModal>

      {/* ── KPI Quick View Pop-up Modal ── */}
      {(() => {
        const allItems = Array.isArray(items) ? items : []
        const kpiMap = {
          total: {
            title: 'Rincian Total Mata Pelajaran',
            badge: `${Number(stats.total || allItems.length).toLocaleString('id-ID')} Mapel`,
            rows: allItems,
          },
          aktif: {
            title: 'Rincian Mata Pelajaran Aktif',
            badge: `${Number(stats.aktif || 0).toLocaleString('id-ID')} Aktif`,
            rows: allItems.filter((s) => Boolean(s.is_active ?? (String(s.status || '').toLowerCase() === 'aktif'))),
          },
          archive: {
            title: 'Rincian Mata Pelajaran Nonaktif / Arsip',
            badge: `${Number(archiveCount || 0).toLocaleString('id-ID')} Arsip`,
            rows: allItems.filter((s) => !(s.is_active ?? (String(s.status || '').toLowerCase() === 'aktif'))),
          },
        }
        const meta = kpiModalKey ? kpiMap[kpiModalKey] : null
        return (
          <AppModal
            isOpen={Boolean(kpiModalKey && meta)}
            onClose={() => setKpiModalKey(null)}
            maxWidth="max-w-2xl"
            icon={BookOpen}
            title={meta?.title || 'Rincian Mata Pelajaran'}
            badge={meta?.badge}
            footer={
              <button
                type="button"
                onClick={() => setKpiModalKey(null)}
                className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
              >
                <X className="size-4" />
                <span>Tutup</span>
              </button>
            }
          >
            <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 overflow-hidden bg-white dark:bg-[#1B2433]">
              <div className="max-h-[45vh] overflow-y-auto overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/95 via-teal-50/90 to-emerald-100/95 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950 dark:border-emerald-800/80 dark:text-emerald-200 font-bold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3">Kode</th>
                      <th className="p-3">Nama Mata Pelajaran</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                    {(meta?.rows || []).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-xs font-semibold text-slate-500">
                          Belum ada data mata pelajaran pada halaman aktif ini.
                        </td>
                      </tr>
                    ) : (
                      (meta?.rows || []).map((s, idx) => {
                        const isAktif = Boolean(s.is_active ?? (String(s.status || '').toLowerCase() === 'aktif'))
                        return (
                          <tr key={s.id || idx} className="hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition">
                            <td className="p-3 font-mono font-bold text-emerald-700 dark:text-emerald-400">{s.code || s.kode || '-'}</td>
                            <td className="p-3 font-extrabold text-slate-900 dark:text-white">{s.name || s.nama || '-'}</td>
                            <td className="p-3 text-center">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${isAktif ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'}`}>
                                {isAktif ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </AppModal>
        )
      })()}

 {/* Smart Floating Scroll Navigator (Opsi A) */}
 <SmartScrollFab targetId="tabel-mata-pelajaran" downTooltip="Langsung ke Tabel Mata Pelajaran" />
 </PageContainer>
 )
}
