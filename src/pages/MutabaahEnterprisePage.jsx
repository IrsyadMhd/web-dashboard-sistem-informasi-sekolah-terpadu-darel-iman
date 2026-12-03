import { HeroUiHeader } from "../components/ui/HeroUiHeader"
import AppModal from "../components/app/AppModal"
import AppDataTable from "../components/app/AppDataTable"
import { PageToolbarActions } from "../components/app/PageToolbarActions"
import {
  KpiStatCard
} from '../components/app'
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import {
  useForm
} from 'react-hook-form'
import {
  zodResolver
} from '@hookform/resolvers/zod/dist/zod.mjs'
import {
  z
} from 'zod'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import {
  Activity,
  AlarmClock,
  Apple,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Award,
  Bed,
  Bell,
  BookMarked,
  BookOpen,
  Bookmark,
  Brain,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Coins,
  Compass,
  Crown,
  Droplets,
  Dumbbell,
  Eye,
  Feather,
  FileText,
  Filter,
  Flag,
  Flame,
  Footprints,
  Gem,
  Gift,
  GraduationCap,
  GripVertical,
  HandHeart,
  Handshake,
  Hash,
  Heart,
  HeartHandshake,
  Home,
  Hourglass,
  Layers,
  Leaf,
  Library,
  Lightbulb,
  ListChecks,
  Loader2,
  MapPin,
  Medal,
  MessageCircleHeart,
  Moon,
  MoonStar,
  NotebookPen,
  Palette,
  PenTool,
  Pencil,
  Plus,
  Printer,
  Repeat,
  RotateCcw,
  School,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Target,
  Timer,
  Trash2,
  Trophy,
  Type,
  UserCheck,
  Users,
  Utensils,
  Wallet,
  X,
  Zap
} from 'lucide-react'
import Swal from '@/components/ui/compat/swal-heroui'
import {
  motion,
  AnimatePresence
} from 'framer-motion'
import {
  Download as Download1,
  Upload as Upload1
} from 'lucide-react'
import {
  mutabaahService
} from '../services/mutabaahService'
import MutabaahSubNav from '../components/mutabaah/MutabaahSubNav'
import PageContainer from '../components/app/PageContainer'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import ActionDropdown from '../components/app/ActionDropdown'
import {
  SquircleActionButton,
  PrintOptionModal
} from '../components/master-data'
import {
  Pagination
} from '@/components/ui/pagination'
import {
  Button
} from '@/components/ui/button'
import HeroUiFilterSelect from '../components/ui/HeroUiFilterSelect'
import {
  downloadPdfTable,
  printCleanTable
} from '../utils/printHelper'
import './MutabaahEnterprisePage.css'
import './MutabaahEnterpriseEnhancements.css'


const MUTABAAH_ICON_OPTIONS = [
 // Ibadah & Spiritual
 { value: 'Moon', label: 'Bulan / Ibadah Malam', Icon: Moon },
 { value: 'MoonStar', label: 'Qiyamul Lail / Tahajud', Icon: MoonStar },
 { value: 'Sun', label: 'Matahari / Dhuha & Pagi', Icon: Sun },
 { value: 'Sunrise', label: 'Subuh / Dzikir Pagi', Icon: Sunrise },
 { value: 'Sunset', label: 'Maghrib / Dzikir Petang', Icon: Sunset },
 { value: 'Sparkles', label: 'Kemuliaan / Sunnah', Icon: Sparkles },
 { value: 'Flame', label: 'Semangat Ibadah', Icon: Flame },
 { value: 'Bell', label: 'Adzan / Pengingat', Icon: Bell },
 { value: 'Feather', label: 'Doa & Kelembutan', Icon: Feather },
 { value: 'Gem', label: 'Keutamaan / Hikmah', Icon: Gem },
 { value: 'Crown', label: 'Istiqamah / Terbaik', Icon: Crown },
 // Al-Qur'an, Tahfizh & Ilmu
 { value: 'BookOpen', label: 'Tilawah / Al-Qur’an', Icon: BookOpen },
 { value: 'BookMarked', label: 'Murajaah / Juz', Icon: BookMarked },
 { value: 'Bookmark', label: 'Penanda / Hafalan', Icon: Bookmark },
 { value: 'Library', label: 'Kitab / Literasi', Icon: Library },
 { value: 'ScrollText', label: 'Hadits / Catatan Ilmu', Icon: ScrollText },
 { value: 'GraduationCap', label: 'Belajar / Akademik', Icon: GraduationCap },
 { value: 'PenTool', label: 'Menulis / Khat', Icon: PenTool },
 { value: 'NotebookPen', label: 'Tugas / PR', Icon: NotebookPen },
 { value: 'Brain', label: 'Hafalan / Fokus', Icon: Brain },
 { value: 'Lightbulb', label: 'Pemahaman / Ilmu', Icon: Lightbulb },
 // Waktu, Disiplin & Capaian
 { value: 'Clock', label: 'Waktu / Disiplin', Icon: Clock },
 { value: 'AlarmClock', label: 'Bangun Pagi / Tepat Waktu', Icon: AlarmClock },
 { value: 'Timer', label: 'Durasi / Manajemen Waktu', Icon: Timer },
 { value: 'Hourglass', label: 'Ketekunan / Proses', Icon: Hourglass },
 { value: 'Calendar', label: 'Jadwal / Harian', Icon: Calendar },
 { value: 'CalendarCheck', label: 'Hadir / Rutin', Icon: CalendarCheck },
 { value: 'ListChecks', label: 'Checklist / Rincian', Icon: ListChecks },
 { value: 'ClipboardCheck', label: 'Evaluasi / Mutabaah', Icon: ClipboardCheck },
 { value: 'CheckCircle2', label: 'Terlaksana', Icon: CheckCircle2 },
 { value: 'Repeat', label: 'Pembiasaan / Rutin', Icon: Repeat },
 { value: 'Flag', label: 'Komitmen / Target', Icon: Flag },
 { value: 'Target', label: 'Capaian / Fokus', Icon: Target },
 { value: 'Award', label: 'Prestasi / Bobot', Icon: Award },
 { value: 'Trophy', label: 'Juara / Teladan', Icon: Trophy },
 { value: 'Medal', label: 'Penghargaan', Icon: Medal },
 { value: 'Star', label: 'Bintang / Keutamaan', Icon: Star },
 { value: 'Zap', label: 'Fastabiqul Khairat', Icon: Zap },
 // Kesehatan, Kebersihan & Olahraga
 { value: 'Droplets', label: 'Wudhu / Kebersihan', Icon: Droplets },
 { value: 'Utensils', label: 'Adab Makan & Minum', Icon: Utensils },
 { value: 'Bed', label: 'Adab Tidur / Merapikan Kasur', Icon: Bed },
 { value: 'Activity', label: 'Kesehatan / Kebugaran', Icon: Activity },
 { value: 'Dumbbell', label: 'Olahraga / Jasmani', Icon: Dumbbell },
 { value: 'Footprints', label: 'Jalan ke Masjid', Icon: Footprints },
 { value: 'Leaf', label: 'Kebersihan Lingkungan', Icon: Leaf },
 { value: 'Sprout', label: 'Kemandirian / Tumbuh', Icon: Sprout },
 { value: 'Apple', label: 'Gizi & Sehat', Icon: Apple },
 // Sosial, Adab & Lokasi
 { value: 'Heart', label: 'Hati / Adab & Akhlak', Icon: Heart },
 { value: 'HeartHandshake', label: 'Bakti Orang Tua', Icon: HeartHandshake },
 { value: 'HandHeart', label: 'Kepedulian / Empati', Icon: HandHeart },
 { value: 'Handshake', label: 'Ukhuwah / Sopan Santun', Icon: Handshake },
 { value: 'MessageCircleHeart', label: 'Tutur Kata Baik', Icon: MessageCircleHeart },
 { value: 'Smile', label: 'Karakter Positif', Icon: Smile },
 { value: 'Users', label: 'Jamaah / Sosial', Icon: Users },
 { value: 'ShieldCheck', label: 'Integritas / Amanah', Icon: ShieldCheck },
 { value: 'Shield', label: 'Jaga Diri / Batasan', Icon: Shield },
 { value: 'Gift', label: 'Berbagi / Hadiah', Icon: Gift },
 { value: 'Coins', label: 'Infaq / Sedekah', Icon: Coins },
 { value: 'Wallet', label: 'Hemat / Menabung', Icon: Wallet },
 { value: 'Home', label: 'Di Rumah', Icon: Home },
 { value: 'School', label: 'Di Sekolah', Icon: School },
 { value: 'Building2', label: 'Di Asrama / Ponpes', Icon: Building2 },
 { value: 'Compass', label: 'Arah / Lingkup', Icon: Compass },
 { value: 'MapPin', label: 'Lokasi Kegiatan', Icon: MapPin },
]

const MUTABAAH_HEX_COLORS = [
 { hex: '#059669', name: 'Emerald' },
 { hex: '#10B981', name: 'Mint' },
 { hex: '#0D9488', name: 'Teal' },
 { hex: '#0284C7', name: 'Sky Blue' },
 { hex: '#2563EB', name: 'Royal Blue' },
 { hex: '#7C3AED', name: 'Violet' },
 { hex: '#D97706', name: 'Amber' },
 { hex: '#EA580C', name: 'Orange' },
 { hex: '#E11D48', name: 'Rose' },
 { hex: '#475569', name: 'Slate' },
]

const FIELD_ICON_MAP = {
 code: Hash,
 name: Type,
 category_id: Layers,
 activity_scope: Compass,
 input_type: SlidersHorizontal,
 weight: Award,
 sort_order: ListChecks,
 icon: Sparkles,
 color: Palette,
 is_active: ShieldCheck,
 is_primary: ShieldCheck,
 can_input: ShieldCheck,
 can_edit: ShieldCheck,
 can_finalize: ShieldCheck,
 can_view_report: Eye,
 description: FileText,
 education_unit_id: School,
 education_unit_ids: School,
 education_level: GraduationCap,
 academic_year_id: Calendar,
 semester_id: Calendar,
 start_date: Calendar,
 end_date: Calendar,
 status: CheckCircle2,
 template_id: Bookmark,
 kelas_id: Building2,
 rombel_id: Building2,
 student_id: Users,
 employee_id: UserCheck,
 supervisor_type: ShieldCheck,
 priority: Star,
 dormitory_id: Home,
 room_id: Home,
 mentoring_group: Users,
}

const resolveFieldIcon = (field) => FIELD_ICON_MAP[field.name] || (field.type === 'date' ? Calendar : Tag)

