import AppPagination from '../components/app/AppPagination'
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from 'react'
import {
    DatePicker
} from '@/components/ui/date-picker'
import {
    useToast
} from '../components/app/ToastProvider'
import ActionDropdown from '../components/app/ActionDropdown'
import AppModal from '../components/app/AppModal'
import PageToolbarActions from '../components/app/PageToolbarActions'
import {
    BookOpen,
    Building2,
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ClipboardCheck,
    Clock,
    Download,
    Eye,
    FileSpreadsheet,
    GraduationCap,
    Printer,
    RefreshCcw,
    Search,
    Stethoscope,
    Upload,
    User,
    UserCheck,
    UserX,
    X,
    Sparkles
} from 'lucide-react'
import {
    AnimatePresence,
    motion
} from 'framer-motion'
import {
    Download as Download1,
    Upload as Upload1
} from 'lucide-react'
import {
    PrintOptionModal
} from '../components/master-data'
import {
    printCleanTable,
    downloadPdfTable
} from '../utils/printHelper'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import {
    cn
} from '../lib/utils'
import {
    HoverCard,
    HoverCardContent,
    HoverCardTrigger
} from '../components/ui/hover-card'
import {
    Area,
    AreaChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts'
import {
    exportCsv
} from '../components/reports/ReportKit'
import {
    downloadFileFromApi
} from '../utils/exportUtils'
import {
    reportService
} from '../services/reportService'
import {
    educationUnitService
} from '../services/educationUnitService'
import {
    kelasService
} from '../services/kelasService'
import {
    studentService
} from '../services/studentService'
import PersonIdentityCell from '../components/ui/PersonIdentityCell'
import {
    Avatar,
    AvatarFallback,
    AvatarImage
} from '../components/ui/avatar'
import {
    Dialog,
    DialogBody,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from '../components/ui/dialog'
import {
    Badge
} from '../components/ui/badge'
import {
    Button
} from '../components/ui/button'
import {
    Pagination
} from '../components/ui/pagination'
import {
    TableRoot,
    TableHeader,
    TableBody,
    TableRow,
    TableHead,
    TableCell
} from '../components/ui/table'
import PageContainer from '../components/app/PageContainer'

const MODAL_PAGE_SIZE = 6

const formatAngka = (value) => new Intl.NumberFormat('id-ID').format(Number(value || 0))
const normalisasiStatus = (status = '') => status.toLowerCase()
const statusLabel = { hadir: 'Hadir', terlambat: 'Terlambat', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpha' }
const formatTanggal = (value) => {
    if (!value) return '-'
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}

const exportDatatable = (rowsToExport, format = 'csv', filename = 'laporan-absensi') => {
    if (!rowsToExport || rowsToExport.length === 0) return

    const exportColumns = [
        { label: 'No', export: (_, idx) => idx + 1 },
        { label: 'NIS', export: (r) => r.siswa?.nis || '-' },
        { label: 'NISN', export: (r) => r.siswa?.nisn || '-' },
        { label: 'Nama Siswa', export: (r) => r.siswa?.full_name || '-' },
        { label: 'Unit Pendidikan', export: (r) => r.siswa?.educationUnit?.name || r.siswa?.kelas?.unit_pendidikan?.name || getUnitName(r) },
        { label: 'Kelas & Rombel', export: (r) => r.siswa?.kelas?.nama_kelas || getNamaKelas(r) },
        { label: 'Tanggal', export: (r) => formatTanggal(r.tanggal) },
        { label: 'Mata Pelajaran', export: (r) => r.jadwal_pelajaran?.subject?.name || '-' },
        { label: 'Status Presensi', export: (r) => statusLabel[normalisasiStatus(r.status_hadir)] || r.status_hadir || '-' },
        { label: 'Catatan', export: (r) => r.catatan || r.keterangan || '-' },
    ]

    const escape = (val) => `"${String(val ?? '').replaceAll('"', '""')}"`
    const headerLine = exportColumns.map((col) => escape(col.label)).join(',')
    const dataLines = rowsToExport.map((row, idx) => exportColumns.map((col) => escape(col.export(row, idx))).join(','))
    const fileContent = `\uFEFF${[headerLine, ...dataLines].join('\n')}`

    let mimeType = 'text/csv;charset=utf-8'
    let ext = '.csv'
    if (format === 'xlsx') {
        mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        ext = '.xlsx'
    } else if (format === 'xls') {
        mimeType = 'application/vnd.ms-excel'
        ext = '.xls'
    }

    const blob = new Blob([fileContent], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}${ext}`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
}

const parseImportedContent = (text) => {
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
    if (lines.length < 2) throw new Error('File harus memiliki header dan minimal 1 baris data.')
    const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ','
    const parseLine = (line) => {
        const values = []
        let val = ''
        let inQuotes = false
        for (let i = 0; i < line.length; i++) {
            const c = line[i]
            if (c === '"' && line[i + 1] === '"' && inQuotes) { val += '"'; i++ }
            else if (c === '"') inQuotes = !inQuotes
            else if (c === delimiter && !inQuotes) { values.push(val.trim()); val = '' }
            else val += c
        }
        values.push(val.trim())
        return values
    }

    const headers = parseLine(lines[0]).map((h) => h.toLowerCase())
    return lines.slice(1).map((line) => {
        const vals = parseLine(line)
        return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']))
    })
}

const getUnitName = (row) =>
    row.jadwal_pelajaran?.kelas?.unit_pendidikan?.name ||
    row.siswa?.educationUnit?.name ||
    row.siswa?.kelas?.unit_pendidikan?.name ||
    row.siswa?.educationUnit?.code ||
    '-'

const getNamaKelas = (row) =>
    row.jadwal_pelajaran?.kelas?.nama_kelas ||
    row.siswa?.kelas?.nama_kelas ||
    '-'

const columns = [
    { key: 'tanggal', label: 'Tanggal' },
    { key: 'siswa', label: 'Siswa', export: (row) => row.siswa?.full_name },
    { key: 'nis', label: 'NIS', export: (row) => row.siswa?.nis },
    { key: 'unit', label: 'Unit Pendidikan', export: (row) => getUnitName(row) },
    { key: 'kelas', label: 'Kelas', export: (row) => getNamaKelas(row) },
    { key: 'mapel', label: 'Mata Pelajaran', export: (row) => row.jadwal_pelajaran?.subject?.name },
    { key: 'status_hadir', label: 'Status' },
    { key: 'catatan', label: 'Catatan' },
]

const warnaStatus = {
    hadir: '#12a968',
    terlambat: '#8b5cf6',
    izin: '#3182f6',
    sakit: '#ff8a1f',
    alpa: '#ff4668',
}

const getBadgeColor = (status) => {
    switch (status) {
        case 'hadir': return 'success'
        case 'terlambat': return 'violet'
        case 'izin': return 'cyan'
        case 'sakit': return 'warning'
        case 'alpa': return 'error'
        default: return 'primary'
    }
}

const MODERN_CARD_TONES = {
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

function rentangPeriode(period, current) {
    if (period === 'semua') {
        return { ...current, date_from: '', date_to: '', period }
    }
    const akhir = new Date()
    const awal = new Date()
    if (period === 'minggu') awal.setDate(akhir.getDate() - 6)
    else if (period === 'bulan') awal.setDate(1)
    else awal.setMonth(akhir.getMonth() - 5, 1)
    const iso = (date) => date.toISOString().slice(0, 10)
    return { ...current, date_from: iso(awal), date_to: iso(akhir), period }
}

// ── HEROUI FILTER BAR SELECT DROPDOWN COMPONENT ──
function HeroUiFilterSelect({
    value,
    onChange,
    options = [],
    placeholder = 'Pilih...',
    icon: IconComponent = null,
    className = '',
    popoverWidth = 'w-full',
    searchable = false,
    ariaLabel = '',
    disabled = false,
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
        return options.filter((opt) =>
            (opt.label && String(opt.label).toLowerCase().includes(q)) ||
            (opt.subtext && String(opt.subtext).toLowerCase().includes(q))
        )
    }, [options, search, searchable])

    const hasValue = value !== '' && value !== 'semua' && value !== 'all' && value !== undefined && value !== null

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <button
                type="button"
                aria-label={ariaLabel}
                disabled={disabled}
                onClick={() => {
                    if (!disabled) {
                        setIsOpen((prev) => !prev)
                        setSearch('')
                    }
                }}
                className={`h-9 w-full flex items-center justify-between gap-2 rounded-lg border px-3 text-xs font-semibold transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${isOpen
                    ? 'border-slate-600 bg-white ring-2 ring-emerald-500/20 dark:border-emerald-800/60 dark:bg-slate-800 dark:ring-emerald-400/20 text-slate-900 dark:text-white shadow-xs'
                    : hasValue
                        ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200 font-bold'
                        : 'border-emerald-300 dark:border-emerald-700/80 bg-white text-slate-700 hover:border-emerald-300 dark:hover:border-emerald-700/80 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-600/80'
                    }`}
            >
                <div className="flex items-center gap-2 truncate">
                    {IconComponent && (
                        <IconComponent className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                </div>
                <ChevronDown
                    className={`size-3.5 text-slate-400 dark:text-slate-500 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -4 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className={`absolute left-0 top-full mt-1.5 z-[90] ${popoverWidth} min-w-[200px] overflow-hidden rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 dark:border-emerald-700/80 bg-white dark:bg-slate-800 p-1.5 shadow-xl shadow-slate-900/10 dark:shadow-black/40`}
                    >
                        {searchable && options.length > 5 && (
                            <div className="p-1.5 border-b border-emerald-200/80 dark:border-emerald-800/60 dark:border-emerald-700/80/60 mb-1">
                                <div className="relative">
                                    <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari..."
                                        className="w-full rounded-lg border-2 border-[#b6f6d9] dark:border-emerald-800/60 dark:border-emerald-700/80 bg-slate-50 dark:bg-slate-900/60 pl-8 pr-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        autoFocus
                                    />
                                </div>
                            </div>
                        )}

                        <div className="max-h-56 overflow-y-auto space-y-0.5">
                            {filteredOptions.length === 0 ? (
                                <div className="px-3 py-3 text-center text-xs text-slate-400 dark:text-slate-500">
                                    Tidak ada data
                                </div>
                            ) : (
                                filteredOptions.map((opt) => {
                                    const isSelected = String(opt.value) === String(value)
                                    return (
                                        <button
                                            key={String(opt.value)}
                                            type="button"
                                            onClick={() => {
                                                onChange(opt.value)
                                                setIsOpen(false)
                                                setSearch('')
                                            }}
                                            className={`w-full flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors text-left cursor-pointer ${isSelected
                                                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold'
                                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300'
                                                }`}
                                        >
                                            <div className="truncate pr-2">
                                                <div className="truncate">{opt.label}</div>
                                                {opt.subtext && (
                                                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal truncate mt-0.5">
                                                        {opt.subtext}
                                                    </div>
                                                )}
                                            </div>
                                            {isSelected && (
                                                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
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

// Simulated rows removed: pure database report
const buildSimulatedAttendanceRows = () => []

export default function LaporanAbsensiPage() {
    const [filters, setFilters] = useState({ unit_id: '', class_id: '', date_from: '', date_to: '', status: '', subject_id: '' })
    const { toast } = useToast()
    const [draft, setDraft] = useState({ ...filters, period: 'semua' })
    const [report, setReport] = useState({ summary: {}, rows: [] })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [selectedRow, setSelectedRow] = useState(null)
    const [unitList, setUnitList] = useState([])
    const [classList, setClassList] = useState([])
    const [studentList, setStudentList] = useState([])
    const [selectedStudentProfile, setSelectedStudentProfile] = useState(null)
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
    const [isExportModalOpen, setIsExportModalOpen] = useState(false)
    const [exportFormat, setExportFormat] = useState('xlsx')
    const [isImportModalOpen, setIsImportModalOpen] = useState(false)
    const [importFile, setImportFile] = useState(null)
    const [isImporting, setIsImporting] = useState(false)
    const [importError, setImportError] = useState('')
    const [printOptionModalOpen, setPrintOptionModalOpen] = useState(false)
    const [groupByMode, setGroupByMode] = useState('siswa') // 'siswa' | 'subject'
    const [selectedSubjectGroup, setSelectedSubjectGroup] = useState(null)
    const [selectedStudentGroup, setSelectedStudentGroup] = useState(null)
    const importInputRef = useRef(null)

    // Modal State for Summary Cards
    const [cardModal, setCardModal] = useState({
        isOpen: false,
        statusKey: 'semua',
        title: '',
        tone: 'green',
        searchQuery: '',
        page: 1,
    })

    // Load Unit Pendidikan Options
    useEffect(() => {
        educationUnitService.getDaftar({ per_page: 100 })
            .then((res) => {
                const list = res?.data?.data || res?.data || res || []
                if (Array.isArray(list)) {
                    setUnitList(list)
                    if (list.length === 1 && !draft.unit_id) {
                        updateDraftAndFilter({ ...draft, unit_id: list[0].id, class_id: '' })
                    }
                }
            })
            .catch(() => { })
    }, [])

    // Load Kelas Options scoped to selected unit
    useEffect(() => {
        kelasService.getDaftar({ per_page: 100, unit_pendidikan_id: draft.unit_id || undefined, status: 'Aktif' })
            .then((res) => {
                const list = res?.data?.data || res?.data || res || []
                if (Array.isArray(list)) setClassList(list)
            })
            .catch(() => { })
    }, [draft.unit_id])

    // Load Real Active Students scoped to selected unit/class (capped to prevent OOM)
    useEffect(() => {
        studentService.getDaftar({
            per_page: 50,
            unit_id: draft.unit_id || undefined,
            class_id: draft.class_id || undefined,
        })
            .then((res) => {
                const list = res?.data?.data || res?.data || res || []
                if (Array.isArray(list) && list.length > 0) setStudentList(list)
                else setStudentList([])
            })
            .catch(() => setStudentList([]))
    }, [draft.unit_id, draft.class_id])

    const openStudentProfile = (student) => {
        if (!student) return
        setSelectedStudentProfile(student)
        setIsProfileModalOpen(true)
    }

    const load = useCallback(async () => {
        try {
            setLoading(true)
            setError('')
            const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
            const data = await reportService.attendance(params)
            setReport(data || { summary: {}, rows: [] })
        } catch (err) {
            setError(err?.response?.data?.message || 'Laporan absensi gagal dimuat.')
        } finally {
            setLoading(false)
        }
    }, [filters])

    useEffect(() => { load() }, [load])
    useEffect(() => {
        if (!notice) return undefined
        const timeout = window.setTimeout(() => setNotice(''), 2600)
        return () => window.clearTimeout(timeout)
    }, [notice])

    const rawRows = useMemo(() => {
        return Array.isArray(report.rows) ? report.rows : []
    }, [report.rows])

    const rows = useMemo(() => {
        let result = rawRows

        // 1. Filter by Unit Pendidikan
        if (filters.unit_id) {
            const targetUnit = unitList.find((u) => String(u.id) === String(filters.unit_id))
            const targetName = targetUnit?.name || targetUnit?.nama_unit || ''

            result = result.filter((row) => {
                const studentUnitId = row.siswa?.unit_id || row.siswa?.education_unit_id || row.siswa?.educationUnit?.id || row.siswa?.kelas?.unit_pendidikan_id
                const scheduleUnitId = row.jadwal_pelajaran?.kelas?.unit_pendidikan_id || row.jadwal_pelajaran?.kelas?.unit_pendidikan?.id
                const studentUnitName = row.siswa?.educationUnit?.name || row.siswa?.kelas?.unit_pendidikan?.name

                const matchesStudentId = studentUnitId && String(studentUnitId) === String(filters.unit_id)
                const matchesScheduleId = scheduleUnitId && String(scheduleUnitId) === String(filters.unit_id)
                const matchesStudentName = targetName && studentUnitName === targetName

                return matchesStudentId || matchesScheduleId || matchesStudentName
            })
        }

        // 2. Filter by Kelas / Rombel
        if (filters.class_id) {
            const targetClassObj = classList.find((c) => String(c.id) === String(filters.class_id))
            const targetClassName = targetClassObj?.nama_kelas || targetClassObj?.name || targetClassObj?.kode_kelas || ''

            result = result.filter((row) => {
                const scheduleClassId = row.jadwal_pelajaran?.kelas_id || row.jadwal_pelajaran?.kelas?.id
                const studentClassId = row.siswa?.kelas_id || row.siswa?.kelas?.id
                const studentClassName = row.siswa?.kelas?.nama_kelas || row.siswa?.kelas?.kode_kelas
                const scheduleClassName = row.jadwal_pelajaran?.kelas?.nama_kelas

                const matchesClassId = (scheduleClassId && String(scheduleClassId) === String(filters.class_id)) || (studentClassId && String(studentClassId) === String(filters.class_id))
                const matchesClassName = targetClassName && (studentClassName === targetClassName || scheduleClassName === targetClassName)

                return matchesClassId || matchesClassName
            })
        }

        // 3. Filter by Mata Pelajaran
        if (filters.subject_id) {
            result = result.filter((row) => {
                const subjectId = row.jadwal_pelajaran?.subject?.id || row.jadwal_pelajaran?.subject_id
                const subjectName = row.jadwal_pelajaran?.subject?.name
                return String(subjectId) === String(filters.subject_id) || String(subjectName) === String(filters.subject_id)
            })
        }

        // 4. Filter by Status Presensi
        if (filters.status) {
            result = result.filter((row) => normalisasiStatus(row.status_hadir) === normalisasiStatus(filters.status))
        }

        // 5. Filter by Tanggal (date_from & date_to)
        if (filters.date_from) {
            result = result.filter((row) => !row.tanggal || row.tanggal >= filters.date_from)
        }
        if (filters.date_to) {
            result = result.filter((row) => !row.tanggal || row.tanggal <= filters.date_to)
        }

        return result
    }, [rawRows, filters, unitList, classList])

    const summary = useMemo(() => {
        return {
            total: rows.length,
            present: rows.filter((r) => normalisasiStatus(r.status_hadir) === 'hadir').length,
            late: rows.filter((r) => normalisasiStatus(r.status_hadir) === 'terlambat').length,
            permission: rows.filter((r) => normalisasiStatus(r.status_hadir) === 'izin').length,
            sick: rows.filter((r) => normalisasiStatus(r.status_hadir) === 'sakit').length,
            absent: rows.filter((r) => normalisasiStatus(r.status_hadir) === 'alpa').length,
        }
    }, [rows])

    const total = Number(summary.total || 0)

    const subjectOptions = useMemo(() => {
        const subjects = new Map()
        rawRows.forEach((row) => {
            const subject = row.jadwal_pelajaran?.subject
            if (subject?.id) subjects.set(String(subject.id), subject.name)
        })
        return [...subjects.entries()]
    }, [rawRows])

    const unitOptions = useMemo(() => [
        { value: '', label: 'Semua Unit Pendidikan' },
        ...unitList.map((unit) => ({
            value: String(unit.id),
            label: `${unit.name || unit.nama_unit || unit.code}${unit.level ? ` (${unit.level})` : ''}`,
        })),
    ], [unitList])

    const classOptions = useMemo(() => [
        { value: '', label: 'Semua Kelas' },
        ...classList.map((kelas) => {
            const uName = kelas.unit_pendidikan?.name || kelas.unit_pendidikan?.level || kelas.jenjang || ''
            const labelStr = uName ? `${kelas.nama_kelas || kelas.kode_kelas} (${uName})` : (kelas.nama_kelas || kelas.kode_kelas)
            return {
                value: String(kelas.id),
                label: labelStr,
            }
        }),
    ], [classList])

    const subjectFilterOptions = useMemo(() => [
        { value: '', label: 'Semua Mata Pelajaran' },
        ...subjectOptions.map(([id, name]) => ({
            value: String(id),
            label: String(name),
        })),
    ], [subjectOptions])

    const periodOptions = useMemo(() => [
        ...(draft.period === 'custom' ? [{ value: 'custom', label: 'Rentang Kustom' }] : []),
        { value: 'semua', label: 'Semua Data' },
        { value: 'minggu', label: '7 Hari Terakhir' },
        { value: 'bulan', label: 'Bulan Ini' },
        { value: 'semester', label: '6 Bulan Terakhir' },
    ], [draft.period])

    const cards = useMemo(() => [
        { label: 'Hadir', statusKey: 'hadir', value: summary.present, icon: UserCheck, tone: 'emerald', percent: total ? (Number(summary.present || 0) / total) * 100 : 0 },
        { label: 'Terlambat', statusKey: 'terlambat', value: summary.late, icon: Clock, tone: 'violet', percent: total ? (Number(summary.late || 0) / total) * 100 : 0 },
        { label: 'Izin', statusKey: 'izin', value: summary.permission, icon: ClipboardCheck, tone: 'sky', percent: total ? (Number(summary.permission || 0) / total) * 100 : 0 },
        { label: 'Sakit', statusKey: 'sakit', value: summary.sick, icon: Stethoscope, tone: 'amber', percent: total ? (Number(summary.sick || 0) / total) * 100 : 0 },
        { label: 'Alpha', statusKey: 'alpa', value: summary.absent, icon: UserX, tone: 'rose', percent: total ? (Number(summary.absent || 0) / total) * 100 : 0 },
    ], [summary, total])

    const distribution = useMemo(() => [
        { name: 'Hadir', value: Number(summary.present || 0), color: warnaStatus.hadir },
        { name: 'Terlambat', value: Number(summary.late || 0), color: warnaStatus.terlambat },
        { name: 'Izin', value: Number(summary.permission || 0), color: warnaStatus.izin },
        { name: 'Sakit', value: Number(summary.sick || 0), color: warnaStatus.sakit },
        { name: 'Alpha', value: Number(summary.absent || 0), color: warnaStatus.alpa },
    ], [summary])

    const chartData = useMemo(() => {
        const grouped = new Map()
        rows.forEach((row) => {
            const key = row.tanggal || 'Tanpa tanggal'
            if (!grouped.has(key)) grouped.set(key, { tanggal: key, hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpa: 0 })
            const item = grouped.get(key)
            const status = normalisasiStatus(row.status_hadir)
            if (Object.hasOwn(item, status)) item[status] += 1
        })
        return [...grouped.values()]
            .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)))
            .slice(-12)
            .map((item) => ({ ...item, label: formatTanggal(item.tanggal).replace(/\s\d{4}$/, '') }))
    }, [rows])

    const groupedByStudentRows = useMemo(() => {
        if (!Array.isArray(rows) || rows.length === 0) return []

        const map = new Map()
        rows.forEach((row) => {
            const studentName = row.siswa?.full_name || 'Tanpa Nama'
            const nis = row.siswa?.nis || '-'
            const key = `${row.siswa?.id || studentName}_${nis}`

            if (!map.has(key)) {
                map.set(key, {
                    id: key,
                    student: row.siswa,
                    studentName,
                    nis,
                    unitName: getUnitName(row),
                    kelasName: getNamaKelas(row),
                    subjects: new Set(),
                    hadir: 0,
                    terlambat: 0,
                    izin: 0,
                    sakit: 0,
                    alpa: 0,
                    total: 0,
                    subjectRows: [],
                })
            }

            const item = map.get(key)
            item.total += 1
            item.subjectRows.push(row)

            const mapelName = row.jadwal_pelajaran?.subject?.name || 'Mata Pelajaran Umum'
            if (mapelName) item.subjects.add(mapelName)

            const st = normalisasiStatus(row.status_hadir)
            if (st === 'hadir') item.hadir += 1
            else if (st === 'terlambat') item.terlambat += 1
            else if (st === 'izin') item.izin += 1
            else if (st === 'sakit') item.sakit += 1
            else if (st === 'alpa') item.alpa += 1
            else item.hadir += 1
        })

        return Array.from(map.values()).map((g) => {
            const percentHadir = g.total > 0 ? Math.round((g.hadir / g.total) * 100) : 0
            return {
                ...g,
                subjectListStr: Array.from(g.subjects).join(', ') || 'Semua Mata Pelajaran',
                percentHadir,
            }
        })
    }, [rows])

    const groupedBySubjectRows = useMemo(() => {
        if (!Array.isArray(rows) || rows.length === 0) return []

        const map = new Map()
        rows.forEach((row) => {
            const subjectName = row.jadwal_pelajaran?.subject?.name || 'Mata Pelajaran Umum'
            if (!map.has(subjectName)) {
                map.set(subjectName, {
                    id: subjectName,
                    subjectName,
                    unitNames: new Set(),
                    kelasNames: new Set(),
                    hadir: 0,
                    terlambat: 0,
                    izin: 0,
                    sakit: 0,
                    alpa: 0,
                    total: 0,
                    studentRows: [],
                })
            }
            const item = map.get(subjectName)
            item.total += 1
            item.studentRows.push(row)

            const u = getUnitName(row)
            if (u && u !== '-') item.unitNames.add(u)

            const k = getNamaKelas(row)
            if (k && k !== '-') item.kelasNames.add(k)

            const st = normalisasiStatus(row.status_hadir)
            if (st === 'hadir') item.hadir += 1
            else if (st === 'terlambat') item.terlambat += 1
            else if (st === 'izin') item.izin += 1
            else if (st === 'sakit') item.sakit += 1
            else if (st === 'alpa') item.alpa += 1
            else item.hadir += 1
        })

        return Array.from(map.values()).map((g) => {
            const percentHadir = g.total > 0 ? Math.round((g.hadir / g.total) * 100) : 0
            return {
                ...g,
                unitListStr: Array.from(g.unitNames).join(', ') || 'Semua Unit',
                kelasListStr: Array.from(g.kelasNames).join(', ') || 'Semua Kelas',
                percentHadir,
            }
        })
    }, [rows])

    const activeGroupedRows = useMemo(() => {
        return groupByMode === 'siswa' ? groupedByStudentRows : groupedBySubjectRows
    }, [groupByMode, groupedByStudentRows, groupedBySubjectRows])

    const totalPages = Math.max(1, Math.ceil(activeGroupedRows.length / pageSize))
    const paginatedRows = activeGroupedRows.slice((page - 1) * pageSize, page * pageSize)

    // Card Modal Handlers
    const openCardModal = (statusKey, label, tone) => {
        setCardModal({
            isOpen: true,
            statusKey,
            title: `Data Siswa ${label}`,
            tone,
            searchQuery: '',
            page: 1,
        })
    }

    const closeCardModal = () => {
        setCardModal((prev) => ({ ...prev, isOpen: false }))
    }

    const modalRows = useMemo(() => {
        if (!cardModal.isOpen) return []
        let list = rows
        if (cardModal.statusKey && cardModal.statusKey !== 'semua') {
            list = list.filter((r) => normalisasiStatus(r.status_hadir) === cardModal.statusKey)
        }
        if (cardModal.searchQuery.trim()) {
            const q = cardModal.searchQuery.toLowerCase().trim()
            list = list.filter((r) => {
                const name = (r.siswa?.full_name || '').toLowerCase()
                const nis = (r.siswa?.nis || '').toLowerCase()
                const kelas = getNamaKelas(r).toLowerCase()
                const unit = getUnitName(r).toLowerCase()
                const mapel = (r.jadwal_pelajaran?.subject?.name || '').toLowerCase()
                return name.includes(q) || nis.includes(q) || kelas.includes(q) || unit.includes(q) || mapel.includes(q)
            })
        }
        return list
    }, [rows, cardModal.isOpen, cardModal.statusKey, cardModal.searchQuery])

    const modalTotalPages = Math.max(1, Math.ceil(modalRows.length / MODAL_PAGE_SIZE))
    const paginatedModalRows = useMemo(() => {
        return modalRows.slice((cardModal.page - 1) * MODAL_PAGE_SIZE, cardModal.page * MODAL_PAGE_SIZE)
    }, [modalRows, cardModal.page])

    const updateDraftAndFilter = (nextDraft) => {
        setDraft(nextDraft)
        const { period: _period, ...nextFilters } = nextDraft
        setPage(1)
        setFilters(nextFilters)
    }

    const applyFilters = () => {
        updateDraftAndFilter(draft)
    }

    const resetFilters = () => {
        const empty = { unit_id: '', class_id: '', date_from: '', date_to: '', status: '', subject_id: '' }
        updateDraftAndFilter({ ...empty, period: 'semua' })
    }

    const changePeriod = (period) => {
        const nextDraft = rentangPeriode(period, draft)
        updateDraftAndFilter(nextDraft)
    }

    const downloadRows = (downloadRowsList = rows, filename = 'laporan-absensi.csv') => {
        if (!downloadRowsList.length) {
            setNotice('Belum ada data yang dapat diekspor.')
            return
        }
        exportCsv(filename, columns, downloadRowsList)
        setNotice('File laporan berhasil diunduh.')
    }

    const handlePrintClean = useCallback((chosenOrientation = 'portrait') => {
        const activeUnitObj = unitList.find((u) => String(u.id) === String(filters.unit_id || draft.unit_id))
        const resolvedUnitParam = activeUnitObj || filters.unit_id || draft.unit_id || null

        if (groupByMode === 'siswa') {
            const headers = ['No', 'Nama Siswa', 'NIS', 'Unit', 'Kelas & Rombel', 'Mata Pelajaran', 'Total', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alfa', '% Hadir']
            const printRows = groupedByStudentRows.map((g, i) => [
                i + 1,
                g.studentName,
                g.nis,
                g.unitName,
                g.kelasName,
                g.subjectListStr,
                g.total,
                g.hadir,
                g.terlambat,
                g.izin,
                g.sakit,
                g.alpa,
                `${g.percentHadir}%`
            ])
            printCleanTable({
                title: 'Rekap Absensi Pembelajaran per Siswa',
                subtitle: 'Pemantauan dan rekapitulasi presensi siswa per mata pelajaran',
                headers,
                rows: printRows,
                unit: resolvedUnitParam,
                orientation: chosenOrientation,
            })
        } else {
            const headers = ['No', 'Mata Pelajaran', 'Unit Pendidikan', 'Kelas & Rombel', 'Total Record', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpha', '% Kehadiran']
            const printRows = groupedBySubjectRows.map((g, i) => [
                i + 1,
                g.subjectName,
                g.unitListStr,
                g.kelasListStr,
                g.total,
                g.hadir,
                g.terlambat,
                g.izin,
                g.sakit,
                g.alpa,
                `${g.percentHadir}%`
            ])
            printCleanTable({
                title: 'Rekap Absensi Pembelajaran per Mata Pelajaran',
                subtitle: 'Pemantauan dan rekapitulasi presensi siswa per mata pelajaran',
                headers,
                rows: printRows,
                unit: resolvedUnitParam,
                orientation: chosenOrientation,
            })
        }
    }, [groupByMode, groupedByStudentRows, groupedBySubjectRows, unitList, filters.unit_id, draft.unit_id])

    const handleDownloadPdfTable = useCallback((chosenOrientation = 'portrait') => {
        const activeUnitObj = unitList.find((u) => String(u.id) === String(filters.unit_id || draft.unit_id))
        const resolvedUnitParam = activeUnitObj || filters.unit_id || draft.unit_id || null

        if (groupByMode === 'siswa') {
            const headers = ['No', 'Nama Siswa', 'NIS', 'Unit', 'Kelas & Rombel', 'Mata Pelajaran', 'Total', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alfa', '% Hadir']
            const printRows = groupedByStudentRows.map((g, i) => [
                i + 1,
                g.studentName,
                g.nis,
                g.unitName,
                g.kelasName,
                g.subjectListStr,
                g.total,
                g.hadir,
                g.terlambat,
                g.izin,
                g.sakit,
                g.alpa,
                `${g.percentHadir}%`
            ])
            downloadPdfTable({
                title: 'Rekap Absensi Pembelajaran per Siswa',
                subtitle: 'Pemantauan dan rekapitulasi presensi siswa per mata pelajaran',
                headers,
                rows: printRows,
                filename: `Laporan_Absensi_Siswa_${new Date().toISOString().slice(0, 10)}.pdf`,
                unit: resolvedUnitParam,
                orientation: chosenOrientation,
            })
        } else {
            const headers = ['No', 'Mata Pelajaran', 'Unit Pendidikan', 'Kelas & Rombel', 'Total Record', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpha', '% Kehadiran']
            const printRows = groupedBySubjectRows.map((g, i) => [
                i + 1,
                g.subjectName,
                g.unitListStr,
                g.kelasListStr,
                g.total,
                g.hadir,
                g.terlambat,
                g.izin,
                g.sakit,
                g.alpa,
                `${g.percentHadir}%`
            ])
            downloadPdfTable({
                title: 'Rekap Absensi Pembelajaran per Mata Pelajaran',
                subtitle: 'Pemantauan dan rekapitulasi presensi siswa per mata pelajaran',
                headers,
                rows: printRows,
                filename: `Laporan_Absensi_Mapel_${new Date().toISOString().slice(0, 10)}.pdf`,
                unit: resolvedUnitParam,
                orientation: chosenOrientation,
            })
        }
    }, [groupByMode, groupedByStudentRows, groupedBySubjectRows, unitList, filters.unit_id, draft.unit_id])

    const printReport = () => {
        setPrintOptionModalOpen(true)
    }

    return (
        <PageContainer maxW="7xl" className="pb-12">
            <section className="attendance-report-page space-y-6">
                {/* Navigation Breadcrumb (Matching Dashboard Wali Kelas Style) */}
                <AppBreadcrumb items={[{ label: 'Absensi', href: '/absensi' }, { label: 'Laporan Absensi Pembelajaran' }]} />

                {/* MODERN HERO CARD HEADER (MATCHING PORTAL ORANG TUA / SISWA STYLE) */}
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/30 !bg-[#D5F2E3] p-5 sm:p-6 shadow-md shadow-emerald-500/10 dark:border-emerald-600/40 dark:!bg-[#112a22] print:hidden">

                        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 sm:size-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md border border-emerald-500/40 dark:border-emerald-600/50 dark:bg-emerald-600">

                                    <ClipboardCheck className="size-6 sm:size-7 text-white" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold bg-emerald-600 text-white shadow-xs border border-emerald-500/40 dark:border-emerald-600/50">

                                            <Sparkles className="size-3 animate-pulse text-white" />
                                            Laporan Presensi Pembelajaran
                                        </span>
                                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
                                            {formatAngka(rows.length)} Data Presensi
                                        </span>
                                    </div>
                                    <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
                                        Laporan Rekapitulasi Absensi Pembelajaran
                                    </h1>
                                    <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 w-full">
                                        Pusat analisis presensi siswa di kelas: status hadir, terlambat, izin, sakit, alpa, dan tren persentase kehadiran per rombel.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0 z-10">
                                <Button
                                    type="button"
                                    variant="primary"
                                    appearance="fill"
                                    size="sm"
                                    onClick={load}
                                    disabled={loading}
                                    prefixIcon={<RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black shadow-sm cursor-pointer"
                                >
                                    Segarkan Data
                                </Button>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Summary Cards Grid (5 Equal & Colored Cards) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 md:gap-5 mb-6">
                    {cards.map(({ label, statusKey, value, icon: Icon, tone, percent }) => {
                        const t = MODERN_CARD_TONES[tone] || MODERN_CARD_TONES.emerald
                        return (
                            <article
                                key={label}
                                onClick={() => openCardModal(statusKey, label, tone)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openCardModal(statusKey, label, tone)}
                                className={`group relative overflow-hidden rounded-[22px] border-2 p-4 sm:p-5 shadow-xs transition-all duration-200 cursor-pointer hover:shadow-md flex flex-col justify-between h-full ${t.card}`}
                                title={`Klik untuk melihat detail data ${label}`}
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-1.5 mb-3">
                                        <div className={`flex size-11 items-center justify-center rounded-full shadow-xs shrink-0 ${t.iconBox}`}>
                                            <Icon className="size-5 text-white" />
                                        </div>
                                        <div className="flex flex-col items-end gap-0.5">
                                            <span className={`text-[10px] font-extrabold uppercase tracking-wider ${t.tagHeader || t.title}`}>
                                                {label}
                                            </span>
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs ${t.tag}`}>
                                                {total > 0 ? `${percent.toFixed(1)}%` : '—'}
                                            </span>
                                        </div>
                                    </div>

                                    <strong className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight block my-1">
                                        {formatAngka(value)}
                                    </strong>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium truncate block">
                                        {total > 0 ? `${formatAngka(value)} dari ${formatAngka(total)} data` : 'Belum ada data'}
                                    </p>
                                </div>

                                <div className={`flex items-center justify-between text-xs font-bold pt-2.5 mt-3 border-t ${t.divider}`}>
                                    <span className={`font-bold leading-tight truncate flex-1 ${t.sub}`}>
                                        {total > 0 ? `${formatAngka(value)} dari ${formatAngka(total)} data` : 'Belum ada data'}
                                    </span>
                                    <span className={`inline-flex items-center gap-1 font-extrabold group-hover:translate-x-0.5 transition-transform ${t.cta}`}>
                                        Detail &rarr;
                                    </span>
                                </div>
                            </article>
                        )
                    })}
                </div>

                {error && <div className="attendance-report-alert mb-6">{error} <button type="button" onClick={load}>Coba lagi</button></div>}

                {/* 3-Column Equal Grid: Filter, Grafik, & Distribusi */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6 items-stretch">
                    {/* Col 1: Filter Laporan */}
                    <article className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] p-5 sm:p-6 shadow-md shadow-emerald-500/10 flex flex-col justify-between h-full">
                        <div className="relative z-10 flex flex-col h-full justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Filter Laporan</h2>
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                        className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                                    >
                                        Reset Filter
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {unitList.length > 0 && (
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Unit Pendidikan</label>
                                            <HeroUiFilterSelect
                                                value={draft.unit_id}
                                                onChange={(val) => updateDraftAndFilter({ ...draft, unit_id: val, class_id: '' })}
                                                options={unitOptions}
                                                placeholder="Semua Unit Pendidikan"
                                                icon={Building2}
                                                ariaLabel="Unit Pendidikan"
                                                searchable
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Kelas / Rombel</label>
                                        <HeroUiFilterSelect
                                            value={draft.class_id}
                                            onChange={(selectedClassId) => {
                                                const selectedClassObj = classList.find((c) => String(c.id) === String(selectedClassId))
                                                const targetUnitId = selectedClassObj?.unit_pendidikan_id || selectedClassObj?.unit_id || draft.unit_id
                                                updateDraftAndFilter({ ...draft, class_id: selectedClassId, unit_id: draft.unit_id || targetUnitId || '' })
                                            }}
                                            options={classOptions}
                                            placeholder="Semua Kelas"
                                            icon={GraduationCap}
                                            ariaLabel="Kelas / Rombel"
                                            searchable
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Mata Pelajaran</label>
                                        <HeroUiFilterSelect
                                            value={draft.subject_id}
                                            onChange={(val) => updateDraftAndFilter({ ...draft, subject_id: val })}
                                            options={subjectFilterOptions}
                                            placeholder="Semua Mata Pelajaran"
                                            icon={BookOpen}
                                            ariaLabel="Mata Pelajaran"
                                            searchable
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Periode</label>
                                        <HeroUiFilterSelect
                                            value={draft.period}
                                            onChange={(val) => changePeriod(val)}
                                            options={periodOptions}
                                            placeholder="Pilih Periode"
                                            icon={CalendarDays}
                                            ariaLabel="Periode"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 pt-1">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-500 mb-0.5">Tanggal Mulai</label>
                                            <DatePicker
                                                value={draft.date_from}
                                                onChange={(e) => updateDraftAndFilter({ ...draft, date_from: e.target.value, period: 'custom' })}
                                                placeholder="Mulai..."
                                                inputClassName="h-8 text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-500 mb-0.5">Tanggal Selesai</label>
                                            <DatePicker
                                                value={draft.date_to}
                                                onChange={(e) => updateDraftAndFilter({ ...draft, date_to: e.target.value, period: 'custom' })}
                                                placeholder="Selesai..."
                                                inputClassName="h-8 text-xs"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </article>

                    {/* Col 2: Grafik Kehadiran */}
                    <article className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] p-5 sm:p-6 shadow-md shadow-emerald-500/10 flex flex-col justify-start h-full">
                        <div className="relative z-10 flex flex-col h-full justify-start gap-4">
                            <div className="flex items-center justify-between pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900 dark:text-white">Grafik Kehadiran</h2>
                                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Tren harian per status kehadiran</p>
                                </div>
                                <span className="text-xs font-semibold text-slate-400">Trend Data</span>
                            </div>
                            <div className="h-56 w-full flex items-center justify-center">
                                {loading ? (
                                    <div className="h-full flex items-center justify-center text-xs text-slate-400">Memuat grafik...</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="hadirGradient" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="0%" stopColor="#12a968" stopOpacity={0.3} />
                                                    <stop offset="100%" stopColor="#12a968" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid stroke="#edf1f5" vertical={false} />
                                            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#718096', fontSize: 10 }} />
                                            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#718096', fontSize: 10 }} />
                                            <Tooltip />
                                            <Area type="monotone" dataKey="hadir" name="Hadir" stroke={warnaStatus.hadir} fill="url(#hadirGradient)" strokeWidth={2} />
                                            <Area type="monotone" dataKey="terlambat" name="Terlambat" stroke={warnaStatus.terlambat} fill="transparent" strokeWidth={1.5} />
                                            <Area type="monotone" dataKey="izin" name="Izin" stroke={warnaStatus.izin} fill="transparent" strokeWidth={1.5} />
                                            <Area type="monotone" dataKey="sakit" name="Sakit" stroke={warnaStatus.sakit} fill="transparent" strokeWidth={1.5} />
                                            <Area type="monotone" dataKey="alpa" name="Alpha" stroke={warnaStatus.alpa} fill="transparent" strokeWidth={1.5} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/80 dark:bg-slate-900/50 p-3 space-y-1.5">
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Keterangan Warna Grafik
                                </p>
                                <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                                    {[
                                        { label: 'Hijau — Hadir', desc: 'Siswa hadir tepat waktu', color: warnaStatus.hadir },
                                        { label: 'Ungu — Terlambat', desc: 'Hadir melewati batas jam masuk', color: warnaStatus.terlambat },
                                        { label: 'Biru — Izin', desc: 'Tidak hadir dengan izin resmi', color: warnaStatus.izin },
                                        { label: 'Oranye — Sakit', desc: 'Tidak hadir karena sakit', color: warnaStatus.sakit },
                                        { label: 'Merah — Alpha', desc: 'Tidak hadir tanpa keterangan', color: warnaStatus.alpa },
                                    ].map((leg) => (
                                        <div key={leg.label} className="flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                                                <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: leg.color }} />
                                                <span>{leg.label}</span>
                                            </span>
                                            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                                {leg.desc}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </article>

                    {/* Col 3: Distribusi Kehadiran */}
                    <article className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] p-5 sm:p-6 shadow-md shadow-emerald-500/10 flex flex-col justify-between h-full">
                        <div className="relative z-10 flex flex-col h-full justify-between">
                            <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <h2 className="text-base font-bold text-slate-900 dark:text-white">Distribusi Kehadiran</h2>
                                <span className="text-xs font-bold text-slate-500">{formatAngka(total)} Total</span>
                            </div>
                            <div className="flex flex-col items-center justify-center flex-1">
                                <div className="relative w-48 h-48 sm:w-52 sm:h-52 mb-3 flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={distribution} dataKey="value" innerRadius="62%" outerRadius="88%" paddingAngle={2}>
                                                {distribution.map((item) => <Cell key={item.name} fill={item.color} />)}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                        <strong className="text-xl font-black text-slate-900 dark:text-white">{formatAngka(total)}</strong>
                                        <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Total</span>
                                    </div>
                                </div>

                                <div className="w-full flex flex-col gap-2 text-xs">
                                    {distribution.map((item) => (
                                        <div key={item.name} className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800/60">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="size-2.5 rounded-full shrink-0" style={{ background: item.color }} />
                                                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{item.name}</span>
                                            </div>
                                            <span className="text-xs font-black text-slate-900 dark:text-white tabular-nums ml-1 shrink-0">{formatAngka(item.value)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </article>
                </div>

                {/* Table Card - HeroUI Master Data Datatable (Dual Mode: Siswa & Mata Pelajaran) */}
                <article className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-emerald-200/90 dark:border-emerald-800/60">
                        <div>
                            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Rekap Absensi Pembelajaran</h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Pemantauan dan rekapitulasi presensi {groupByMode === 'siswa' ? 'siswa per mata pelajaran' : 'siswa per unit pendidikan & rombel'}
                            </p>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                            {/* Mode Sortir / Group Switcher (Berdasarkan Siswa vs Berdasarkan Mata Pelajaran) */}
                            <div className="flex items-center gap-1 p-1 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200/80 dark:border-emerald-700/80">
                                <button
                                    type="button"
                                    onClick={() => { setGroupByMode('siswa'); setPage(1); }}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer",
                                        groupByMode === 'siswa'
                                            ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs"
                                            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                                    )}
                                >
                                    <User className="size-3.5" />
                                    <span>Berdasarkan Siswa</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setGroupByMode('subject'); setPage(1); }}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer",
                                        groupByMode === 'subject'
                                            ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs"
                                            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                                    )}
                                >
                                    <BookOpen className="size-3.5" />
                                    <span>Berdasarkan Mata Pelajaran</span>
                                </button>
                            </div>

                            {/* Standard HeroUI Toolbar Action Buttons */}
                            <PageToolbarActions
                                onRefresh={load}
                                refreshLabel="Muat Ulang Data"
                                refreshing={loading}
                                onPrint={printReport}
                                printLabel="Cetak Laporan"
                                onImport={() => setIsImportModalOpen(true)}
                                importLabel="Import Data (.csv, .xlsx, .xls)"
                                onExport={() => setIsExportModalOpen(true)}
                                exportLabel={`Export Datatable (${activeGroupedRows.length} Data)`}
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <TableRoot fullBleed={true} className="text-xs"><TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                            <TableRow className="border-b border-emerald-200/80 dark:border-emerald-800/60 bg-transparent text-emerald-950 dark:text-emerald-200 font-bold tracking-wider uppercase text-xs">
                                <TableHead className="py-3.5 px-3 w-12 text-center bg-transparent">NO</TableHead>
                                {groupByMode === 'siswa' ? (
                                    <>
                                        <TableHead className="py-3.5 px-3">SISWA & IDENTITAS</TableHead>
                                        <TableHead className="py-3.5 px-3">REKAP STATISTIK PRESENSI</TableHead>
                                        <TableHead className="py-3.5 px-3 text-center">% KEHADIRAN</TableHead>
                                    </>
                                ) : (
                                    <>
                                        <TableHead className="py-3.5 px-3">MATA PELAJARAN & KELAS</TableHead>
                                        <TableHead className="py-3.5 px-3">REKAP STATISTIK PRESENSI</TableHead>
                                        <TableHead className="py-3.5 px-3 text-center">% KEHADIRAN</TableHead>
                                    </>
                                )}
                            </TableRow>
                        </TableHeader>
                            <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40/60 font-medium">
                                {!loading && paginatedRows.length ? paginatedRows.map((group, index) => {
                                    if (groupByMode === 'siswa') {
                                        return (
                                            <TableRow
                                                key={group.id || index}
                                                onClick={() => setSelectedStudentGroup(group)}
                                                className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                                            >
                                                <TableCell className="py-3.5 px-3 text-center text-slate-400 font-semibold">{(page - 1) * pageSize + index + 1}</TableCell>
                                                <TableCell className="py-3.5 px-3">
                                                    <div className="flex items-center gap-3">
                                                        <HoverCard>
                                                            <HoverCardTrigger className="cursor-pointer text-left focus:outline-none block">
                                                                <div
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        openStudentProfile(group.student)
                                                                    }}
                                                                    className="group/btn cursor-pointer"
                                                                    title={`Arahkan kursor untuk pratinjau data atau klik untuk profil lengkap ${group.studentName}`}
                                                                >
                                                                    <PersonIdentityCell
                                                                        src={group.student?.photo_url || group.student?.photo || group.student?.photo_thumb}
                                                                        name={group.studentName}
                                                                        className="group-hover/btn:opacity-80 transition-opacity"
                                                                    />
                                                                </div>
                                                            </HoverCardTrigger>
                                                            <HoverCardContent side="right" align="start" className="w-72 p-4 bg-white dark:bg-card-dark border border-emerald-300 dark:border-emerald-700/80 shadow-2xl rounded-2xl z-50">
                                                                <div className="space-y-3">
                                                                    <div className="flex items-center gap-3">
                                                                        <Avatar className="size-11 border border-emerald-200/80 dark:border-emerald-800/60 shadow-xs">
                                                                            <AvatarImage src={group.student?.photo_url || group.student?.photo} />
                                                                            <AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold">{(group.studentName).slice(0, 2).toUpperCase()}</AvatarFallback>
                                                                        </Avatar>
                                                                        <div className="min-w-0 flex-1">
                                                                            <h4 className="font-bold text-sm text-slate-900 dark:text-white ">
                                                                                {group.studentName}
                                                                            </h4>
                                                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                                                                                NIS: {group.nis}
                                                                            </p>
                                                                        </div>
                                                                    </div>

                                                                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-emerald-200/80 dark:border-emerald-800/60">
                                                                        <div>
                                                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Unit</span>
                                                                            <span className="font-semibold text-slate-700 dark:text-slate-300">{group.unitName}</span>
                                                                        </div>
                                                                        <div>
                                                                            <span className="text-[10px] text-slate-400 font-bold uppercase block">Kelas</span>
                                                                            <span className="font-semibold text-slate-700 dark:text-slate-300">{group.kelasName}</span>
                                                                        </div>
                                                                    </div>

                                                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                                                        <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                            <span className="text-[10px] text-emerald-600 font-bold block">Hadir</span>
                                                                            <strong className="text-sm font-black text-emerald-700 dark:text-emerald-300">{group.hadir}</strong>
                                                                        </div>
                                                                        <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                            <span className="text-[10px] text-violet-600 font-bold block">Terlambat</span>
                                                                            <strong className="text-sm font-black text-violet-700 dark:text-violet-300">{group.terlambat}</strong>
                                                                        </div>
                                                                    </div>

                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation()
                                                                            setSelectedStudentGroup(group)
                                                                        }}
                                                                        className="w-full py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
                                                                    >
                                                                        Lihat Detail Presensi Mapel ({group.total})
                                                                    </button>
                                                                </div>
                                                            </HoverCardContent>
                                                        </HoverCard>
                                                        <div className="flex flex-col gap-1">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <Badge color="emerald" size="sm">
                                                                    {group.unitName}
                                                                </Badge>
                                                                <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                                                                    {group.kelasName}
                                                                </span>
                                                            </div>
                                                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                                                NIS: {group.nis} • {group.subjects.size} Mapel
                                                            </span>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-3.5 px-3">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300" title="Hadir">{group.hadir} H</span>
                                                        {group.terlambat > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300" title="Terlambat">{group.terlambat} T</span>}
                                                        {group.izin > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300" title="Izin">{group.izin} I</span>}
                                                        {group.sakit > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300" title="Sakit">{group.sakit} S</span>}
                                                        {group.alpa > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300" title="Alpha">{group.alpa} A</span>}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="py-3.5 px-3 text-center">
                                                    <Badge color={group.percentHadir >= 80 ? 'success' : group.percentHadir >= 60 ? 'warning' : 'error'} size="sm">
                                                        {group.percentHadir}% Hadir
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    }

                                    return (
                                        <TableRow
                                            key={group.subjectName || index}
                                            onClick={() => setSelectedSubjectGroup(group)}
                                            className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                                        >
                                            <TableCell className="py-3.5 px-3 text-center text-slate-400 font-semibold">{(page - 1) * pageSize + index + 1}</TableCell>
                                            <TableCell className="py-3.5 px-3">
                                                <div className="flex items-center gap-3">
                                                    <HoverCard>
                                                        <HoverCardTrigger className="cursor-pointer text-left focus:outline-none block">
                                                            <div className="flex items-center gap-2.5 group/mapel">
                                                                <div className="size-9 rounded-xl bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 group-hover/mapel:scale-105 transition-transform">
                                                                    <BookOpen className="size-4" />
                                                                </div>
                                                                <div>
                                                                    <span className="font-bold text-slate-900 dark:text-white text-xs group-hover/mapel:text-emerald-600 dark:group-hover/mapel:text-emerald-400 transition-colors">
                                                                        {group.subjectName}
                                                                    </span>
                                                                    <span className="text-[10px] text-slate-400 block font-normal">
                                                                        {group.total} Catatan Presensi Siswa
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </HoverCardTrigger>
                                                        <HoverCardContent side="right" align="start" className="w-80 p-4 bg-white dark:bg-card-dark border border-emerald-300 dark:border-emerald-700/80 shadow-2xl rounded-2xl z-50">
                                                            <div className="space-y-3">
                                                                <div className="flex items-center gap-2.5 border-b border-emerald-200/80 dark:border-emerald-800/60 pb-2.5">
                                                                    <div className="size-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                                                                        <BookOpen className="size-5" />
                                                                    </div>
                                                                    <div>
                                                                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{group.subjectName}</h4>
                                                                        <p className="text-xs text-slate-500">{group.unitListStr}</p>
                                                                    </div>
                                                                </div>
                                                                <div className="grid grid-cols-2 gap-2 text-xs">
                                                                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                        <span className="text-[10px] text-emerald-600 font-bold block">Hadir</span>
                                                                        <strong className="text-sm font-black text-emerald-700 dark:text-emerald-300">{group.hadir}</strong>
                                                                    </div>
                                                                    <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                        <span className="text-[10px] text-violet-600 font-bold block">Terlambat</span>
                                                                        <strong className="text-sm font-black text-violet-700 dark:text-violet-300">{group.terlambat}</strong>
                                                                    </div>
                                                                    <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                        <span className="text-[10px] text-sky-600 font-bold block">Izin</span>
                                                                        <strong className="text-sm font-black text-sky-700 dark:text-sky-300">{group.izin}</strong>
                                                                    </div>
                                                                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                        <span className="text-[10px] text-amber-600 font-bold block">Sakit</span>
                                                                        <strong className="text-sm font-black text-amber-700 dark:text-amber-300">{group.sakit}</strong>
                                                                    </div>
                                                                </div>
                                                                <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-emerald-200/80 dark:border-emerald-800/60 flex justify-between items-center text-xs">
                                                                    <span className="text-[10px] text-rose-600 font-bold">Alpha</span>
                                                                    <strong className="text-sm font-black text-rose-700 dark:text-rose-300">{group.alpa}</strong>
                                                                </div>
                                                                <Button
                                                                    variant="primary"
                                                                    appearance="fill"
                                                                    size="sm"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        setSelectedSubjectGroup(group)
                                                                    }}
                                                                    className="w-full rounded-xl font-bold cursor-pointer"
                                                                >
                                                                    Lihat Data Siswa ({group.total})
                                                                </Button>
                                                            </div>
                                                        </HoverCardContent>
                                                    </HoverCard>
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Badge color="emerald" size="sm">
                                                                {group.unitListStr}
                                                            </Badge>
                                                            <span className="font-semibold text-xs text-slate-800 dark:text-slate-200">
                                                                {group.kelasListStr}
                                                            </span>
                                                        </div>
                                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                                            Total: {group.total} Siswa
                                                        </span>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-3.5 px-3">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300" title="Hadir">{group.hadir} H</span>
                                                    {group.terlambat > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-violet-100 text-violet-800 dark:bg-violet-950/80 dark:text-violet-300" title="Terlambat">{group.terlambat} T</span>}
                                                    {group.izin > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300" title="Izin">{group.izin} I</span>}
                                                    {group.sakit > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300" title="Sakit">{group.sakit} S</span>}
                                                    {group.alpa > 0 && <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300" title="Alpha">{group.alpa} A</span>}
                                                </div>
                                            </TableCell>
                                            <TableCell className="py-3.5 px-3 text-center">
                                                <Badge color={group.percentHadir >= 80 ? 'success' : group.percentHadir >= 60 ? 'warning' : 'error'} size="sm">
                                                    {group.percentHadir}% Hadir
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    )
                                }) : (
                                    <TableRow>
                                        <TableCell colSpan="4" className="py-12 text-center text-slate-400 font-medium">
                                            {loading ? 'Memuat data absensi...' : `Belum ada data ${groupByMode === 'siswa' ? 'siswa' : 'mata pelajaran'} pada filter ini.`}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </TableRoot>
                    </div>

                    {activeGroupedRows.length > 0 && (
                        <div className="w-full border-t border-emerald-200/80 dark:border-emerald-800/60 px-4 py-3.5 sm:px-6 md:px-8">
                            <AppPagination
                                currentPage={page}
                                totalItems={activeGroupedRows.length}
                                itemsPerPage={pageSize}
                                onPageChange={(p) => setPage(p)}
                                onItemsPerPageChange={(val) => { setPageSize(val === 'all' ? 99999 : Number(val) || 10); setPage(1) }}
                            />
                        </div>
                    )}
                </article>

                {/* Row Detail View Modal */}
                <AppModal
                    isOpen={Boolean(selectedRow)}
                    onClose={() => setSelectedRow(null)}
                    badge="Detail Kehadiran"
                    title={selectedRow?.siswa?.full_name || 'Siswa'}
                    icon={ClipboardCheck}
                    maxWidth="max-w-lg"
                    footer={
                        selectedRow ? (
                            <div className="flex w-full flex-wrap items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => openStudentProfile(selectedRow.siswa)}
                                    className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                    <Eye size={15} /> Lihat Profil Siswa
                                </button>
                                <button
                                    type="button"
                                    onClick={() => downloadRows([selectedRow], `absensi-${selectedRow.siswa?.nis || selectedRow.id || 'siswa'}.csv`)}
                                    className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                    <Download size={15} /> Unduh Data
                                </button>
                                <button
                                    type="button"
                                    onClick={printReport}
                                    className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 cursor-pointer"
                                >
                                    <Printer size={15} /> Cetak
                                </button>
                            </div>
                        ) : null
                    }
                >
                    {selectedRow && (
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">NIS</dt>
                                <dd className="mt-1 font-bold text-slate-900 dark:text-slate-100 font-mono">{selectedRow.siswa?.nis || '-'}</dd>
                            </div>
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Unit Pendidikan</dt>
                                <dd className="mt-1 font-bold text-slate-900 dark:text-slate-100">{getUnitName(selectedRow)}</dd>
                            </div>
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Kelas</dt>
                                <dd className="mt-1 font-bold text-slate-900 dark:text-slate-100">{getNamaKelas(selectedRow)}</dd>
                            </div>
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Tanggal</dt>
                                <dd className="mt-1 font-bold text-slate-900 dark:text-slate-100">{formatTanggal(selectedRow.tanggal)}</dd>
                            </div>
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Mata Pelajaran</dt>
                                <dd className="mt-1 font-bold text-slate-900 dark:text-slate-100">{selectedRow.jadwal_pelajaran?.subject?.name || '-'}</dd>
                            </div>
                            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Status</dt>
                                <dd className="mt-1">
                                    <Badge color={getBadgeColor(normalisasiStatus(selectedRow.status_hadir))} size="sm">
                                        {statusLabel[normalisasiStatus(selectedRow.status_hadir)] || selectedRow.status_hadir || '-'}
                                    </Badge>
                                </dd>
                            </div>
                            <div className="sm:col-span-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-3.5 shadow-2xs">
                                <dt className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Catatan</dt>
                                <dd className="mt-1 font-medium text-slate-700 dark:text-slate-200 leading-relaxed">{selectedRow.catatan || 'Tidak ada catatan.'}</dd>
                            </div>
                        </dl>
                    )}
                </AppModal>

                {/* Modal Detail Presensi per Mata Pelajaran (Harmonized HeroUI View Detail AppModal) */}
                <AppModal
                    isOpen={Boolean(selectedSubjectGroup)}
                    onClose={() => setSelectedSubjectGroup(null)}
                    title={selectedSubjectGroup ? `Detail Presensi Siswa — ${selectedSubjectGroup.subjectName}` : 'Detail Presensi'}
                    badge={selectedSubjectGroup ? `${selectedSubjectGroup.total} Siswa` : undefined}
                    description={selectedSubjectGroup ? `${selectedSubjectGroup.unitListStr} • ${selectedSubjectGroup.kelasListStr}` : ''}
                    icon={BookOpen}
                    maxWidth="max-w-4xl"
                    zIndex={70}
                    footer={
                        selectedSubjectGroup ? (
                            <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedSubjectGroup(null)}
                                    className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
                                >
                                    <X className="size-4" strokeWidth={2} />
                                    <span>Tutup</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const headers = ['No', 'Siswa', 'NIS', 'Unit', 'Kelas', 'Tanggal', 'Status', 'Catatan']
                                        const printRows = selectedSubjectGroup.studentRows.map((r, i) => [
                                            i + 1,
                                            r.siswa?.full_name || '-',
                                            r.siswa?.nis || '-',
                                            getUnitName(r),
                                            getNamaKelas(r),
                                            formatTanggal(r.tanggal),
                                            statusLabel[normalisasiStatus(r.status_hadir)] || r.status_hadir || '-',
                                            r.catatan || r.keterangan || '-'
                                        ])
                                        printCleanTable({
                                            title: `Rincian Presensi Siswa — ${selectedSubjectGroup.subjectName}`,
                                            subtitle: `Unit: ${selectedSubjectGroup.unitListStr} | Kelas: ${selectedSubjectGroup.kelasListStr}`,
                                            headers,
                                            rows: printRows,
                                        })
                                    }}
                                    className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20"
                                >
                                    <Printer className="size-4" />
                                    <span>Cetak Data Siswa Mapel Ini</span>
                                </button>
                            </div>
                        ) : null
                    }
                >
                    {selectedSubjectGroup && (
                        <div className="space-y-4">
                            {/* Stats Header Bar inside Modal */}
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center text-xs">
                                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-[#b6f6d9] dark:border-emerald-700/80">
                                    <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase block">Hadir</span>
                                    <strong className="text-lg font-black text-emerald-800 dark:text-emerald-200 tabular-nums">{selectedSubjectGroup.hadir}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border-2 border-violet-200 dark:border-violet-800/70">
                                    <span className="text-[10px] font-extrabold text-violet-700 dark:text-violet-400 uppercase block">Terlambat</span>
                                    <strong className="text-lg font-black text-violet-800 dark:text-violet-200 tabular-nums">{selectedSubjectGroup.terlambat}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-200 dark:border-sky-800/70">
                                    <span className="text-[10px] font-extrabold text-sky-700 dark:text-sky-400 uppercase block">Izin</span>
                                    <strong className="text-lg font-black text-sky-800 dark:text-sky-200 tabular-nums">{selectedSubjectGroup.izin}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-200 dark:border-amber-800/70">
                                    <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-400 uppercase block">Sakit</span>
                                    <strong className="text-lg font-black text-amber-800 dark:text-amber-200 tabular-nums">{selectedSubjectGroup.sakit}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-800/70">
                                    <span className="text-[10px] font-extrabold text-rose-700 dark:text-rose-400 uppercase block">Alpha</span>
                                    <strong className="text-lg font-black text-rose-800 dark:text-rose-200 tabular-nums">{selectedSubjectGroup.alpa}</strong>
                                </div>
                            </div>

                            {/* Table of Students inside Modal */}
                            <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                                <TableRoot className="w-full text-left text-xs border-collapse">
                                    <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                                        <TableRow>
                                            <TableHead className="py-2.5 px-3 w-10 text-center">NO</TableHead>
                                            <TableHead className="py-2.5 px-3">SISWA</TableHead>
                                            <TableHead className="py-2.5 px-3">NIS</TableHead>
                                            <TableHead className="py-2.5 px-3">KELAS</TableHead>
                                            <TableHead className="py-2.5 px-3">TANGGAL</TableHead>
                                            <TableHead className="py-2.5 px-3 text-center">STATUS</TableHead>
                                            <TableHead className="py-2.5 px-3">CATATAN</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                                        {selectedSubjectGroup.studentRows.map((sRow, idx) => {
                                            const st = normalisasiStatus(sRow.status_hadir)
                                            return (
                                                <TableRow key={sRow.id || idx} className="hover:bg-emerald-50/40 transition-colors dark:hover:bg-emerald-950/30">
                                                    <TableCell className="py-2.5 px-3 text-center text-slate-400 font-semibold">{idx + 1}</TableCell>
                                                    <TableCell className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                                                        <HoverCard>
                                                            <HoverCardTrigger className="cursor-pointer text-left focus:outline-none block">
                                                                <span
                                                                    onClick={() => openStudentProfile(sRow.siswa)}
                                                                    className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
                                                                >
                                                                    {sRow.siswa?.full_name || '-'}
                                                                </span>
                                                            </HoverCardTrigger>
                                                            <HoverCardContent side="right" align="start" className="w-64 p-3 bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-xl rounded-xl z-50">
                                                                <div className="space-y-2">
                                                                    <h4 className="font-bold text-slate-900 dark:text-white text-xs">{sRow.siswa?.full_name}</h4>
                                                                    <p className="text-xs text-slate-500">NIS: {sRow.siswa?.nis || '-'}</p>
                                                                    <div className="text-xs text-slate-600 dark:text-slate-300">
                                                                        <span>Kelas: {getNamaKelas(sRow)}</span> | <span>Tanggal: {formatTanggal(sRow.tanggal)}</span>
                                                                    </div>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openStudentProfile(sRow.siswa)}
                                                                        className="w-full py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                                                                    >
                                                                        Profil Siswa
                                                                    </button>
                                                                </div>
                                                            </HoverCardContent>
                                                        </HoverCard>
                                                    </TableCell>
                                                    <TableCell className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-300">{sRow.siswa?.nis || '-'}</TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{getNamaKelas(sRow)}</TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{formatTanggal(sRow.tanggal)}</TableCell>
                                                    <TableCell className="py-2.5 px-3 text-center">
                                                        <Badge color={getBadgeColor(st)} size="sm">
                                                            {statusLabel[st] || sRow.status_hadir || '-'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{sRow.catatan || sRow.keterangan || '-'}</TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </TableRoot>
                            </div>
                        </div>
                    )}
                </AppModal>

                {/* Student Drill-Down Detail Modal */}
                <AppModal
                    isOpen={Boolean(selectedStudentGroup)}
                    onClose={() => setSelectedStudentGroup(null)}
                    title={selectedStudentGroup ? `Detail Presensi — ${selectedStudentGroup.studentName}` : 'Detail Presensi'}
                    badge={selectedStudentGroup ? `${selectedStudentGroup.total} Record` : undefined}
                    description={selectedStudentGroup ? `NIS: ${selectedStudentGroup.nis} • ${selectedStudentGroup.unitName} • ${selectedStudentGroup.kelasName}` : ''}
                    icon={User}
                    maxWidth="max-w-4xl"
                    zIndex={70}
                    footer={
                        selectedStudentGroup ? (
                            <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedStudentGroup(null)}
                                    className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
                                >
                                    <X className="size-4" strokeWidth={2} />
                                    <span>Tutup</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const headers = ['No', 'Mata Pelajaran', 'Unit', 'Kelas', 'Tanggal', 'Status', 'Catatan']
                                        const printRows = selectedStudentGroup.subjectRows.map((r, i) => [
                                            i + 1,
                                            r.jadwal_pelajaran?.subject?.name || '-',
                                            getUnitName(r),
                                            getNamaKelas(r),
                                            formatTanggal(r.tanggal),
                                            statusLabel[normalisasiStatus(r.status_hadir)] || r.status_hadir || '-',
                                            r.catatan || r.keterangan || '-'
                                        ])
                                        printCleanTable({
                                            title: `Rincian Presensi Pembelajaran — ${selectedStudentGroup.studentName}`,
                                            subtitle: `NIS: ${selectedStudentGroup.nis} | Unit: ${selectedStudentGroup.unitName} | Kelas: ${selectedStudentGroup.kelasName}`,
                                            headers,
                                            rows: printRows,
                                        })
                                    }}
                                    className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20"
                                >
                                    <Printer className="size-4" />
                                    <span>Cetak Presensi Siswa Ini</span>
                                </button>
                            </div>
                        ) : null
                    }
                >
                    {selectedStudentGroup && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center text-xs">
                                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-[#b6f6d9] dark:border-emerald-700/80">
                                    <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 uppercase block">Hadir</span>
                                    <strong className="text-lg font-black text-emerald-800 dark:text-emerald-200 tabular-nums">{selectedStudentGroup.hadir}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/40 border-2 border-violet-200 dark:border-violet-800/70">
                                    <span className="text-[10px] font-extrabold text-violet-700 dark:text-violet-400 uppercase block">Terlambat</span>
                                    <strong className="text-lg font-black text-violet-800 dark:text-violet-200 tabular-nums">{selectedStudentGroup.terlambat}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border-2 border-sky-200 dark:border-sky-800/70">
                                    <span className="text-[10px] font-extrabold text-sky-700 dark:text-sky-400 uppercase block">Izin</span>
                                    <strong className="text-lg font-black text-sky-800 dark:text-sky-200 tabular-nums">{selectedStudentGroup.izin}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-200 dark:border-amber-800/70">
                                    <span className="text-[10px] font-extrabold text-amber-700 dark:text-amber-400 uppercase block">Sakit</span>
                                    <strong className="text-lg font-black text-amber-800 dark:text-amber-200 tabular-nums">{selectedStudentGroup.sakit}</strong>
                                </div>
                                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-200 dark:border-rose-800/70">
                                    <span className="text-[10px] font-extrabold text-rose-700 dark:text-rose-400 uppercase block">Alpha</span>
                                    <strong className="text-lg font-black text-rose-800 dark:text-rose-200 tabular-nums">{selectedStudentGroup.alpa}</strong>
                                </div>
                            </div>

                            <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                                <TableRoot className="w-full text-left text-xs border-collapse">
                                    <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                                        <TableRow>
                                            <TableHead className="py-2.5 px-3 w-10 text-center">NO</TableHead>
                                            <TableHead className="py-2.5 px-3">MATA PELAJARAN</TableHead>
                                            <TableHead className="py-2.5 px-3">KELAS</TableHead>
                                            <TableHead className="py-2.5 px-3">TANGGAL</TableHead>
                                            <TableHead className="py-2.5 px-3 text-center">STATUS</TableHead>
                                            <TableHead className="py-2.5 px-3">CATATAN</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                                        {selectedStudentGroup.subjectRows.map((sRow, idx) => {
                                            const st = normalisasiStatus(sRow.status_hadir)
                                            return (
                                                <TableRow key={sRow.id || idx} className="hover:bg-emerald-50/40 transition-colors dark:hover:bg-emerald-950/30">
                                                    <TableCell className="py-2.5 px-3 text-center text-slate-400 font-semibold">{idx + 1}</TableCell>
                                                    <TableCell className="py-2.5 px-3 font-semibold text-slate-900 dark:text-slate-100">
                                                        {sRow.jadwal_pelajaran?.subject?.name || '-'}
                                                    </TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{getNamaKelas(sRow)}</TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{formatTanggal(sRow.tanggal)}</TableCell>
                                                    <TableCell className="py-2.5 px-3 text-center">
                                                        <Badge color={getBadgeColor(st)} size="sm">
                                                            {statusLabel[st] || sRow.status_hadir || '-'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="py-2.5 px-3 text-slate-500 dark:text-slate-400">{sRow.catatan || sRow.keterangan || '-'}</TableCell>
                                                </TableRow>
                                            )
                                        })}
                                    </TableBody>
                                </TableRoot>
                            </div>
                        </div>
                    )}
                </AppModal>

                {/* Summary Card Interactive Datatable Modal */}
                {cardModal.isOpen && (
                    <AppModal
                        isOpen={cardModal.isOpen}
                        onOpenChange={(open) => !open && closeCardModal()}
                        modalClassName="z-[70] bg-slate-950/70 backdrop-blur-md"
                        className="w-full max-w-4xl max-h-[90vh] flex flex-col p-0 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xl"
                    >
                        <div className="p-6 flex flex-col h-full overflow-hidden">
                            <DialogHeader className="flex flex-row items-center justify-between pb-4 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <DialogTitle className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                            {cardModal.title}
                                        </DialogTitle>
                                        <Badge color={getBadgeColor(cardModal.statusKey)} size="md">
                                            {modalRows.length} Data
                                        </Badge>
                                    </div>
                                    <DialogDescription className="text-xs text-slate-500 mt-1">
                                        Daftar siswa dengan profil dan rincian status absensi pada unit pendidikan
                                    </DialogDescription>
                                </div>
                            </DialogHeader>

                            <DialogBody className="flex-1 overflow-y-auto py-4 space-y-4">
                                {/* Modal Toolbar: Search & Export */}
                                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                                    <div className="relative w-full sm:w-80">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                        <input
                                            type="text"
                                            placeholder="Cari nama siswa, NIS, atau kelas..."
                                            value={cardModal.searchQuery}
                                            onChange={(e) => setCardModal((prev) => ({ ...prev, searchQuery: e.target.value, page: 1 }))}
                                            className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-slate-900 border-2 border-[#b6f6d9] dark:border-emerald-800/60 dark:border-emerald-700/80 rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                                        />
                                        {cardModal.searchQuery && (
                                            <button
                                                type="button"
                                                onClick={() => setCardModal((prev) => ({ ...prev, searchQuery: '', page: 1 }))}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            >
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => downloadRows(modalRows, `detail-${cardModal.statusKey}-absensi.csv`)}
                                            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 dark:border-emerald-700/80 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm"
                                        >
                                            <Download className="h-3.5 w-3.5 text-emerald-600" />
                                            Unduh Excel/CSV
                                        </button>
                                    </div>
                                </div>

                                {/* Modal Datatable */}
                                <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                                    <TableRoot className="w-full text-left text-xs">
                                        <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/60 dark:text-emerald-100 font-bold text-xs uppercase tracking-wider">
                                            <TableRow>
                                                <TableHead className="py-3 px-4">No</TableHead>
                                                <TableHead className="py-3 px-4">Siswa</TableHead>
                                                <TableHead className="py-3 px-4">Unit Pendidikan</TableHead>
                                                <TableHead className="py-3 px-4">Kelas</TableHead>
                                                <TableHead className="py-3 px-4">Tanggal</TableHead>
                                                <TableHead className="py-3 px-4">Mata Pelajaran</TableHead>
                                                <TableHead className="py-3 px-4">Status</TableHead>
                                                <TableHead className="py-3 px-4">Catatan</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                                            {paginatedModalRows.length > 0 ? (
                                                paginatedModalRows.map((row, idx) => {
                                                    const status = normalisasiStatus(row.status_hadir)
                                                    const studentName = row.siswa?.full_name || 'Siswa'
                                                    const studentNis = row.siswa?.nis || '-'
                                                    const studentPhoto = row.siswa?.photo_url || row.siswa?.photo || row.siswa?.photo_thumb
                                                    const kelasName = getNamaKelas(row)
                                                    const unitName = getUnitName(row)

                                                    return (
                                                        <TableRow key={row.id || idx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                                            <TableCell className="py-3 px-4 font-medium text-slate-500">
                                                                {(cardModal.page - 1) * MODAL_PAGE_SIZE + idx + 1}
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()
                                                                        openStudentProfile(row.siswa)
                                                                    }}
                                                                    className="text-left group cursor-pointer focus:outline-none"
                                                                    title={`Klik untuk melihat profil ${studentName}`}
                                                                >
                                                                    <PersonIdentityCell
                                                                        src={studentPhoto}
                                                                        name={studentName}
                                                                        subtitle={studentNis ? `NIS: ${studentNis}` : null}
                                                                        className="group-hover:opacity-80 transition-opacity"
                                                                    />
                                                                </button>
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4">
                                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                                                                    {unitName}
                                                                </span>
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                                                                {kelasName}
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                                                {formatTanggal(row.tanggal)}
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4 text-slate-700 dark:text-slate-300">
                                                                {row.jadwal_pelajaran?.subject?.name || '-'}
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4">
                                                                <Badge color={getBadgeColor(status)} size="sm">
                                                                    {statusLabel[status] || row.status_hadir || '-'}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="py-3 px-4 text-slate-500 max-w-md truncate">
                                                                {row.catatan || row.keterangan || '-'}
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                })
                                            ) : (
                                                <TableRow>
                                                    <TableCell colSpan="8" className="py-8 text-center text-slate-400 font-medium">
                                                        {cardModal.searchQuery ? 'Tidak ada data siswa yang cocok dengan pencarian.' : 'Belum ada data pada kategori ini.'}
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </TableRoot>
                                </div>
                            </DialogBody>

                            <DialogFooter className="flex items-center justify-between pt-4 border-t border-emerald-200/80 dark:border-emerald-800/60">
                                <span className="text-xs text-slate-500 font-medium">
                                    Menampilkan {modalRows.length ? (cardModal.page - 1) * MODAL_PAGE_SIZE + 1 : 0}–{Math.min(cardModal.page * MODAL_PAGE_SIZE, modalRows.length)} dari {modalRows.length} data siswa
                                </span>
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1 mr-4">
                                        <button
                                            type="button"
                                            disabled={cardModal.page === 1}
                                            onClick={() => setCardModal((prev) => ({ ...prev, page: prev.page - 1 }))}
                                            className="p-1 rounded border border-emerald-200/80 dark:border-emerald-800/60 dark:border-emerald-700/80 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </button>
                                        <span className="text-xs font-semibold px-2 text-slate-700 dark:text-slate-300">
                                            {cardModal.page} / {modalTotalPages}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={cardModal.page === modalTotalPages}
                                            onClick={() => setCardModal((prev) => ({ ...prev, page: prev.page + 1 }))}
                                            className="p-1 rounded border border-emerald-200/80 dark:border-emerald-800/60 dark:border-emerald-700/80 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <Button variant="ghost" onClick={closeCardModal}>
                                        Tutup
                                    </Button>
                                </div>
                            </DialogFooter>
                        </div>
                    </AppModal>
                )}

                {/* Student Profile Detail Modal */}
                {isProfileModalOpen && selectedStudentProfile && (
                    <AppModal
                        isOpen={isProfileModalOpen}
                        onOpenChange={(open) => !open && setIsProfileModalOpen(false)}
                        modalClassName="z-[70] bg-slate-950/70 backdrop-blur-md"
                        className="w-full max-w-xl p-0 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xl"
                    >
                        <div className="p-6">
                            <DialogHeader className="flex flex-col items-center text-center pb-4 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <Avatar size="xl" src={selectedStudentProfile.photo_thumb || selectedStudentProfile.photo_url || selectedStudentProfile.photo} alt={selectedStudentProfile.full_name} className="mb-3 size-20 shadow-md">
                                    <AvatarFallback className="bg-emerald-600 text-white font-black text-2xl">
                                        {(selectedStudentProfile.full_name || 'S')[0]}
                                    </AvatarFallback>
                                </Avatar>
                                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
                                    {selectedStudentProfile.full_name}
                                </DialogTitle>
                                <DialogDescription className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                                    <span>NIS: {selectedStudentProfile.nis || '-'}</span>
                                    {selectedStudentProfile.nisn && <span>&bull; NISN: {selectedStudentProfile.nisn}</span>}
                                </DialogDescription>
                                <div className="flex items-center gap-2 mt-2">
                                    <Badge color="emerald" size="sm">
                                        {selectedStudentProfile.educationUnit?.name || selectedStudentProfile.kelas?.unit_pendidikan?.name || 'Unit Pendidikan'}
                                    </Badge>
                                    <Badge color="sky" size="sm">
                                        {selectedStudentProfile.kelas?.nama_kelas || selectedStudentProfile.kelas?.kode_kelas || 'Kelas'}
                                    </Badge>
                                </div>
                            </DialogHeader>

                            <DialogBody className="py-4 space-y-3">
                                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
                                    <div>
                                        <span className="text-xs font-medium text-slate-400 block mb-0.5">Jenis Kelamin</span>
                                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                                            {selectedStudentProfile.gender === 'L' || selectedStudentProfile.gender === 'male' ? 'Laki-laki' : 'Perempuan'}
                                        </strong>
                                    </div>
                                    <div>
                                        <span className="text-xs font-medium text-slate-400 block mb-0.5">Status Keaktifan</span>
                                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                                            <span className="size-2 rounded-full bg-emerald-500" /> Aktif
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-xs font-medium text-slate-400 block mb-0.5">Tempat, Tgl Lahir</span>
                                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                                            {selectedStudentProfile.birth_place ? `${selectedStudentProfile.birth_place}, ` : ''}{selectedStudentProfile.birth_date || '-'}
                                        </strong>
                                    </div>
                                    <div>
                                        <span className="text-xs font-medium text-slate-400 block mb-0.5">Agama</span>
                                        <strong className="text-slate-800 dark:text-slate-200 font-semibold">
                                            {selectedStudentProfile.religion || 'Islam'}
                                        </strong>
                                    </div>
                                    <div className="col-span-2">
                                        <span className="text-xs font-medium text-slate-400 block mb-0.5">Alamat Tempat Tinggal</span>
                                        <strong className="text-slate-800 dark:text-slate-200 font-semibold block leading-relaxed">
                                            {selectedStudentProfile.address || 'Alamat belum diisi.'}
                                        </strong>
                                    </div>
                                </div>
                            </DialogBody>

                            <DialogFooter className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex justify-end">
                                <Button variant="ghost" onClick={() => setIsProfileModalOpen(false)}>
                                    Tutup Profil
                                </Button>
                            </DialogFooter>
                        </div>
                    </AppModal>
                )}

                {/* Export Modal (.csv, .xlsx, .xls) */}
                {isExportModalOpen && (
                    <AppModal
                        isOpen={isExportModalOpen}
                        onOpenChange={(open) => !open && setIsExportModalOpen(false)}
                        modalClassName="z-[70] bg-slate-950/70 backdrop-blur-md"
                        className="w-full max-w-md p-0 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xl"
                    >
                        <div className="p-6">
                            <DialogHeader className="pb-3 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-sm">
                                        <Download1 className="size-5 text-white" />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100">
                                            Export Data Absensi
                                        </DialogTitle>
                                        <DialogDescription className="text-xs text-slate-500 mt-0.5">
                                            Ekspor {rows.length} data sesuai filter aktif.
                                        </DialogDescription>
                                    </div>
                                </div>
                            </DialogHeader>

                            <DialogBody className="py-4 space-y-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                        Pilih Format File Ekspor:
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {[
                                            { id: 'csv', label: 'CSV (.csv)', desc: 'Comma Separated' },
                                            { id: 'xlsx', label: 'Excel (.xlsx)', desc: 'Office OpenXML' },
                                            { id: 'xls', label: 'Excel 97-2003 (.xls)', desc: 'Binary Spreadsheet' },
                                        ].map((fmt) => (
                                            <button
                                                key={fmt.id}
                                                type="button"
                                                onClick={() => setExportFormat(fmt.id)}
                                                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${exportFormat === fmt.id
                                                    ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20 font-bold'
                                                    : 'border-emerald-200/80 dark:border-emerald-700/80 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                                                    }`}
                                            >
                                                <FileSpreadsheet className="size-5 text-amber-600 mb-1" />
                                                <span className="text-xs font-bold block">{fmt.label}</span>
                                                <span className="text-[10px] text-slate-400 block mt-0.5">{fmt.desc}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-emerald-200/60 dark:border-emerald-700/80/60 text-xs text-slate-600 dark:text-slate-400">
                                    <span className="font-semibold block mb-0.5 text-slate-800 dark:text-slate-200">Keterangan:</span>
                                    File akan mengekspor {rows.length} baris data terfilter termasuk NIS, NISN, Nama Siswa, Unit, Kelas, Tanggal, Mata Pelajaran, Status Presensi, dan Catatan.
                                </div>
                            </DialogBody>

                            <DialogFooter className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex justify-end gap-2">
                                <Button variant="ghost" onClick={() => setIsExportModalOpen(false)}>
                                    Batal
                                </Button>
                                <Button
                                    variant="primary"
                                    className="bg-amber-600 hover:bg-amber-700 text-slate-600"
                                    onClick={async () => {
                                        try {
                                            setNotice('Sedang menyiapkan file unduhan...')
                                            await downloadFileFromApi(
                                                '/attendance/reports/export',
                                                exportFormat,
                                                `laporan-absensi-${filters.unit_id ? 'unit' : 'semua'}`,
                                                {
                                                    unit_id: filters.unit_id || undefined,
                                                    class_id: filters.class_id || undefined,
                                                    month: filters.month || undefined,
                                                    date_from: filters.date_from || undefined,
                                                    date_to: filters.date_to || undefined,
                                                    status: filters.status || undefined,
                                                    subject_id: filters.subject_id || undefined,
                                                }
                                            )
                                            setIsExportModalOpen(false)
                                            setNotice(`Berhasil mengekspor data absensi ke format .${exportFormat}`)
                                        } catch (err) {
                                            console.error('Export error:', err)
                                            setNotice('Gagal mengekspor data absensi')
                                        }
                                    }}
                                >
                                    <Download className="size-4 mr-1.5" /> Unduh .{exportFormat.toUpperCase()}
                                </Button>
                            </DialogFooter>
                        </div>
                    </AppModal>
                )}

                {/* Import Modal (.csv, .xlsx, .xls) */}
                {isImportModalOpen && (
                    <AppModal
                        isOpen={isImportModalOpen}
                        onOpenChange={(open) => !open && setIsImportModalOpen(false)}
                        modalClassName="z-[70] bg-slate-950/70 backdrop-blur-md"
                        className="w-full max-w-xl p-0 rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xl"
                    >
                        <div className="p-6">
                            <DialogHeader className="pb-3 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-sm">
                                        <Upload1 className="size-5 text-white" />
                                    </div>
                                    <div>
                                        <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100">
                                            Import Data Absensi Pembelajaran
                                        </DialogTitle>
                                        <DialogDescription className="text-xs text-slate-500 mt-0.5">
                                            Upload file spreadsheet (.csv, .xlsx, .xls) berisi data presensi siswa.
                                        </DialogDescription>
                                    </div>
                                </div>
                            </DialogHeader>

                            <DialogBody className="py-4 space-y-4">
                                <div className="flex items-center justify-between p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
                                    <div>
                                        <span className="text-xs font-bold text-sky-900 dark:text-sky-200 block">Template Format Import</span>
                                        <span className="text-xs text-sky-700 dark:text-sky-400 block">Unduh contoh template dengan header NIS, Tanggal, Status, dsb.</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const templateHeaders = 'nis,nama_siswa,tanggal,status,catatan\n23001,"Ahmad Zaky",2026-08-17,hadir,"Hadir tepat waktu"\n23002,"Aisyah Humaira",2026-08-17,izin,"Izin sakit"\n'
                                            const blob = new Blob([`\uFEFF${templateHeaders}`], { type: 'text/csv;charset=utf-8' })
                                            const url = URL.createObjectURL(blob)
                                            const a = document.createElement('a')
                                            a.href = url
                                            a.download = 'template-import-absensi.csv'
                                            a.click()
                                            URL.revokeObjectURL(url)
                                        }}
                                        className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs hover:bg-sky-700 transition-colors shadow-2xs cursor-pointer"
                                    >
                                        <Download className="size-3.5" /> Template
                                    </button>
                                </div>

                                <div className="space-y-2">
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                                        Pilih File (.csv, .xlsx, .xls):
                                    </label>
                                    <div
                                        className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-emerald-200/80 dark:border-emerald-700/80 rounded-xl bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                        onClick={() => importInputRef.current?.click()}
                                    >
                                        <Upload className="size-8 text-sky-500 mb-2" />
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                            {importFile ? importFile.name : 'Klik untuk memilih atau drag & drop file'}
                                        </span>
                                        <span className="text-xs text-slate-400 mt-1">Format didukung: CSV (.csv), Excel (.xlsx, .xls)</span>
                                        <input
                                            ref={importInputRef}
                                            type="file"
                                            accept=".csv, .xlsx, .xls, text/csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                                            className="hidden"
                                            onChange={(e) => {
                                                if (e.target.files?.[0]) {
                                                    setImportFile(e.target.files[0])
                                                    setImportError('')
                                                }
                                            }}
                                        />
                                    </div>
                                </div>

                                {importError && (
                                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-emerald-200/80 dark:border-emerald-800/60 text-xs text-rose-700 dark:text-rose-300 font-medium">
                                        {importError}
                                    </div>
                                )}
                            </DialogBody>

                            <DialogFooter className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex justify-end gap-2">
                                <Button variant="ghost" onClick={() => { setIsImportModalOpen(false); setImportFile(null); setImportError('') }}>
                                    Batal
                                </Button>
                                <Button
                                    variant="primary"
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
                                    disabled={!importFile || isImporting}
                                    onClick={async () => {
                                        if (!importFile) return
                                        try {
                                            setIsImporting(true)
                                            setImportError('')
                                            const text = await importFile.text()
                                            const parsed = parseImportedContent(text)
                                            if (!parsed.length) throw new Error('File tidak memiliki data untuk diimport.')

                                            const importedRows = parsed.map((item, idx) => ({
                                                id: `imported-${Date.now()}-${idx}`,
                                                tanggal: item.tanggal || new Date().toISOString().slice(0, 10),
                                                siswa: {
                                                    id: `s-imp-${idx}`,
                                                    full_name: item.nama_siswa || item.nama || 'Siswa Import',
                                                    nis: item.nis || `IMP-${idx + 1}`,
                                                    unit_id: filters.unit_id || 'unit-imp',
                                                    kelas: { nama_kelas: item.kelas || 'Rombel Import' },
                                                    educationUnit: { name: getUnitName({ siswa: { unit_id: filters.unit_id } }) },
                                                },
                                                jadwal_pelajaran: {
                                                    subject: { name: item.mata_pelajaran || item.mapel || 'Pembelajaran' },
                                                },
                                                status_hadir: item.status || 'hadir',
                                                catatan: item.catatan || 'Import data presensi',
                                            }))

                                            setReport((prev) => ({
                                                ...prev,
                                                rows: [...importedRows, ...(prev.rows || [])],
                                            }))

                                            setIsImportModalOpen(false)
                                            setImportFile(null)
                                            setNotice(`Berhasil mengimport ${importedRows.length} data presensi absensi.`)
                                        } catch (err) {
                                            setImportError(err.message || 'Gagal memproses file import.')
                                        } finally {
                                            setIsImporting(false)
                                        }
                                    }}
                                >
                                    {isImporting ? 'Memproses...' : 'Import Data'}
                                </Button>
                            </DialogFooter>
                        </div>
                    </AppModal>
                )}

                {/* HeroUI Opsi Cetak & Unduh PDF / Clean Print */}
                <PrintOptionModal
                    isOpen={printOptionModalOpen}
                    onClose={() => setPrintOptionModalOpen(false)}
                    onPrint={handlePrintClean}
                    onDownload={handleDownloadPdfTable}
                    title="Rekap Absensi Pembelajaran"
                    subtitle="Pemantauan dan rekapitulasi presensi siswa per mata pelajaran"
                    activeUnit={unitList.find((u) => String(u.id) === String(filters.unit_id || draft.unit_id)) || filters.unit_id || draft.unit_id}
                />

                {notice && <div className="attendance-report-toast" role="status">{notice}</div>}
            </section>
        </PageContainer>
    )
}