const configs = {
 categories: {
 title: 'Kategori Agenda', subtitle: 'Kelola kelompok agenda Mutaba’ah Yaumiyyah.',
 columns: [['name', 'Kategori'], ['sort_order', 'Urutan'], ['is_active', 'Status']],
 fields: [{ name: 'code', label: 'Kode', type: 'text', required: true }, { name: 'name', label: 'Nama Kategori', type: 'text', required: true }, { name: 'icon', label: 'Ikon', type: 'icon_picker' }, { name: 'color', label: 'Warna Ikon', type: 'color_picker' }, { name: 'sort_order', label: 'Urutan', type: 'number' }, { name: 'is_active', label: 'Status Aktif', type: 'boolean' }, { name: 'description', label: 'Deskripsi', type: 'textarea' }],
 },
 agendas: {
 title: 'Rincian Agenda Mutabaah', subtitle: 'Kelola agenda, lingkup kegiatan (Sekolah, Rumah, Asrama/Boarding), unit pendidikan, jenis input, bobot, dan status.',
 columns: [['name', 'Agenda & Kategori'], ['activity_scope', 'Lingkup & Unit'], ['input_type', 'Input & Bobot'], ['is_active', 'Status']],
 fields: [{ name: 'category_id', label: 'Kategori', type: 'categories', required: true }, { name: 'activity_scope', label: 'Lingkup Kegiatan', type: 'activity_scope', required: true }, { name: 'code', label: 'Kode Agenda', type: 'text', placeholder: 'Otomatis jika dikosongkan' }, { name: 'name', label: 'Nama Agenda', type: 'text', required: true }, { name: 'input_type', label: 'Jenis Input', type: 'input_type', required: true }, { name: 'weight', label: 'Bobot', type: 'number', placeholder: 'Default: 1' }, { name: 'icon', label: 'Ikon', type: 'icon_picker' }, { name: 'color', label: 'Warna Ikon', type: 'color_picker' }, { name: 'education_unit_ids', label: 'Unit Pendidikan Pengguna', type: 'unit_multi' }, { name: 'is_active', label: 'Status Aktif', type: 'boolean' }, { name: 'description', label: 'Deskripsi', type: 'textarea' }],
 },
 templates: {
 title: 'Template Agenda', subtitle: 'Susun paket agenda per unit, jenjang, tahun ajaran, semester, dan periode.',
 columns: [['name', 'Template'], ['education_unit.name', 'Unit & Jenjang'], ['academic_year.name', 'Tahun & Semester'], ['period', 'Periode'], ['status', 'Status']],
 fields: [{ name: 'code', label: 'Kode Template', type: 'text', required: true }, { name: 'name', label: 'Nama Template', type: 'text', required: true }, { name: 'education_unit_id', label: 'Unit', type: 'units' }, { name: 'education_level', label: 'Jenjang', type: 'text', required: true }, { name: 'academic_year_id', label: 'Tahun Ajaran', type: 'academic_years', required: true }, { name: 'semester_id', label: 'Semester', type: 'semesters', required: true }, { name: 'start_date', label: 'Mulai', type: 'date', required: true }, { name: 'end_date', label: 'Selesai', type: 'date' }, { name: 'status', label: 'Status', type: 'status', required: true }, { name: 'description', label: 'Deskripsi', type: 'textarea' }],
 },
 'template-assignments': {
 title: 'Assign Template', subtitle: 'Terapkan template berdasarkan unit, kelas, rombel, siswa khusus, dan periode.',
 columns: [['template.name', 'Template & Prioritas'], ['education_unit.name', 'Unit & Target'], ['period', 'Periode'], ['status', 'Status']],
 fields: [{ name: 'template_id', label: 'Template', type: 'templates', required: true }, { name: 'education_unit_id', label: 'Unit', type: 'units', required: true }, { name: 'education_level', label: 'Jenjang', type: 'text' }, { name: 'kelas_id', label: 'Kelas', type: 'classes' }, { name: 'rombel_id', label: 'Rombel', type: 'classes' }, { name: 'student_id', label: 'Siswa Khusus', type: 'students' }, { name: 'academic_year_id', label: 'Tahun Ajaran', type: 'academic_years', required: true }, { name: 'semester_id', label: 'Semester', type: 'semesters', required: true }, { name: 'start_date', label: 'Mulai', type: 'date', required: true }, { name: 'end_date', label: 'Selesai', type: 'date' }, { name: 'priority', label: 'Prioritas', type: 'number' }, { name: 'status', label: 'Status', type: 'status', required: true }],
 },
 'supervisor-assignments': {
 title: 'Assign Pembimbing', subtitle: 'Atur Pembimbing, Wali Kelas, Guru PAI/Tahfizh, Musyrif, dan Musyrifah.',
 columns: [['employee.nama_lengkap', 'Pembimbing'], ['education_unit.name', 'Unit & Lingkup'], ['template.name', 'Template & Periode'], ['status', 'Status']],
 fields: [{ name: 'employee_id', label: 'Nama Pegawai', type: 'employees', required: true }, { name: 'supervisor_type', label: 'Jenis Pembimbing', type: 'supervisor_type', required: true }, { name: 'education_unit_id', label: 'Unit', type: 'units', required: true }, { name: 'kelas_id', label: 'Kelas', type: 'classes', conditional: 'school' }, { name: 'rombel_id', label: 'Rombel', type: 'classes', conditional: 'school' }, { name: 'dormitory_id', label: 'Asrama (UUID)', type: 'text', conditional: 'boarding' }, { name: 'room_id', label: 'Kamar (UUID)', type: 'text', conditional: 'boarding' }, { name: 'mentoring_group', label: 'Kelompok Binaan', type: 'text', conditional: 'boarding' }, { name: 'template_id', label: 'Template', type: 'templates' }, { name: 'academic_year_id', label: 'Tahun Ajaran', type: 'academic_years', required: true }, { name: 'semester_id', label: 'Semester', type: 'semesters', required: true }, { name: 'start_date', label: 'Mulai', type: 'date', required: true }, { name: 'end_date', label: 'Selesai', type: 'date' }, { name: 'is_primary', label: 'Pembimbing Utama', type: 'boolean' }, { name: 'can_input', label: 'Dapat Input', type: 'boolean' }, { name: 'can_edit', label: 'Dapat Edit', type: 'boolean' }, { name: 'can_finalize', label: 'Dapat Finalisasi', type: 'boolean' }, { name: 'can_view_report', label: 'Dapat Melihat Laporan', type: 'boolean' }, { name: 'status', label: 'Status', type: 'status', required: true }],
 },
}

const SELECT_FIELD_TYPES = new Set([
 'categories', 'units', 'templates', 'employees', 'classes', 'students',
 'semesters', 'academic_years', 'status', 'activity_scope', 'input_type', 'supervisor_type',
])

const buildFormSchema = (config) => z.record(z.string(), z.any()).superRefine((values, ctx) => {
 (config?.fields || []).forEach((field) => {
 if (!field.required) return
 const val = values[field.name]
 if (field.type === 'number') {
 if (val === '' || val === null || val === undefined || Number.isNaN(Number(val))) {
 ctx.addIssue({ code: 'custom', path: [field.name], message: `${field.label} wajib diisi dan tidak boleh kosong.` })
 }
 return
 }
 if (SELECT_FIELD_TYPES.has(field.type)) {
 if (val === '' || val === null || val === undefined) {
 ctx.addIssue({ code: 'custom', path: [field.name], message: `${field.label} wajib dipilih.` })
 }
 return
 }
 if (!String(val ?? '').trim()) {
 ctx.addIssue({ code: 'custom', path: [field.name], message: `${field.label} tidak boleh kosong.` })
 }
 })
 if (values.start_date && values.end_date && values.end_date < values.start_date) {
 ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'Tanggal selesai tidak boleh sebelum tanggal mulai.' })
 }
})
const read = (row, path) => path.split('.').reduce((value, key) => value?.[key], row)
const normalizeDateInput = (value) => {
 if (!value) return ''
 const raw = String(value).trim()
 if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
 const parsed = new Date(raw)
 if (Number.isNaN(parsed.getTime())) return raw.slice(0, 10)
 const year = parsed.getFullYear()
 const month = String(parsed.getMonth() + 1).padStart(2, '0')
 const day = String(parsed.getDate()).padStart(2, '0')
 return `${year}-${month}-${day}`
}
const period = (row) => `${dateText(row.start_date)} – ${row.end_date ? dateText(row.end_date) : 'seterusnya'}`
const dateText = (value) => {
 const isoDate = normalizeDateInput(value)
 if (!isoDate) return '-'
 const [y, m, d] = isoDate.split('-').map(Number)
 if (!y || !m || !d) return new Date(value).toLocaleDateString('id-ID')
 return new Date(y, m - 1, d).toLocaleDateString('id-ID')
}
const blank = (config) => Object.fromEntries(config.fields.map((field) => [field.name, field.type === 'boolean' ? true : field.type === 'number' ? 0 : field.type === 'status' ? 'active' : '']))


// ── HEROUI MODAL FORM SELECT DROPDOWN COMPONENT ──
function HeroUiModalSelect({
 value,
 onChange,
 options = [],
 placeholder = 'Pilih...',
 label = null,
 required = false,
 icon: IconComponent = null,
 disabled = false,
 searchable = false,
 className = '',
}) {
 const [isOpen, setIsOpen] = useState(false)
 const [search, setSearch] = useState('')
 const containerRef = useRef(null)

 useEffect(() => {
 function handleClickOutside(event) {
 if (containerRef.current && !containerRef.current.contains(event.target)) {
 setIsOpen(false)
 }
 }
 if (isOpen) {
 document.addEventListener('mousedown', handleClickOutside)
 }
 return () => {
 document.removeEventListener('mousedown', handleClickOutside)
 }
 }, [isOpen])

 const selectedOption = useMemo(() => {
 return options.find((opt) => String(opt.value) === String(value))
 }, [options, value])

 const filteredOptions = useMemo(() => {
 if (!searchable || !search.trim()) return options
 const q = search.toLowerCase()
 return options.filter(
 (opt) =>
 (opt.label && String(opt.label).toLowerCase().includes(q)) ||
 (opt.subtext && String(opt.subtext).toLowerCase().includes(q))
 )
 }, [options, search, searchable])

 return (
 <div className={`relative w-full ${className}`} ref={containerRef}>
 {label && (
 <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
 {label} {required && <span className="text-rose-500">*</span>}
 </label>
 )}

 {/* Button Trigger HeroUI */}
 <button
 type="button"
 disabled={disabled}
 onClick={() => {
 if (!disabled) {
 setIsOpen((prev) => !prev)
 setSearch('')
 }
 }}
 className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 text-left cursor-pointer ${
 disabled
 ? 'bg-slate-100 dark:bg-slate-800/60 border-emerald-200/80 dark:border-emerald-800/60 text-slate-400 cursor-not-allowed'
 : isOpen
 ? 'border-[#059669] bg-white ring-4 ring-[#059669]/12 dark:border-[#10B981] dark:bg-slate-900 dark:ring-[#10B981]/20 text-slate-800 dark:text-slate-100 shadow-sm'
 : 'border-emerald-200/80 bg-slate-50 hover:border-emerald-300 dark:border-emerald-700/80 dark:bg-slate-800 dark:hover:border-emerald-600/80 text-slate-800 dark:text-slate-100'
 }`}
 >
 <div className="flex items-center gap-2 truncate">
 {IconComponent && (
 <IconComponent className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
 )}
 {selectedOption ? (
 <span className="truncate">{selectedOption.label}</span>
 ) : (
 <span className="text-slate-400 dark:text-slate-500 truncate">{placeholder}</span>
 )}
 </div>
 <ChevronDown
 className={`size-4 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${
 isOpen ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''
 }`}
 />
 </button>

 {/* Dropdown Popover Panel HeroUI */}
 <AnimatePresence>
 {isOpen && (
 <motion.div
 initial={{ opacity: 0, scale: 0.96, y: -4 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.96, y: -4 }}
 transition={{ duration: 0.15, ease: 'easeOut' }}
 className="absolute left-0 right-0 top-full mt-1.5 z-[95] overflow-hidden rounded-xl border border-emerald-200/80 bg-white/95 backdrop-blur-md shadow-2xl dark:border-emerald-700/80/80 dark:bg-[#182232]/95"
 >
 {/* Search Input jika searchable */}
 {searchable && options.length > 5 && (
 <div className="p-2 border-b border-emerald-200/80 dark:border-emerald-800/60">
 <div className="relative">
 <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
 <input
 type="text"
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 placeholder="Ketik untuk mencari..."
 className="w-full rounded-lg border-2 border-[#b6f6d9] dark:border-emerald-800/60 bg-slate-50/60 pl-8 pr-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#059669] focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
 autoFocus
 />
 </div>
 </div>
 )}

 {/* List options */}
 <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
 {filteredOptions.length === 0 ? (
 <div className="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-500">
 Tidak ada data yang cocok
 </div>
 ) : (
 filteredOptions.map((opt) => {
 const isSelected = String(opt.value) === String(value)
 return (
 <button
 key={String(opt.value)}
 type="button"
 disabled={opt.disabled}
 onClick={() => {
 onChange(opt.value)
 setIsOpen(false)
 }}
 className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors text-left cursor-pointer ${
 isSelected
 ? 'bg-[#059669]/10 text-[#059669] font-bold dark:bg-[#10B981]/15 dark:text-[#10B981]'
 : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300'
 }`}
 >
 <div className="truncate pr-2">
 <div className="truncate">{opt.label}</div>
 {opt.subtext && (
 <div className="text-[10px] text-slate-400 truncate font-normal">
 {opt.subtext}
 </div>
 )}
 </div>
 {isSelected && (
 <Check className="size-4 text-[#059669] dark:text-[#10B981] shrink-0" />
 )}
 </button>
 )
 })
 )}
 </div>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 )
}

// ── MODERN MUTABA'AH HERO UI KPI CARD COMPONENT ──
const MODERN_KPI_TONES = {
  emerald: {
    card: 'rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-b from-[#E6F8F3] via-[#E6F8F3]/30 to-white dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-emerald-400',
    glow: 'bg-emerald-400/20 group-hover:bg-emerald-400/30',
    iconBox: '!bg-emerald-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-emerald-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#D1FAE5] text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#D1FAE5] text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-emerald-800 dark:text-emerald-300',
    title: 'text-emerald-800 dark:text-emerald-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-emerald-700 dark:text-emerald-400 font-bold',
    subtext: 'text-emerald-700 dark:text-emerald-400 font-bold',
    cta: 'text-emerald-700 dark:text-emerald-400 font-bold',
    divider: 'border-emerald-100 dark:border-emerald-900/60',
  },
  blue: {
    card: 'rounded-[22px] border-2 border-sky-300 dark:border-sky-700/80 bg-gradient-to-b from-[#E0F2FE]/70 via-[#E0F2FE]/20 to-white dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-sky-400',
    glow: 'bg-sky-400/20 group-hover:bg-sky-400/30',
    iconBox: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    iconGradient: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    tag: 'bg-[#E0F2FE] text-sky-900 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#E0F2FE] text-sky-900 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-sky-800 dark:text-sky-300',
    title: 'text-sky-800 dark:text-sky-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-sky-700 dark:text-sky-400 font-bold',
    subtext: 'text-sky-700 dark:text-sky-400 font-bold',
    cta: 'text-sky-700 dark:text-sky-400 font-bold',
    divider: 'border-sky-100 dark:border-sky-900/60',
  },
  sky: {
    card: 'rounded-[22px] border-2 border-sky-300 dark:border-sky-700/80 bg-gradient-to-b from-[#E0F2FE]/70 via-[#E0F2FE]/20 to-white dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-sky-400',
    glow: 'bg-sky-400/20 group-hover:bg-sky-400/30',
    iconBox: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    iconGradient: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    tag: 'bg-[#E0F2FE] text-sky-900 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#E0F2FE] text-sky-900 dark:bg-sky-950/80 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-sky-800 dark:text-sky-300',
    title: 'text-sky-800 dark:text-sky-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-sky-700 dark:text-sky-400 font-bold',
    subtext: 'text-sky-700 dark:text-sky-400 font-bold',
    cta: 'text-sky-700 dark:text-sky-400 font-bold',
    divider: 'border-sky-100 dark:border-sky-900/60',
  },
  cyan: {
    card: 'rounded-[22px] border-2 border-teal-300 dark:border-teal-700/80 bg-gradient-to-b from-[#CCFBF1]/70 via-[#CCFBF1]/20 to-white dark:from-teal-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-teal-400',
    glow: 'bg-teal-400/20 group-hover:bg-teal-400/30',
    iconBox: '!bg-teal-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-teal-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#CCFBF1] text-teal-900 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#CCFBF1] text-teal-900 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-teal-800 dark:text-teal-300',
    title: 'text-teal-800 dark:text-teal-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-teal-700 dark:text-teal-400 font-bold',
    subtext: 'text-teal-700 dark:text-teal-400 font-bold',
    cta: 'text-teal-700 dark:text-teal-400 font-bold',
    divider: 'border-teal-100 dark:border-teal-900/60',
  },
  indigo: {
    card: 'rounded-[22px] border-2 border-indigo-300 dark:border-indigo-700/80 bg-gradient-to-b from-[#E0E7FF]/70 via-[#E0E7FF]/20 to-white dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-indigo-400',
    glow: 'bg-indigo-400/20 group-hover:bg-indigo-400/30',
    iconBox: '!bg-indigo-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-indigo-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#E0E7FF] text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#E0E7FF] text-indigo-900 dark:bg-indigo-950/80 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-indigo-800 dark:text-indigo-300',
    title: 'text-indigo-800 dark:text-indigo-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-indigo-700 dark:text-indigo-400 font-bold',
    subtext: 'text-indigo-700 dark:text-indigo-400 font-bold',
    cta: 'text-indigo-700 dark:text-indigo-400 font-bold',
    divider: 'border-indigo-100 dark:border-indigo-900/60',
  },
  rose: {
    card: 'rounded-[22px] border-2 border-rose-300 dark:border-rose-700/80 bg-gradient-to-b from-[#FFE4E6]/70 via-[#FFE4E6]/20 to-white dark:from-rose-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-rose-400',
    glow: 'bg-rose-400/20 group-hover:bg-rose-400/30',
    iconBox: '!bg-rose-500 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-rose-500 !text-white shadow-xs rounded-full',
    tag: 'bg-[#FFE4E6] text-rose-900 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#FFE4E6] text-rose-900 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-rose-800 dark:text-rose-300',
    title: 'text-rose-800 dark:text-rose-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-rose-700 dark:text-rose-400 font-bold',
    subtext: 'text-rose-700 dark:text-rose-400 font-bold',
    cta: 'text-rose-700 dark:text-rose-400 font-bold',
    divider: 'border-rose-100 dark:border-rose-900/60',
  },
  amber: {
    card: 'rounded-[22px] border-2 border-amber-300 dark:border-amber-700/80 bg-gradient-to-b from-[#FEF3C7]/70 via-[#FEF3C7]/20 to-white dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-amber-400',
    glow: 'bg-amber-400/20 group-hover:bg-amber-400/30',
    iconBox: '!bg-amber-500 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-amber-500 !text-white shadow-xs rounded-full',
    tag: 'bg-[#FEF3C7] text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#FEF3C7] text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-amber-800 dark:text-amber-300',
    title: 'text-amber-800 dark:text-amber-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-amber-700 dark:text-amber-400 font-bold',
    subtext: 'text-amber-700 dark:text-amber-400 font-bold',
    cta: 'text-amber-700 dark:text-amber-400 font-bold',
    divider: 'border-amber-100 dark:border-amber-900/60',
  },
  violet: {
    card: 'rounded-[22px] border-2 border-purple-300 dark:border-purple-700/80 bg-gradient-to-b from-[#F3E8FF]/70 via-[#F3E8FF]/20 to-white dark:from-purple-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-purple-400',
    glow: 'bg-purple-400/20 group-hover:bg-purple-400/30',
    iconBox: '!bg-purple-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-purple-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#F3E8FF] text-purple-900 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#F3E8FF] text-purple-900 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-purple-800 dark:text-purple-300',
    title: 'text-purple-800 dark:text-purple-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-purple-700 dark:text-purple-400 font-bold',
    subtext: 'text-purple-700 dark:text-purple-400 font-bold',
    cta: 'text-purple-700 dark:text-purple-400 font-bold',
    divider: 'border-purple-100 dark:border-purple-900/60',
  },
  purple: {
    card: 'rounded-[22px] border-2 border-purple-300 dark:border-purple-700/80 bg-gradient-to-b from-[#F3E8FF]/70 via-[#F3E8FF]/20 to-white dark:from-purple-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-purple-400',
    glow: 'bg-purple-400/20 group-hover:bg-purple-400/30',
    iconBox: '!bg-purple-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-purple-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#F3E8FF] text-purple-900 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#F3E8FF] text-purple-900 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-purple-800 dark:text-purple-300',
    title: 'text-purple-800 dark:text-purple-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-purple-700 dark:text-purple-400 font-bold',
    subtext: 'text-purple-700 dark:text-purple-400 font-bold',
    cta: 'text-purple-700 dark:text-purple-400 font-bold',
    divider: 'border-purple-100 dark:border-purple-900/60',
  },
  teal: {
    card: 'rounded-[22px] border-2 border-teal-300 dark:border-teal-700/80 bg-gradient-to-b from-[#CCFBF1]/70 via-[#CCFBF1]/20 to-white dark:from-teal-950/40 dark:via-slate-900 dark:to-slate-950 hover:border-teal-400',
    glow: 'bg-teal-400/20 group-hover:bg-teal-400/30',
    iconBox: '!bg-teal-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-teal-600 !text-white shadow-xs rounded-full',
    tag: 'bg-[#CCFBF1] text-teal-900 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-[#CCFBF1] text-teal-900 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-teal-800 dark:text-teal-300',
    title: 'text-teal-800 dark:text-teal-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-teal-700 dark:text-teal-400 font-bold',
    subtext: 'text-teal-700 dark:text-teal-400 font-bold',
    cta: 'text-teal-700 dark:text-teal-400 font-bold',
    divider: 'border-teal-100 dark:border-teal-900/60',
  },
  slate: {
    card: 'rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80/80 bg-gradient-to-b from-slate-100/70 via-slate-50/30 to-white dark:from-slate-900/60 dark:via-slate-900 dark:to-slate-950 hover:border-slate-400',
    glow: 'bg-slate-400/20 group-hover:bg-slate-400/30',
    iconBox: '!bg-slate-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-slate-600 !text-white shadow-xs rounded-full',
    tag: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-700/80/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-700/80/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    tagHeader: 'text-slate-800 dark:text-slate-300',
    title: 'text-slate-800 dark:text-slate-300',
    val: 'text-slate-900 dark:text-white',
    value: 'text-slate-900 dark:text-white',
    sub: 'text-slate-700 dark:text-slate-400 font-bold',
    subtext: 'text-slate-700 dark:text-slate-400 font-bold',
    cta: 'text-slate-700 dark:text-slate-400 font-bold',
    divider: 'border-emerald-100/80 dark:border-emerald-800/60',
  },
}

function ModernMutabaahKpiCard({
  icon: Icon,
  title,
  label,
  value,
  subtitle,
  subtext,
  description,
  tag,
  badge,
  tone = 'emerald',
  variant,
  ctaText,
  onClick,
  active = false,
  isActive = false,
  className = '',
  trend,
  trendText,
  card,
  ...props
}) {
  return (
    <KpiStatCard
      icon={Icon || card?.icon}
      title={card?.title || title || label}
      value={card?.formattedValue ?? card?.value ?? value}
      description={card?.subtext || subtitle || subtext || description || (trendText ? `${trend ? trend + ' ' : ''}${trendText}` : undefined)}
      badge={card?.badgeText || badge || tag}
      tone={variant || tone || card?.tone || 'emerald'}
      ctaText={ctaText || card?.ctaText || card?.footerLabel}
      onClick={onClick || card?.onClick}
      className={className}
      active={active || isActive}
      trend={trend}
      trendText={trendText}
      card={card}
      {...props}
    />
  )
}

export default function MutabaahEnterprisePage({ resource }) {
 return <MutabaahErrorBoundary><EnterpriseWorkspace resource={resource} /></MutabaahErrorBoundary>
}

function EnterpriseWorkspace({ resource }) {
 const config = configs[resource] || configs.categories
 const queryClient = useQueryClient()
 const [page, setPage] = useState(1)
 const [perPage, setPerPage] = useState(10)
 const [searchInput, setSearchInput] = useState('')
 const [search, setSearch] = useState('')
 const [status, setStatus] = useState('')
 const [categoryId, setCategoryId] = useState('')
 const [programType, setProgramType] = useState('')
 const [educationUnitId, setEducationUnitId] = useState('')
 const [sort, setSort] = useState('created_at')
 const [direction, setDirection] = useState('desc')
 const [selected, setSelected] = useState([])
 const [drawer, setDrawer] = useState(null)
 const [printOptionModalOpen, setPrintOptionModalOpen] = useState(false)
 const importRef = useRef(null)

 useEffect(() => { const timer = setTimeout(() => { setSearch(searchInput); setPage(1) }, 400); return () => clearTimeout(timer) }, [searchInput])
 const params = { search, status, category_id: categoryId, program_type: programType, education_unit_id: educationUnitId, sort, direction, page, per_page: perPage, with_trashed: 1 }
 const listQuery = useQuery({ queryKey: ['mutabaah', resource, params], queryFn: () => mutabaahService.enterpriseList(resource, params), placeholderData: keepPreviousData })
 const optionsQuery = useQuery({ queryKey: ['mutabaah-options'], queryFn: mutabaahService.enterpriseOptions, staleTime: 300_000 })
 const categoryOptions = useMemo(() => [
 { value: '', label: 'Semua Kategori' },
 ...(optionsQuery.data?.categories || []).map((x) => ({ value: String(x.id), label: x.name }))
 ], [optionsQuery.data?.categories])

 const programTypeOptions = [
 { value: '', label: 'Semua Program' },
 { value: 'fullday', label: 'Fullday (Sekolah & Rumah)' },
 { value: 'boarding', label: 'Boarding (Pesantren / Ma’had)' },
 ]

 const filteredUnitsByProgram = useMemo(() => {
 const allUnits = optionsQuery.data?.units || []
 if (!programType) return allUnits
 return allUnits.filter((u) => {
 const prog = String(u.program_type || '').toLowerCase()
 if (prog === programType) return true
 if (!prog) {
 const isBoardingName = /pesantren|ponpes|ma.?had|smait/i.test(`${u.name || ''} ${u.code || ''}`)
 return programType === 'boarding' ? isBoardingName : !isBoardingName
 }
 return false
 })
 }, [optionsQuery.data?.units, programType])

 const educationUnitOptions = useMemo(() => [
 { value: '', label: programType === 'fullday' ? 'Semua Unit Fullday' : programType === 'boarding' ? 'Semua Unit Boarding' : 'Semua Unit Pendidikan' },
 ...filteredUnitsByProgram.map((u) => ({ value: String(u.id), label: u.name }))
 ], [filteredUnitsByProgram, programType])

 const statusOptions = [
 { value: '', label: 'Semua Status' },
 { value: 'active', label: 'Aktif' },
 { value: 'inactive', label: 'Nonaktif' },
 ]

 const perPageOptions = [
 { value: 5, label: '5 per hal' },
 { value: 10, label: '10 per hal' },
 ]
 const rows = listQuery.data?.data || []
 const meta = listQuery.data?.meta || { current_page: 1, last_page: 1, total: 0 }
 const refresh = () => queryClient.invalidateQueries({ queryKey: ['mutabaah', resource] })
 const mutate = useMutation({ mutationFn: ({ id, data }) => id ? mutabaahService.enterpriseUpdate(resource, id, data) : mutabaahService.enterpriseCreate(resource, data), onSuccess: (result) => { setDrawer(null); refresh(); toast('success', result.message) }, onError: showError })

 const handleDeleteRow = async (row) => {
 if (!(await confirmDelete(1)).isConfirmed) return
 try {
 await mutabaahService.enterpriseDelete(resource, row.id)
 refresh()
 toast('success', 'Data dipindahkan ke sampah.')
 } catch (error) {
 showError(error)
 }
 }

 const handleRestoreRow = async (row) => {
 try {
 await mutabaahService.enterpriseRestore(resource, row.id)
 refresh()
 toast('success', 'Data berhasil dipulihkan.')
 } catch (error) {
 showError(error)
 }
 }

 const tableColumns = config.columns.map(([key, label]) => ({
 key,
 label,
 sortable: true,
 render: (row) => <Cell row={row} path={key} resource={resource} />,
 }))

 const exportData = async (format) => {
 try { const response = await mutabaahService.enterpriseExport(resource, format, params); const url = URL.createObjectURL(response.data); const a = document.createElement('a'); a.href = url; a.download = `mutabaah-${resource}.${format}`; a.click(); URL.revokeObjectURL(url) } catch (error) { showError(error) }
 }

 const handlePrintClean = () => {
 setPrintOptionModalOpen(false)
 printCleanTable({
 title: `Laporan ${config.title}`,
 subtitle: `Total Data: ${meta.total || rows.length}`,
 headers: config.columns.map((c) => c[1]),
 rows: rows.map((r) => config.columns.map(([key]) => String(read(r, key) || '-'))),
 })
 }

 const handleDownloadPdfTable = () => {
 setPrintOptionModalOpen(false)
 downloadPdfTable({
 title: `Laporan ${config.title}`,
 subtitle: `Total Data: ${meta.total || rows.length}`,
 headers: config.columns.map((c) => c[1]),
 rows: rows.map((r) => config.columns.map(([key]) => String(read(r, key) || '-'))),
 })
 }

 const importData = async (file) => {
 if (!file) return
 try { const result = await mutabaahService.enterpriseImport(resource, file); refresh(); toast(result.data?.errors?.length ? 'warning' : 'success', result.message) } catch (error) { showError(error) }
 finally { if (importRef.current) importRef.current.value = '' }
 }
 const bulkDelete = async () => {
 if (!selected.length || !(await confirmDelete(selected.length)).isConfirmed) return
 try { await mutabaahService.enterpriseBulkDelete(resource, selected); setSelected([]); refresh(); toast('success', 'Data dipindahkan ke sampah.') } catch (error) { showError(error) }
 }

 const resetFilters = () => {
 setSearchInput('')
 setSearch('')
 setStatus('')
 setCategoryId('')
 setProgramType('')
 setEducationUnitId('')
 setPage(1)
 setPerPage(10)
 }

 return (
 <PageContainer maxW="7xl" className="space-y-6 pb-12">
 {/* 🧭 AppBreadcrumb Navigation */}
 <AppBreadcrumb
 className="print:hidden"
 items={[
 { href: '/dashboard', label: 'Dashboard' },
 { href: '/dashboard/mutabaah', label: 'Mutaba’ah Yaumiyyah' },
 { label: config.title },
 ]}
 />

 {/* ── 1. MODERN VIVID EMERALD HERO HEADER CARD ── */}
      <HeroUiHeader
        title={config.title}
        subtitle={config.subtitle}
        badge="Konfigurasi Mutaba’ah Terpadu"
        icon={BookOpen}
        actions={
          <Button
            type="button"
            variant="create"
            size="sm"
            onClick={() => setDrawer({ mode: "create" })}
            prefixIcon={<Plus className="h-4 w-4 text-white" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm cursor-pointer"
          >
            Tambah {config.title}
          </Button>
        }
      />

      {/* ── 2. KPI CARDS GRID (HERO UI SPECIFICATION) ── */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
 <ModernMutabaahKpiCard
 icon={BookOpen}
 title={`Total ${config.title}`}
 value={meta.total || rows.length}
 subtitle="Data tersimpan di sistem"
 tone="emerald"
 badge="Semua Data"
 active={status === ''}
 onClick={() => setStatus('')}
 />
 <ModernMutabaahKpiCard
 icon={CheckCircle2}
 title="Status Aktif"
 value={rows.filter((r) => r.is_active || r.status === 'active').length}
 subtitle="Siap digunakan santri"
 tone="teal"
 badge="Siap Pakai"
 active={status === 'active'}
 onClick={() => setStatus((prev) => (prev === 'active' ? '' : 'active'))}
 />
 <ModernMutabaahKpiCard
 icon={Layers}
 title="Kategori Master"
 value={optionsQuery.data?.categories?.length || 0}
 subtitle="Kategori agenda mutabaah"
 tone="blue"
 badge="Kategori"
 />
 <ModernMutabaahKpiCard
 icon={Zap}
 title="Template Terintegrasi"
 value={optionsQuery.data?.templates?.length || 0}
 subtitle="Template mutabaah aktif"
 tone="amber"
 badge="Template"
 />
 </div>

 {/* 🧭 CARD MUTABA'AH YAUMIYYAH SUB-NAV */}
 <MutabaahSubNav />

 {/* ── 3. EMERALD DATATABLE CONTAINER ── */}
 <AppDataTable
 title={config.title}
 description={config.subtitle}
 icon={BookOpen}
 countLabel={`${meta.total || rows.length} Data`}
 actions={
 <div className="flex flex-wrap items-center gap-2">
 <input ref={importRef} hidden type="file" accept=".xlsx,.xls,.csv" onChange={(e) => importData(e.target.files?.[0])} />
 <PageToolbarActions
 onImport={() => importRef.current?.click()}
 importLabel="Import Data (Excel/CSV)"
 onExport={() => exportData('xlsx')}
 exportLabel="Export Data (Excel/CSV)"
 onPrint={() => setPrintOptionModalOpen(true)}
 primaryAction={{
 label: `Tambah ${config.title}`,
 onClick: () => setDrawer({ mode: 'create' }),
 }}
 />
 {selected.length > 0 && (
 <SquircleActionButton
 variant="delete"
 label={`Hapus ${selected.length} Terpilih`}
 onClick={bulkDelete}
 />
 )}
 </div>
 }
 search={searchInput}
 onSearchChange={setSearchInput}
 searchPlaceholder={`Cari ${config.title.toLowerCase()}...`}
 filters={
 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 items-end w-full">
 {resource === 'agendas' && (
 <div>
 <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Kategori Agenda</label>
 <HeroUiFilterSelect
 value={categoryId}
 onChange={(val) => { setCategoryId(val); setPage(1) }}
 options={categoryOptions}
 placeholder="Semua Kategori"
 icon={Layers}
 searchable={categoryOptions.length > 5}
 popoverWidth="min-w-[200px]"
 />
 </div>
 )}

 {resource !== 'categories' && (
 <>
 <div>
 <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Program Unit</label>
 <HeroUiFilterSelect
 value={programType}
 onChange={(val) => {
 setProgramType(val)
 setEducationUnitId('')
 setPage(1)
 }}
 options={programTypeOptions}
 placeholder="Semua Program"
 icon={Compass}
 popoverWidth="min-w-[210px]"
 />
 </div>

 <div>
 <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Unit Pendidikan</label>
 <HeroUiFilterSelect
 value={educationUnitId}
 onChange={(val) => { setEducationUnitId(val); setPage(1) }}
 options={educationUnitOptions}
 placeholder="Semua Unit Pendidikan"
 icon={School}
 searchable={educationUnitOptions.length > 5}
 popoverWidth="min-w-[230px]"
 />
 </div>
 </>
 )}

 <div>
 <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Status</label>
 <HeroUiFilterSelect
 value={status}
 onChange={(val) => { setStatus(val); setPage(1) }}
 options={statusOptions}
 placeholder="Semua Status"
 icon={Sparkles}
 popoverWidth="min-w-[160px]"
 />
 </div>

 <div>
 <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tampilkan</label>
 <HeroUiFilterSelect
 value={perPage}
 onChange={(val) => { setPerPage(Number(val)); setPage(1) }}
 options={perPageOptions}
 placeholder="Tampilkan..."
 icon={SlidersHorizontal}
 popoverWidth="min-w-[140px]"
 />
 </div>

 <div>
 <button
 type="button"
 onClick={resetFilters}
 className="w-full h-10 flex items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60 text-xs font-extrabold cursor-pointer transition-colors"
 >
 <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
 </button>
 </div>
 </div>
 }
 showPagination={(meta.last_page || 1) > 1}
 page={page}
 totalPages={meta.last_page || 1}
 totalItems={meta.total || rows.length}
 itemsPerPage={perPage}
 onPageChange={(p) => setPage(p)}
 columns={tableColumns}
 data={rows}
 keyField="id"
 serverControlled={true}
 sortKey={sort}
 sortDir={direction}
 onSortChange={(nextKey, nextDir) => {
 setSort(nextKey)
 setDirection(nextDir)
 setPage(1)
 }}
 isLoading={listQuery.isLoading}
 isError={listQuery.isError}
 onRetry={() => listQuery.refetch()}
 selectedKeys={selected}
 onToggleSelect={setSelected}
 hasActiveFilters={Boolean(search || status || categoryId || programType || educationUnitId)}
 onResetFilters={resetFilters}
 emptyTitle="Belum ada data"
 emptyDescription="Data belum tersedia atau tidak cocok dengan filter aktif."
 emptyActionLabel={`Tambah ${config.title}`}
 emptyActionOnClick={() => setDrawer({ mode: 'create' })}
 onView={(row) => setDrawer({ mode: 'detail', row })}
 onEdit={(row) => setDrawer({ mode: 'edit', row })}
 onDelete={handleDeleteRow}
 canEdit={(row) => !row.trashed}
 canDelete={(row) => !row.trashed}
 extraItems={(row) =>
 resource === 'templates' && !row.trashed
 ? [
 {
 label: 'Susun Agenda',
 icon: <GripVertical className="size-4 text-indigo-500" />,
 onClick: () => setDrawer({ mode: 'items', row }),
 },
 ]
 : row.trashed
 ? [
 {
 label: 'Pulihkan Data',
 icon: <ArchiveRestore className="size-4 text-emerald-500" />,
 onClick: () => handleRestoreRow(row),
 },
 ]
 : []
 }
 />

 {/* Drawers / Modals */}
 <AnimatePresence>
 {drawer && (
 drawer.mode === 'items' ? (
 <TemplateItemsDrawer template={drawer.row} options={optionsQuery.data || {}} close={() => setDrawer(null)} refresh={refresh} />
 ) : (
 <CrudDrawer config={config} state={drawer} resource={resource} options={optionsQuery.data || {}} close={() => setDrawer(null)} onSwitchEdit={(row) => setDrawer({ mode: 'edit', row })} save={(data) => mutate.mutate({ id: drawer.row?.id, data })} saving={mutate.isPending} />
 )
 )}
 </AnimatePresence>

 {/* Modal Cetak Data */}
 <PrintOptionModal
 isOpen={printOptionModalOpen}
 onClose={() => setPrintOptionModalOpen(false)}
 onPrint={handlePrintClean}
 onDownloadPdf={handleDownloadPdfTable}
 title={config.title}
 />
 </PageContainer>
 )
}

class MutabaahErrorBoundary extends Component {
 state = { failed: false }
 static getDerivedStateFromError() { return { failed: true } }
 render() {
 if (this.state.failed) return <div className="p-6"><section className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-6 dark:border-emerald-800/60 dark:bg-[#1B2433]"><ErrorState retry={() => this.setState({ failed: false })} /></section></div>
 return this.props.children
 }
}

function CrudDrawer({ config, state, resource, options, close, onSwitchEdit, save, saving }) {
 const [confirmPayload, setConfirmPayload] = useState(null)
 const schema = useMemo(() => buildFormSchema(config), [config])
 const defaults = state?.row
 ? Object.fromEntries(config.fields.map((f) => [
 f.name,
 f.type === 'date'
 ? normalizeDateInput(state.row[f.name])
 : f.type === 'unit_multi'
 ? (Array.isArray(state.row[f.name]) ? state.row[f.name] : [])
 : (state.row[f.name] ?? (f.type === 'boolean' ? true : '')),
 ]))
 : blank(config)
 const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults })
 const selectedUnit = options.units?.find((u) => u.id === watch('education_unit_id'))
 const boarding = /pesantren|ma.?had/i.test(selectedUnit?.name || '')
 const isDetailMode = state?.mode === 'detail'
 const isEditMode = state?.mode === 'edit'

 const handleInvalidSubmit = (formErrors) => {
 const messages = Object.values(formErrors || {})
 .map((item) => item?.message)
 .filter(Boolean)
 if (!messages.length) return
 Swal.fire({
 icon: 'warning',
 title: 'Lengkapi Data Wajib',
 html: `<div class="text-left text-xs space-y-1"><p class="font-semibold mb-2">Field berikut wajib diisi atau dipilih sebelum menyimpan:</p><ul class="list-disc pl-4 space-y-1 text-rose-700 font-semibold">${messages.map((m) => `<li>${m}</li>`).join('')}</ul></div>`,
 confirmButtonText: 'Periksa Form',
 confirmButtonColor: '#059669',
 })
 }

 const handleConfirmSave = () => {
 if (!confirmPayload) return
 const payload = confirmPayload
 setConfirmPayload(null)
 save(payload)
 }

 return (
 <>
 <AppModal
 isOpen={Boolean(state)}
 onClose={close}
 badge="Mutaba’ah Yaumiyyah"
 title={`${state?.mode === 'create' ? 'Tambah' : isDetailMode ? 'Detail' : 'Edit'} ${config.title}`}
 description={config.subtitle}
 icon={state?.mode === 'create' ? Plus : isDetailMode ? Eye : Pencil}
 maxWidth="max-w-3xl"
 zIndex="z-[70]"
 footer={
 <div className="flex w-full items-center justify-end gap-2.5">
 <button
 type="button"
 onClick={close}
 className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
 >
 {isDetailMode ? 'Tutup' : 'Batal'}
 </button>
 {isDetailMode && !state?.row?.trashed && onSwitchEdit && (
 <button
 type="button"
 onClick={() => onSwitchEdit(state.row)}
 className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 cursor-pointer"
 >
 <Pencil className="size-3.5" /> Ubah Data
 </button>
 )}
 {!isDetailMode && (
 <button
 type="submit"
 form="mutabaah-enterprise-form"
 disabled={saving}
 className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 cursor-pointer"
 >
 {saving && <Loader2 className="size-4 animate-spin" />} {isEditMode ? 'Simpan Perubahan' : 'Simpan Data'}
 </button>
 )}
 </div>
 }
 >
 {state && isDetailMode ? (
 <DetailView config={config} row={state.row} resource={resource} options={options} />
 ) : state ? (
 <form id="mutabaah-enterprise-form" className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={handleSubmit((data) => setConfirmPayload(data), handleInvalidSubmit)}>
 {config.fields.filter((field) => !field.conditional || (field.conditional === 'boarding' ? boarding : !boarding)).map((field) => (
 <FormField key={field.name} field={field} register={register} setValue={setValue} watch={watch} error={errors[field.name]?.message} options={options} disabled={false} />
 ))}
 </form>
 ) : null}
 </AppModal>

 <AnimatePresence>
 {confirmPayload && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
 >
 <motion.div
 initial={{ opacity: 0, scale: 0.94, y: 12 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.94, y: 12 }}
 transition={{ type: 'spring', stiffness: 320, damping: 26 }}
 className="w-full max-w-md overflow-hidden rounded-3xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] shadow-2xl shadow-emerald-950/20"
 >
 <div className={`h-1.5 ${isEditMode ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500' : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600'}`} />
 <div className="p-6">
 <div className="flex items-start gap-3.5">
 <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border shadow-md ${isEditMode ? 'bg-amber-500 border-amber-400 text-white' : 'bg-emerald-600 border-emerald-500 text-white'}`}>
 {isEditMode ? <Pencil className="size-5" /> : <Plus className="size-5" />}
 </div>
 <div className="min-w-0 flex-1">
 <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider mb-1.5 ${isEditMode ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'}`}>
 <Sparkles className="size-3" /> {isEditMode ? 'Update Data' : 'Data Baru'}
 </span>
 <h3 className="text-base font-black text-slate-900 dark:text-white">
 {isEditMode ? `Simpan Perubahan ${config.title}?` : `Simpan ${config.title} Baru?`}
 </h3>
 <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
 {isEditMode ? 'Pastikan seluruh perubahan data sudah sesuai sebelum diperbarui.' : 'Data baru akan ditambahkan ke daftar dan aktif digunakan sesuai status.'}
 </p>
 </div>
 </div>

 <div className="mt-4 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/30 px-4 py-3 text-xs">
 <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Target Data</div>
 <div className="mt-0.5 font-black text-slate-900 dark:text-white truncate">
 {confirmPayload.name || confirmPayload.code || config.title}
 </div>
 </div>

 <div className="mt-5 flex items-center justify-end gap-2.5">
 <button
 type="button"
 onClick={() => setConfirmPayload(null)}
 className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
 >
 Periksa Lagi
 </button>
 <button
 type="button"
 disabled={saving}
 onClick={handleConfirmSave}
 className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 cursor-pointer"
 >
 {saving && <Loader2 className="size-4 animate-spin" />} {isEditMode ? 'Ya, Perbarui' : 'Ya, Simpan'}
 </button>
 </div>
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>
 </>
 )
}

function DetailView({ config, row = {}, resource, options = {} }) {
 const normIcon = String(row.icon || '').toLowerCase().replace(/[^a-z0-9]/g, '')
 const iconOpt = MUTABAAH_ICON_OPTIONS.find((opt) => opt.value.toLowerCase().replace(/[^a-z0-9]/g, '') === normIcon)
 const HeaderIcon = iconOpt?.Icon || (resource === 'categories' ? Layers : BookOpen)
 const hexColor = /^#[0-9A-Fa-f]{6}$/.test(String(row.color || '')) ? row.color : '#059669'
 const isActive = row.is_active !== undefined ? Boolean(row.is_active) : row.status === 'active'
 const rawScope = String(row.activity_scope || row.input_rules?.activity_scope || row.metadata?.activity_scope || '').toLowerCase()
 const scopeBadge = rawScope ? (SCOPE_BADGES[rawScope] || { label: rawScope, cls: 'bg-slate-100 text-slate-700' }) : null

 const resolveDetailValue = (field) => {
 const val = row[field.name]
 if (field.type === 'boolean') return Boolean(val) ? 'Ya / Aktif' : 'Tidak / Nonaktif'
 if (field.type === 'date') return val ? dateText(val) : '-'
 if (field.type === 'activity_scope') return scopeBadge?.label || '-'
 if (field.type === 'input_type') return INPUT_TYPE_LABELS[val?.value || val] || val || '-'
 if (field.type === 'status') return val === 'active' ? 'Aktif' : 'Nonaktif'
 if (field.type === 'categories') return row.category?.name || options.categories?.find((x) => String(x.id) === String(val))?.name || '-'
 if (field.type === 'units') return row.education_unit?.name || options.units?.find((x) => String(x.id) === String(val))?.name || 'Semua Unit'
 if (field.type === 'templates') return row.template?.name || options.templates?.find((x) => String(x.id) === String(val))?.name || '-'
 if (field.type === 'employees') return row.employee?.nama_lengkap || options.employees?.find((x) => String(x.id) === String(val))?.nama_lengkap || '-'
 if (field.type === 'classes') return row.kelas?.name || row.rombel?.nama_kelas || options.classes?.find((x) => String(x.id) === String(val))?.nama_kelas || '-'
 if (field.type === 'students') return row.student?.full_name || options.students?.find((x) => String(x.id) === String(val))?.full_name || '-'
 if (field.type === 'academic_years') return row.academic_year?.name || options.academic_years?.find((x) => String(x.id) === String(val))?.name || '-'
 if (field.type === 'semesters') return row.semester?.name || options.semesters?.find((x) => String(x.id) === String(val))?.name || '-'
 if (field.type === 'icon_picker') return iconOpt ? `${iconOpt.label} (${iconOpt.value})` : (val || 'Ikon Default')
 if (field.type === 'color_picker') return /^#[0-9A-Fa-f]{6}$/.test(String(val || '')) ? String(val).toUpperCase() : '#059669'
 return val?.value || val || '-'
 }

 return (
 <div className="space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/30 p-4">
 <div className="flex items-center gap-3.5 min-w-0">
 <div
 className="flex size-12 shrink-0 items-center justify-center rounded-2xl border shadow-xs"
 style={{ color: hexColor, borderColor: `${hexColor}40`, backgroundColor: `${hexColor}16` }}
 >
 <HeaderIcon className="size-6" />
 </div>
 <div className="min-w-0">
 <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
 {row.name || row.template?.name || row.employee?.nama_lengkap || config.title}
 </h4>
 <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
 {row.code && <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{row.code}</span>}
 {row.category?.name && <span>• {row.category.name}</span>}
 </div>
 </div>
 </div>
 <div className="flex flex-wrap items-center gap-2">
 {scopeBadge && (
 <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-extrabold ${scopeBadge.cls}`}>
 {scopeBadge.label}
 </span>
 )}
 {(row.is_active !== undefined || row.status !== undefined) && (
 <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-extrabold ${
 isActive ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
 }`}>
 {isActive ? 'Aktif' : 'Nonaktif'}
 </span>
 )}
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {config.fields.map((field) => {
 const FieldIcon = resolveFieldIcon(field)
 if (field.type === 'unit_multi') {
 const unitObjs = Array.isArray(row.education_units) && row.education_units.length > 0
 ? row.education_units
 : (Array.isArray(row.education_unit_ids) ? (options.units || []).filter((u) => row.education_unit_ids.includes(u.id)) : [])
 return (
 <div key={field.name} className="sm:col-span-2 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/70 p-3.5">
 <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2">
 <FieldIcon className="size-3.5 shrink-0" />
 <span>{field.label}</span>
 </div>
 {unitObjs.length > 0 ? (
 <div className="flex flex-wrap gap-1.5">
 {unitObjs.map((u) => (
 <span key={u.id} className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 px-2.5 py-1 text-xs font-bold text-emerald-900 dark:text-emerald-200">
 <School className="size-3 text-emerald-600" /> {u.name}
 </span>
 ))}
 </div>
 ) : (
 <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
 {rawScope === 'boarding' ? 'Berlaku untuk seluruh unit Boarding / Ponpes' : rawScope ? 'Berlaku untuk seluruh unit Fullday' : 'Semua Unit Pendidikan'}
 </span>
 )}
 </div>
 )
 }

 const isWide = field.type === 'textarea' || field.type === 'boolean'
 return (
 <div key={field.name} className={`${isWide ? 'sm:col-span-2' : ''} rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/70 p-3.5`}>
 <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
 <FieldIcon className="size-3.5 shrink-0" />
 <span>{field.label}</span>
 </div>
 {field.type === 'color_picker' ? (
 <div className="flex items-center gap-2">
 <span className="size-5 rounded-md border border-black/10 shadow-2xs" style={{ backgroundColor: hexColor }} />
 <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">{resolveDetailValue(field)}</span>
 </div>
 ) : field.type === 'icon_picker' ? (
 <div className="flex items-center gap-2">
 <HeaderIcon className="size-4" style={{ color: hexColor }} />
 <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{resolveDetailValue(field)}</span>
 </div>
 ) : (
 <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
 {resolveDetailValue(field)}
 </div>
 )}
 </div>
 )
 })}
 </div>
 </div>
 )
}

function FormField({ field, register, setValue, watch, error, options, disabled }) {
 const [iconPickerOpen, setIconPickerOpen] = useState(false)
 const [iconSearch, setIconSearch] = useState('')
 const iconPickerRef = useRef(null)
 const FieldIcon = resolveFieldIcon(field)

 useEffect(() => {
 if (!iconPickerOpen) return
 const handleOutside = (e) => {
 if (iconPickerRef.current && !iconPickerRef.current.contains(e.target)) {
 setIconPickerOpen(false)
 }
 }
 document.addEventListener('mousedown', handleOutside)
 return () => document.removeEventListener('mousedown', handleOutside)
 }, [iconPickerOpen])

 if (field.type === 'unit_multi') {
 const selectedIds = Array.isArray(watch ? watch(field.name) : []) ? watch(field.name) : []
 const currentScope = String((watch ? watch('activity_scope') : '') || '').toLowerCase()
 const expectedProgram = currentScope === 'boarding' ? 'boarding' : (currentScope === 'school' || currentScope === 'home' ? 'fullday' : '')
 const availableUnits = (options.units || []).filter((u) => {
 if (!expectedProgram) return true
 const prog = String(u.program_type || '').toLowerCase()
 if (prog) return prog === expectedProgram
 const isBoardingName = /pesantren|ponpes|ma.?had|smait/i.test(`${u.name || ''} ${u.code || ''}`)
 return expectedProgram === 'boarding' ? isBoardingName : !isBoardingName
 })
 const toggleUnit = (uid) => {
 const next = selectedIds.includes(uid)
 ? selectedIds.filter((id) => id !== uid)
 : [...selectedIds, uid]
 setValue?.(field.name, next, { shouldValidate: true, shouldDirty: true })
 }
 return (
 <div className="md:col-span-2 rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/35 dark:bg-emerald-950/20 p-3.5">
 <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
 <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300">
 <School className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}</span>
 </label>
 <button
 type="button"
 onClick={() => setValue?.(field.name, [], { shouldValidate: true, shouldDirty: true })}
 className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer ${
 selectedIds.length === 0
 ? 'bg-emerald-600 text-white shadow-xs'
 : 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
 }`}
 >
 {expectedProgram === 'boarding' ? 'Semua Unit Boarding' : expectedProgram === 'fullday' ? 'Semua Unit Fullday' : 'Semua Unit'}
 </button>
 </div>
 <div className="flex flex-wrap gap-1.5">
 {availableUnits.map((unit) => {
 const active = selectedIds.includes(unit.id)
 return (
 <button
 key={unit.id}
 type="button"
 onClick={() => toggleUnit(unit.id)}
 className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer border ${
 active
 ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
 : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-[#b6f6d9] dark:border-emerald-700/80 hover:border-emerald-500'
 }`}
 >
 {active && <Check className="size-3 shrink-0" />}
 <span>{unit.name}</span>
 </button>
 )
 })}
 </div>
 <p className="mt-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
 {selectedIds.length === 0
 ? `Berlaku otomatis untuk seluruh unit ${expectedProgram === 'boarding' ? 'Boarding' : expectedProgram === 'fullday' ? 'Fullday' : 'terkait'}.`
 : `${selectedIds.length} unit pendidikan dipilih khusus untuk agenda ini.`}
 </p>
 </div>
 )
 }

 if (field.type === 'boolean') {
 return (
 <div className="md:col-span-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 px-3.5 py-2.5">
 <label className="flex items-center gap-2.5 text-xs font-extrabold text-slate-800 dark:text-slate-200 cursor-pointer">
 <input disabled={disabled} type="checkbox" className="size-4 rounded border-emerald-400 accent-emerald-600 focus:ring-emerald-500" {...register(field.name)} />
 <FieldIcon className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}</span>
 </label>
 </div>
 )
 }

 if (field.type === 'textarea') {
 return (
 <div className="md:col-span-2">
 <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
 <FieldIcon className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}</span>
 </label>
 <textarea disabled={disabled} rows={3} className="w-full p-3.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none leading-relaxed shadow-xs transition-all" {...register(field.name)} />
 {error && <em className="text-xs text-rose-500 mt-1 block">{error}</em>}
 </div>
 )
 }

 if (field.type === 'icon_picker') {
 const rawVal = watch ? watch(field.name) : ''
 const rawColor = watch ? watch('color') : ''
 const normalizedVal = String(rawVal || '').toLowerCase().replace(/[^a-z0-9]/g, '')
 const selectedIconOpt = MUTABAAH_ICON_OPTIONS.find(
 (opt) => opt.value.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedVal
 )
 const SelectedIcon = selectedIconOpt?.Icon || Sparkles
 const previewColor = /^#[0-9A-Fa-f]{6}$/.test(String(rawColor || '')) ? rawColor : '#059669'

 return (
 <div className="relative" ref={iconPickerRef}>
 <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
 <FieldIcon className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}</span>
 </label>
 <button
 type="button"
 disabled={disabled}
 onClick={() => {
 if (!disabled) {
 setIconPickerOpen((prev) => !prev)
 setIconSearch('')
 }
 }}
 className={`w-full h-10 flex items-center justify-between rounded-xl border-2 px-3 text-xs font-bold transition-all text-left ${
 disabled
 ? 'bg-slate-100 dark:bg-slate-800/60 border-emerald-200/80 dark:border-emerald-800/60 text-slate-400 cursor-not-allowed'
 : 'border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-emerald-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs cursor-pointer'
 }`}
 >
 <span className="flex items-center gap-2.5 truncate">
 <span
 className="flex size-6 items-center justify-center rounded-lg border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/40 shrink-0"
 style={selectedIconOpt ? { color: previewColor, borderColor: `${previewColor}40`, backgroundColor: `${previewColor}14` } : undefined}
 >
 <SelectedIcon className="size-3.5" />
 </span>
 <span className={selectedIconOpt ? 'truncate' : 'text-slate-400 dark:text-slate-500 truncate'}>
 {selectedIconOpt ? `${selectedIconOpt.label} (${selectedIconOpt.value})` : 'Pilih Ikon...'}
 </span>
 </span>
 <ChevronDown className={`size-4 text-slate-400 shrink-0 transition-transform ${iconPickerOpen ? 'rotate-180 text-emerald-600' : ''}`} />
 </button>
 <AnimatePresence>
 {iconPickerOpen && (
 <motion.div
 initial={{ opacity: 0, scale: 0.96, y: -4 }}
 animate={{ opacity: 1, scale: 1, y: 0 }}
 exit={{ opacity: 0, scale: 0.96, y: -4 }}
 transition={{ duration: 0.15 }}
 className="absolute left-0 right-0 top-full mt-1.5 z-[95] rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-[#182232] shadow-2xl p-2.5"
 >
 <div className="relative mb-2">
 <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-emerald-600 dark:text-emerald-400" />
 <input
 type="text"
 value={iconSearch}
 onChange={(e) => setIconSearch(e.target.value)}
 placeholder={`Cari ${MUTABAAH_ICON_OPTIONS.length} ikon...`}
 className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-slate-900 text-[11px] font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
 />
 </div>
 <div className="grid grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
 {MUTABAAH_ICON_OPTIONS.filter((opt) => {
 const q = iconSearch.trim().toLowerCase()
 if (!q) return true
 return opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
 }).map((opt) => {
 const ItemIcon = opt.Icon
 const isSelected = selectedIconOpt?.value === opt.value
 return (
 <button
 key={opt.value}
 type="button"
 onClick={() => {
 setValue?.(field.name, opt.value, { shouldValidate: true, shouldDirty: true })
 setIconPickerOpen(false)
 }}
 className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-bold transition-all cursor-pointer ${
 isSelected
 ? 'bg-emerald-600 text-white shadow-xs'
 : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-700'
 }`}
 >
 <ItemIcon className="size-4 shrink-0" style={!isSelected ? { color: previewColor } : undefined} />
 <span className="truncate">{opt.label}</span>
 </button>
 )
 })}
 </div>
 {rawVal && (
 <button
 type="button"
 onClick={() => {
 setValue?.(field.name, '', { shouldValidate: true, shouldDirty: true })
 setIconPickerOpen(false)
 }}
 className="mt-2 w-full rounded-lg border border-slate-200 dark:border-slate-700 py-1.5 text-[11px] font-bold text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
 >
 Kosongkan Pilihan Ikon
 </button>
 )}
 </motion.div>
 )}
 </AnimatePresence>
 {error && <em className="text-xs text-rose-500 mt-1 block">{error}</em>}
 </div>
 )
 }

 if (field.type === 'color_picker') {
 const rawColor = String((watch ? watch(field.name) : '') || '').trim()
 const validHex = /^#[0-9A-Fa-f]{6}$/.test(rawColor) ? rawColor.toUpperCase() : '#059669'

 return (
 <div>
 <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
 <FieldIcon className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}</span>
 </label>
 <div className="min-h-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-2.5 py-1.5 shadow-xs">
 <div className="flex flex-wrap items-center gap-1.5">
 {MUTABAAH_HEX_COLORS.map((preset) => {
 const isActive = validHex === preset.hex.toUpperCase()
 return (
 <button
 key={preset.hex}
 type="button"
 disabled={disabled}
 title={`${preset.name} (${preset.hex})`}
 onClick={() => !disabled && setValue?.(field.name, preset.hex, { shouldValidate: true, shouldDirty: true })}
 className={`relative flex size-6 items-center justify-center rounded-lg border transition-transform cursor-pointer ${
 isActive
 ? 'scale-110 ring-2 ring-emerald-500 ring-offset-1 dark:ring-offset-slate-900 border-white'
 : 'border-white/50 hover:scale-105'
 } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
 style={{ backgroundColor: preset.hex }}
 >
 {isActive && <Check className="size-3.5 text-white drop-shadow" />}
 </button>
 )
 })}
 </div>
 <div className="flex items-center gap-1.5 shrink-0">
 <label
 title="Pilih warna hexa custom"
 className={`relative flex size-7 items-center justify-center rounded-lg border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 overflow-hidden ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-emerald-500'}`}
 >
 <Palette className="size-3.5 text-emerald-700 dark:text-emerald-300 pointer-events-none" />
 <input
 type="color"
 disabled={disabled}
 value={validHex}
 onChange={(e) => setValue?.(field.name, e.target.value.toUpperCase(), { shouldValidate: true, shouldDirty: true })}
 className="absolute inset-0 opacity-0 cursor-pointer"
 />
 </label>
 <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1 text-[11px] font-black font-mono text-slate-700 dark:text-slate-200">
 <span className="size-2.5 rounded-full border border-black/10" style={{ backgroundColor: validHex }} />
 {rawColor ? validHex : 'HEX'}
 </span>
 </div>
 </div>
 {error && <em className="text-xs text-rose-500 mt-1 block">{error}</em>}
 </div>
 )
 }

 const watchedUnitId = String((watch ? watch('education_unit_id') : '') || '')
 const watchedKelasId = String((watch ? (watch('kelas_id') || watch('rombel_id')) : '') || '')
 const watchedYearId = String((watch ? watch('academic_year_id') : '') || '')

 const filteredClasses = watchedUnitId
 ? (options.classes || []).filter((x) => String(x.unit_pendidikan_id) === watchedUnitId)
 : []
 const filteredStudents = watchedUnitId
 ? (options.students || []).filter((x) => {
 if (String(x.unit_id) !== watchedUnitId) return false
 if (watchedKelasId) return String(x.kelas_id || x.class_id || '') === watchedKelasId
 return true
 })
 : []
 const filteredSemesters = watchedYearId
 ? (options.semesters || []).filter((x) => String(x.academic_year_id) === watchedYearId)
 : (options.semesters || [])
 const filteredTemplates = watchedUnitId
 ? (options.templates || []).filter((x) => !x.education_unit_id || String(x.education_unit_id) === watchedUnitId)
 : (options.templates || [])

 const maps = {
 categories: options.categories?.map((x) => [x.id, `${x.code} — ${x.name}`]) || [],
 units: options.units?.map((x) => [x.id, x.name]) || [],
 templates: (filteredTemplates.length > 0 ? filteredTemplates : (options.templates || [])).map((x) => [x.id, `${x.code} — ${x.name}`]),
 employees: options.employees?.map((x) => [x.id, `${x.nama_lengkap}${x.niy ? ` (${x.niy})` : ''}`]) || [],
 classes: filteredClasses.map((x) => [x.id, x.nama_kelas]),
 students: filteredStudents.map((x) => [x.id, `${x.full_name}${x.nis ? ` (${x.nis})` : ''}`]),
 semesters: filteredSemesters.map((x) => [x.id, x.name]),
 academic_years: options.academic_years?.map((x) => [x.id, x.name]) || [],
 status: [['active', 'Aktif'], ['inactive', 'Nonaktif']],
 activity_scope: [['school', 'Di Sekolah (Fullday — Guru/Ustadz)'], ['home', 'Di Rumah (Fullday — Orang Tua)'], ['boarding', 'Di Asrama / Boarding (Ponpes — Musyrif)']],
 input_type: [['status', 'Status'], ['yes_no', 'Ya / Tidak'], ['checklist', 'Checklist'], ['number', 'Angka'], ['duration', 'Durasi'], ['pages', 'Halaman'], ['verses', 'Ayat'], ['text', 'Teks']],
 supervisor_type: [['pembimbing', 'Pembimbing'], ['wali_kelas', 'Wali Kelas'], ['guru_pai', 'Guru PAI'], ['guru_tahfizh', 'Guru Tahfizh'], ['musyrif', 'Musyrif'], ['musyrifah', 'Musyrifah']],
 }

 if (maps[field.type]) {
 const val = watch ? watch(field.name) : undefined
 const isWaitingUnit = (field.type === 'classes' || field.type === 'students') && !watchedUnitId
 const isWaitingYear = field.type === 'semesters' && !watchedYearId && (options.academic_years?.length || 0) > 0
 const placeholderText = isWaitingUnit
 ? '-- Pilih Unit Pendidikan Dulu --'
 : isWaitingYear
 ? '-- Pilih Tahun Ajaran Dulu --'
 : `Pilih ${field.label}...`
 const selectOptions = [
 { value: '', label: placeholderText },
 ...maps[field.type].map(([id, name]) => ({ value: String(id), label: name }))
 ]
 return (
 <div>
 <HeroUiModalSelect
 label={field.label}
 required={field.required}
 icon={FieldIcon}
 value={val !== undefined && val !== null ? String(val) : ''}
 disabled={disabled || isWaitingUnit || isWaitingYear}
 options={selectOptions}
 placeholder={placeholderText}
 searchable={selectOptions.length > 5}
 onChange={(newVal) => {
 if (setValue) {
 setValue(field.name, newVal, { shouldValidate: true, shouldDirty: true })
 if (field.name === 'education_unit_id') {
 const unitObj = (options.units || []).find((u) => String(u.id) === String(newVal))
 if (unitObj?.level) {
 setValue('education_level', unitObj.level, { shouldDirty: true })
 }
 setValue('kelas_id', '', { shouldDirty: true })
 setValue('rombel_id', '', { shouldDirty: true })
 setValue('student_id', '', { shouldDirty: true })
 } else if (field.name === 'kelas_id' || field.name === 'rombel_id') {
 setValue('student_id', '', { shouldDirty: true })
 } else if (field.name === 'academic_year_id') {
 setValue('semester_id', '', { shouldDirty: true })
 }
 }
 }}
 />
 {error && <em className="text-xs text-rose-500 mt-1 block">{error}</em>}
 </div>
 )
 }

 return (
 <div>
 <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
 <FieldIcon className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
 <span>{field.label}{field.required && <span className="text-rose-500 ml-0.5">*</span>}</span>
 </label>
 <div className="relative">
 <FieldIcon className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 ${error ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`} />
 <input
 disabled={disabled}
 readOnly={field.name === 'education_level'}
 placeholder={field.name === 'education_level' ? 'Otomatis dari Unit Pendidikan' : undefined}
 type={field.type}
 step={field.type === 'number' ? '0.01' : undefined}
 className={`w-full h-10 pl-9 pr-3.5 rounded-xl border-2 text-xs font-bold placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none shadow-xs transition-all ${
 error
 ? 'border-rose-400 bg-rose-50/50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/30 dark:text-rose-100 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
 : field.name === 'education_level'
 ? 'border-[#b6f6d9] dark:border-emerald-700/80 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-not-allowed'
 : 'border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
 }`}
 {...register(field.name, { valueAsNumber: field.type === 'number' })}
 />
 </div>
 {error && <em className="text-xs text-rose-500 mt-1 block">{error}</em>}
 </div>
 )
}

 function TemplateItemsDrawer({ template, options, close, refresh }) {
  const [items, setItems] = useState(template.items || [])
  const [agendaId, setAgendaId] = useState('')
  const unitObj = useMemo(() => {
    const uId = template?.education_unit_id || template?.education_unit?.id
    return (options.units || []).find((u) => String(u.id) === String(uId)) || template?.education_unit || null
  }, [template, options.units])
  const isBoardingUnit = useMemo(() => {
    if (!unitObj) return false
    const prog = String(unitObj.program_type || '').toLowerCase()
    if (prog === 'boarding') return true
    if (prog === 'fullday') return false
    const txt = `${unitObj.name || ''} ${unitObj.code || ''} ${unitObj.level || ''}`.toUpperCase()
    return txt.includes('PONPES') || txt.includes('PESANTREN') || txt.includes('MAHAD') || txt.includes('BOARDING')
  }, [unitObj])
 const update = async (item, changes) => { try { await mutabaahService.templateItemUpdate(item.id, changes); setItems((old) => old.map((x) => x.id === item.id ? { ...x, ...changes } : x)); toast('success', 'Item diperbarui.') } catch (error) { showError(error) } }
 const move = async (index, offset) => { const target = index + offset; if (target < 0 || target >= items.length) return; const next = [...items]; [next[index], next[target]] = [next[target], next[index]]; setItems(next); await mutabaahService.templateReorder(template.id, next.map((item, i) => ({ id: item.id, sort_order: i + 1 }))) }
 const add = async () => { if (!agendaId) return; try { const result = await mutabaahService.templateItemCreate(template.id, { agenda_item_id: agendaId, sort_order: items.length + 1, weight: 1, is_required: true, requires_parent_signature: false, is_active: true }); setItems([...items, result.data]); setAgendaId(''); toast('success', result.message) } catch (error) { showError(error) } }

 const availableAgendaOptions = useMemo(() => [
 { value: '', label: 'Pilih agenda...' },
 ...(options.agendas || [])
 .filter((a) => !items.some((i) => i.agenda_item_id === a.id))
 .filter((a) => {
   const sc = a.activity_scope || 'school'
   return isBoardingUnit ? sc === 'boarding' : sc !== 'boarding'
 })
 .map((a) => {
   const scopeTag = a.activity_scope === 'boarding' ? 'Di Asrama' : a.activity_scope === 'home' ? 'Di Rumah' : 'Di Sekolah'
   return { value: String(a.id), label: `${a.code} — ${a.name} [${scopeTag}]` }
 })
 ], [options.agendas, items, isBoardingUnit])

 return (
 <AppModal
 isOpen={Boolean(template)}
 onClose={close}
 badge="Detail Template"
 title={template?.name}
 icon={GripVertical}
 maxWidth="max-w-2xl"
 zIndex="z-[70]"
 footer={
 <div className="flex w-full justify-end">
 <button
 type="button"
 onClick={() => { refresh(); close() }}
 className="inline-flex h-9.5 items-center justify-center rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 cursor-pointer"
 >
 Selesai
 </button>
 </div>
 }
 >
 {template && (
 <div className="space-y-3">
 <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${isBoardingUnit ? 'border-purple-200 bg-purple-50/80 text-purple-900 dark:border-purple-800/60 dark:bg-purple-950/30 dark:text-purple-200' : 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'}`}>
   Unit: <span className="font-black">{unitObj?.name || 'Semua Unit'}</span> —{' '}
   {isBoardingUnit
     ? 'Mode Boarding / Ponpes (seluruh agenda otomatis berlingkup Di Asrama / Ponpes)'
     : 'Mode Fullday (mendukung lingkup Di Rumah & Di Sekolah)'}
 </div>
 <div className="flex items-center gap-2 mb-4">
 <div className="flex-1">
 <HeroUiFilterSelect
 value={agendaId}
 onChange={(val) => setAgendaId(val)}
 options={availableAgendaOptions}
 placeholder="Pilih agenda..."
 searchable={true}
 className="w-full"
 popoverWidth="w-full min-w-[280px]"
 />
 </div>
 <Button variant="primary" size="sm" onClick={add} className="cursor-pointer h-10 px-4 rounded-xl shrink-0"><Plus className="size-4 mr-1" /> Tambah</Button>
 </div>

 {items.map((item, index) => (
 <article className="flex items-center gap-3 p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50 dark:border-emerald-800/60 dark:bg-slate-800/40 text-xs" key={item.id}>
 <div className="flex items-center gap-1.5 font-bold text-slate-400">
 <GripVertical className="size-4" />
 <span>{index + 1}</span>
 </div>
 <div className="flex-1 min-w-0">
 <b className="block font-bold text-slate-800 dark:text-slate-200 truncate">{item.agenda_item?.name || item.agendaItem?.name || '-'}</b>
 <small className="text-[10px] text-slate-400">{item.agenda_item?.category?.name || 'Agenda template'}</small>
 </div>
 <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Bobot
 <input type="number" defaultValue={item.weight} onBlur={(e) => update(item, { weight: Number(e.target.value) })} className="w-14 ml-1 rounded border-2 border-[#b6f6d9] dark:border-emerald-800/60 p-1 text-center font-bold text-slate-800 dark:border-emerald-700/80 dark:bg-slate-800 dark:text-white" />
 </label>
 <div className="flex items-center gap-1">
 <button disabled={!index} onClick={() => move(index, -1)} className="p-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-30 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"><ArrowUp className="size-3" /></button>
 <button disabled={index === items.length - 1} onClick={() => move(index, 1)} className="p-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-30 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:text-emerald-300 cursor-pointer"><ArrowDown className="size-3" /></button>
 <button onClick={async () => { await mutabaahService.templateItemDelete(item.id); setItems(items.filter((x) => x.id !== item.id)) }} className="p-1 rounded border border-emerald-200/80 dark:border-emerald-800/60 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-emerald-800/60 dark:bg-rose-950/40 cursor-pointer"><Trash2 className="size-3" /></button>
 </div>
 </article>
 ))}

 {!items.length && <EmptyState onCreate={() => null} compact />}
 </div>
 )}
 </AppModal>
 )
}

const SCOPE_BADGES = {
 school: { label: 'Di Sekolah', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300' },
 home: { label: 'Di Rumah', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300' },
 boarding: { label: 'Di Asrama', cls: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300' },
}

const INPUT_TYPE_LABELS = {
 status: 'Status',
 yes_no: 'Ya / Tidak',
 checklist: 'Checklist',
 number: 'Angka',
 duration: 'Durasi',
 pages: 'Halaman',
 verses: 'Ayat',
 text: 'Teks',
}

function Cell({ row, path, resource }) {
 if (path === 'name') {
 const normIcon = String(row.icon || '').toLowerCase().replace(/[^a-z0-9]/g, '')
 const iconOpt = MUTABAAH_ICON_OPTIONS.find((opt) => opt.value.toLowerCase().replace(/[^a-z0-9]/g, '') === normIcon)
 const RowIcon = iconOpt?.Icon || (resource === 'categories' ? Layers : BookOpen)
 const iconColor = /^#[0-9A-Fa-f]{6}$/.test(String(row.color || '')) ? row.color : '#059669'
 const subParts = [row.code]
 if (resource === 'agendas' && row.category?.name) subParts.push(row.category.name)
 return (
 <div className="flex items-center gap-2.5 min-w-0">
 <span
 className="flex size-8 shrink-0 items-center justify-center rounded-xl border"
 style={{ color: iconColor, borderColor: `${iconColor}40`, backgroundColor: `${iconColor}14` }}
 title={iconOpt ? `${iconOpt.label} (${iconColor})` : iconColor}
 >
 <RowIcon className="size-4" />
 </span>
 <div className="min-w-0">
 <div className="font-bold text-slate-900 dark:text-white truncate">{row.name || '-'}</div>
 <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
 {subParts.filter(Boolean).map((part, idx) => (
 <span key={idx} className={idx === 0 ? 'font-mono font-semibold text-emerald-700 dark:text-emerald-400' : 'truncate'}>
 {idx > 0 ? `• ${part}` : part}
 </span>
 ))}
 </div>
 </div>
 </div>
 )
 }

 if (path === 'activity_scope') {
 const rawScope = String(row.activity_scope || row.input_rules?.activity_scope || row.metadata?.activity_scope || 'school').toLowerCase()
 const badge = SCOPE_BADGES[rawScope] || { label: rawScope, cls: 'bg-slate-100 text-slate-700' }
 const unitList = Array.isArray(row.education_units) ? row.education_units : []
 return (
 <div className="space-y-1">
 <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
 {badge.label}
 </span>
 <div className="flex flex-wrap gap-1">
 {unitList.length > 0 ? (
 unitList.slice(0, 2).map((u) => (
 <span key={u.id} className="inline-flex items-center rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
 {u.code || u.name}
 </span>
 ))
 ) : (
 <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
 {rawScope === 'boarding' ? 'Semua Unit Boarding' : 'Semua Unit Fullday'}
 </span>
 )}
 {unitList.length > 2 && (
 <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
 +{unitList.length - 2} unit
 </span>
 )}
 </div>
 </div>
 )
 }

 if (path === 'input_type') {
 const rawType = row.input_type?.value || row.input_type || '-'
 const label = INPUT_TYPE_LABELS[rawType] || rawType
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{label}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Bobot: {row.weight ?? 0}</div>
 </div>
 )
 }

 if (path === 'education_unit.name') {
 const unitName = row.education_unit?.name || 'Semua Unit'
 if (resource === 'templates') {
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{unitName}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Jenjang: {row.education_level || '-'}</div>
 </div>
 )
 }
 if (resource === 'template-assignments') {
 const target = [row.education_level, row.kelas?.name, row.rombel?.nama_kelas, row.student?.full_name].filter(Boolean).join(' • ') || 'Semua Target'
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{unitName}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{target}</div>
 </div>
 )
 }
 if (resource === 'supervisor-assignments') {
 const scopeText = row.kelas?.name || row.rombel?.nama_kelas || row.mentoring_group || [row.dormitory_id, row.room_id].filter(Boolean).join(' / ') || 'Semua Lingkup'
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{unitName}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{scopeText}</div>
 </div>
 )
 }
 }

 if (path === 'academic_year.name') {
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{row.academic_year?.name || '-'}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{row.semester?.name || '-'}</div>
 </div>
 )
 }

 if (path === 'template.name') {
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{row.template?.name || '-'}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
 {resource === 'template-assignments' ? `Prioritas: ${row.priority ?? '-'}` : period(row)}
 </div>
 </div>
 )
 }

 if (path === 'employee.nama_lengkap') {
 return (
 <div>
 <div className="font-bold text-slate-800 dark:text-slate-200">{row.employee?.nama_lengkap || '-'}</div>
 <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 capitalize">{String(row.supervisor_type || '-').replace(/_/g, ' ')}</div>
 </div>
 )
 }

 if (path === 'period') return period(row)
 if (path === 'scope') return row.kelas?.name || row.rombel?.nama_kelas || row.mentoring_group || 'Semua scope'
 if (path === 'boarding') return [row.dormitory_id, row.room_id].filter(Boolean).join(' / ') || '-'
 const value = read(row, path)
 if (path === 'is_active' || path === 'status') {
 const active = path === 'is_active' ? Boolean(value) : value === 'active'
 return (
 <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
 active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-sky-950/60 dark:text-sky-300'
 }`}>
 {active ? 'Aktif' : 'Nonaktif'}
 </span>
 )
 }
 return <span className="font-semibold text-slate-800 dark:text-slate-200">{value?.value || value || '-'}</span>
}

function EmptyState({ onCreate, compact = false }) {
 return (
 <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
 <Search className="size-8 mb-2 text-slate-300 dark:text-slate-600" />
 <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300">Belum ada data</h3>
 <p className="text-xs text-slate-400 mt-0.5">Data belum tersedia atau tidak cocok dengan filter aktif.</p>
 {!compact && (
 <Button variant="primary" size="sm" className="mt-3 cursor-pointer" onClick={onCreate}>
 <Plus className="size-4 mr-1" /> Tambah Data
 </Button>
 )}
 </div>
 )
}

function ErrorState({ retry }) {
 return (
 <div className="flex flex-col items-center justify-center p-8 text-center text-rose-500">
 <X className="size-8 mb-2 text-rose-400" />
 <h3 className="text-xs font-bold">Data gagal dimuat</h3>
 <p className="text-xs text-slate-400 mt-0.5">Periksa koneksi atau permission, kemudian coba kembali.</p>
 <Button variant="primary" size="sm" className="mt-3 cursor-pointer" onClick={retry}>Coba Lagi</Button>
 </div>
 )
}

const confirmDelete = (count) => Swal.fire({ icon: 'warning', title: `Hapus ${count} data?`, text: 'Data akan dipindahkan ke sampah dan dapat dipulihkan.', showCancelButton: true, confirmButtonText: 'Hapus', cancelButtonText: 'Batal', confirmButtonColor: '#dc2626' })
const toast = (icon, text) => Swal.fire({ toast: true, position: 'top-end', icon, title: text, timer: 1800, showConfirmButton: false })
function showError(error) { Swal.fire({ icon: 'error', title: 'Tidak dapat memproses', text: error?.response?.data?.message || 'Terjadi kesalahan saat menghubungi server.', confirmButtonColor: '#059669' }) }
