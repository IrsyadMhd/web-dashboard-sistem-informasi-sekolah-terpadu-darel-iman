import AppPagination from '../components/app/AppPagination'
import { HeroUiHeader } from "../components/ui/HeroUiHeader"
import { resolveApiBaseUrl } from "../services/api"
import HeroUiFilterSelect from "../components/ui/HeroUiFilterSelect"
import AppModal from "../components/app/AppModal"
import { useDebounce } from '../hooks/useDebounce'
import {
  KpiStatCard
} from '../components/app'
import {
  useEffect,
  useState,
  useMemo,
  useRef
} from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query'
import {
  AnimatePresence,
  motion
} from 'framer-motion'
import {
  BookHeart,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  MessageSquareText,
  Printer,
  RotateCcw,
  Search,
  Signature,
  UserRound,
  Users,
  X,
  XCircle,
  Sparkles
} from 'lucide-react'
import Swal from '@/components/ui/compat/swal-heroui'
import {
  mutabaahService
} from '../services/mutabaahService'
import MutabaahSubNav from '../components/mutabaah/MutabaahSubNav'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import PageContainer from '../components/app/PageContainer'
import AppSkeleton from '../components/app/AppSkeleton'
import AppEmptyState from '../components/app/AppEmptyState'
import AppErrorState from '../components/app/AppErrorState'
import { TableRoot, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'
import { Pagination } from '@/components/ui/pagination'
import {
  MasterActionButton,
  MasterActionIconButton,
  SquircleActionButton,
  PrintOptionModal
} from '../components/master-data'
import {
  useAuthStore
} from '../stores/authStore'
import {
  hasRoleLevel,
  ROLE_LEVELS
} from '../auth/portalResolver'
import {
  downloadPdfTable,
  printCleanTable
} from '../utils/printHelper'
import {
  DatePicker
} from '@/components/ui/date-picker'
import './MutabaahFamilyPortal.css'
import { IconInput } from '@/components/ui/IconField'

export const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02,
    },
  },
}

export const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
}

const today = () => new Date().toLocaleDateString('en-CA')
const statusMeta = {
  good: { label: 'Baik', bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', icon: CheckCircle2 },
  less: { label: 'Kurang', bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300', icon: Clock3 },
  not_done: { label: 'Belum', bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-700 dark:text-rose-300', icon: XCircle },
  na: { label: 'N/A', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-500 dark:text-slate-400', icon: Clock3 },
}

// ── MODERN CARD TONES (§C HeroUI_Pengaturan_Halaman) ──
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
    card: 'rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-b from-slate-100/70 via-slate-50/30 to-white dark:from-slate-900/60 dark:via-slate-900 dark:to-slate-950 hover:border-slate-400',
    glow: 'bg-slate-400/20 group-hover:bg-slate-400/30',
    iconBox: '!bg-slate-600 !text-white shadow-xs rounded-full',
    iconGradient: '!bg-slate-600 !text-white shadow-xs rounded-full',
    tag: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-700/80 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
    badgeBg: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-700/80 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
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

function ModernKpiCard({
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

export default function MutabaahFamilyPortal({ mode }) {
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const roles = user?.roles || []
  const isStaff = hasRoleLevel(user, ROLE_LEVELS.MUSYRIF) // Level 1 s/d 7 (Staf Internal Sekolah)

  const [date, setDate] = useState(today)
  const [studentId, setStudentId] = useState('')
  const [unitId, setUnitId] = useState('')
  const [classId, setClassId] = useState('')
  const [search, setSearch] = useState('')
  const [signatureOpen, setSignatureOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [printModalOpen, setPrintModalOpen] = useState(false)
  const [weeklyReportModalOpen, setWeeklyReportModalOpen] = useState(false)
  const [reportRange, setReportRange] = useState('pekanan')
  const [reportDateFrom, setReportDateFrom] = useState('')
  const [reportDateTo, setReportDateTo] = useState('')

  useEffect(() => {
    const base = new Date(`${date}T12:00:00`)
    if (Number.isNaN(base.getTime())) return
    if (reportRange === 'bulanan') {
      const end = new Date(base)
      const start = new Date(base)
      start.setDate(start.getDate() - 29)
      setReportDateFrom(start.toLocaleDateString('en-CA'))
      setReportDateTo(end.toLocaleDateString('en-CA'))
    } else if (reportRange === 'semester') {
      const end = new Date(base)
      const start = new Date(base)
      start.setDate(start.getDate() - 182)
      setReportDateFrom(start.toLocaleDateString('en-CA'))
      setReportDateTo(end.toLocaleDateString('en-CA'))
    } else {
      const day = base.getDay()
      const diffToMon = day === 0 ? -6 : 1 - day
      const mon = new Date(base)
      mon.setDate(base.getDate() + diffToMon)
      const sun = new Date(mon)
      sun.setDate(mon.getDate() + 6)
      setReportDateFrom(mon.toLocaleDateString('en-CA'))
      setReportDateTo(sun.toLocaleDateString('en-CA'))
    }
  }, [reportRange, date])
  const [staffTableTab, setStaffTableTab] = useState('all')
  const [staffProgramFilter, setStaffProgramFilter] = useState('all')
  const [staffTablePage, setStaffTablePage] = useState(1)
  const [staffPageSize, setStaffPageSize] = useState(10)
  const [staffSortKey, setStaffSortKey] = useState('name')
  const [staffSortDir, setStaffSortDir] = useState('asc')
  const debouncedStaffSearch = useDebounce(search, 350)

  const serverSortCol = staffSortKey === 'progress'
    ? 'progress_today'
    : staffSortKey === 'status'
      ? 'today_status'
      : 's.full_name'

  // Master options (units, classes) for staff filtering
  const optionsQuery = useQuery({
    queryKey: ['mutabaah-portal-options'],
    queryFn: () => mutabaahService.options(),
    enabled: isStaff,
  })

  // Children query
  const children = useQuery({
    queryKey: ['parent-mutabaah-children', unitId, classId, debouncedStaffSearch],
    queryFn: () => mutabaahService.parentChildren({ unit_id: unitId, class_id: classId, search: debouncedStaffSearch }),
    enabled: mode === 'parent' || isStaff,
  })

  // Staff monitoring list (status pengisian & paraf orang tua per siswa — server-side pagination across all students)
  const staffMonitoringQuery = useQuery({
    queryKey: ['mutabaah-staff-parent-monitoring', unitId, classId, debouncedStaffSearch, date, staffTableTab, staffTablePage, staffPageSize, serverSortCol, staffSortDir],
    enabled: isStaff,
    placeholderData: keepPreviousData,
    queryFn: () => mutabaahService.recapAnalytics({
      date,
      date_from: date,
      date_to: date,
      ...(unitId ? { education_unit_id: unitId } : {}),
      ...(classId ? { class_id: classId } : {}),
      ...(debouncedStaffSearch ? { search: debouncedStaffSearch } : {}),
      ...(staffTableTab === 'signed' ? { signature_status: 'signed' } : {}),
      sort: serverSortCol,
      direction: staffSortDir,
      per_page: staffPageSize,
      page: staffTablePage,
    }),
  })

  const staffMonitoringRows = useMemo(() => {
    if (!isStaff) return []
    const unitsList = optionsQuery.data?.units || []
    const recapList = Array.isArray(staffMonitoringQuery.data?.rows?.data)
      ? staffMonitoringQuery.data.rows.data
      : (Array.isArray(staffMonitoringQuery.data?.data?.rows?.data) ? staffMonitoringQuery.data.data.rows.data : [])
    const source = recapList.length > 0
      ? recapList.map((r) => {
        const uName = r.unit_name || '-'
        const matchedUnit = unitsList.find((u) => String(u.name || '').toLowerCase() === String(uName).toLowerCase())
        const isBoarding = matchedUnit?.program_type
          ? String(matchedUnit.program_type).toLowerCase() === 'boarding'
          : /ponpes|pesantren|mahad|boarding|smait/i.test(uName)
        const progress = Number(r.progress_today ?? r.progress ?? 0)
        const isSigned = Boolean(r.parent_signed || r.signature_status === 'signed' || r.signature_status === 'approved' || ['parent_signed', 'parent_reviewed'].includes(String(r.today_status || '').toLowerCase()))
        return {
          id: String(r.id),
          name: r.full_name || r.name || '-',
          nis: r.nis || '-',
          class_name: r.class_name || '-',
          unit_name: uName,
          program: isBoarding ? 'boarding' : 'fullday',
          progress,
          isSigned,
          todayStatus: String(r.today_status || '').toLowerCase(),
          finalized: Boolean(r.finalized),
        }
      })
      : (children.data || []).map((c) => {
        const uName = c.unit || '-'
        const matchedUnit = unitsList.find((u) => String(u.name || '').toLowerCase() === String(uName).toLowerCase())
        const isBoarding = matchedUnit?.program_type
          ? String(matchedUnit.program_type).toLowerCase() === 'boarding'
          : /ponpes|pesantren|mahad|boarding|smait/i.test(uName)
        return {
          id: String(c.id),
          name: c.name || '-',
          nis: c.nis || '-',
          class_name: c.class_name || '-',
          unit_name: uName,
          program: isBoarding ? 'boarding' : 'fullday',
          progress: Number(c.progress || 0),
          isSigned: Boolean(c.parent_signed),
          todayStatus: '',
          finalized: Boolean(c.finalized),
        }
      })
    return source
  }, [isStaff, staffMonitoringQuery.data, children.data, optionsQuery.data?.units])

  const handleStaffSort = (key) => {
    if (staffSortKey === key) {
      setStaffSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setStaffSortKey(key)
      setStaffSortDir('asc')
    }
    setStaffTablePage(1)
  }

  const renderStaffSortIcon = (key) => {
    if (staffSortKey !== key) return <span className="ml-1 text-[10px] opacity-40">⇅</span>
    return <span className="ml-1 text-[10px] font-black text-emerald-700 dark:text-emerald-300">{staffSortDir === 'desc' ? '▼' : '▲'}</span>
  }

  const filteredStaffRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = staffMonitoringRows.filter((r) => {
      if (staffProgramFilter !== 'all' && r.program !== staffProgramFilter) return false
      if (staffTableTab === 'signed' && !r.isSigned) return false
      if (staffTableTab === 'filled' && !(r.progress > 0 && !r.isSigned)) return false
      if (staffTableTab === 'empty' && r.progress !== 0) return false
      if (q) {
        const hay = `${r.name} ${r.nis} ${r.class_name} ${r.unit_name}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    const dir = staffSortDir === 'desc' ? -1 : 1
    return [...filtered].sort((a, b) => {
      if (staffSortKey === 'progress') return (a.progress - b.progress) * dir
      if (staffSortKey === 'status') {
        const sa = a.isSigned ? 2 : a.progress > 0 ? 1 : 0
        const sb = b.isSigned ? 2 : b.progress > 0 ? 1 : 0
        return (sa - sb) * dir
      }
      const va = String(a[staffSortKey] || '').toLowerCase()
      const vb = String(b[staffSortKey] || '').toLowerCase()
      return va.localeCompare(vb, 'id') * dir
    })
  }, [staffMonitoringRows, staffProgramFilter, staffTableTab, search, staffSortKey, staffSortDir])

  const staffRecapMeta = staffMonitoringQuery.data?.rows || staffMonitoringQuery.data?.data?.rows || null
  const isServerPaginated = Boolean(staffRecapMeta && Array.isArray(staffRecapMeta.data))
  const staffTotalPages = isServerPaginated ? Math.max(1, Number(staffRecapMeta.last_page || 1)) : Math.max(1, Math.ceil(filteredStaffRows.length / staffPageSize))
  const staffTotalRows = isServerPaginated && staffProgramFilter === 'all' && (staffTableTab === 'all' || staffTableTab === 'signed')
    ? Number(staffRecapMeta.total ?? filteredStaffRows.length)
    : filteredStaffRows.length
  const staffSafePage = Math.min(staffTablePage, staffTotalPages)
  const paginatedStaffRows = useMemo(() => {
    if (isServerPaginated) return filteredStaffRows
    const start = (staffSafePage - 1) * staffPageSize
    return filteredStaffRows.slice(start, start + staffPageSize)
  }, [isServerPaginated, filteredStaffRows, staffSafePage, staffPageSize])

  const unitOptions = useMemo(() => {
    const list = (optionsQuery.data?.units || []).map((u) => ({
      value: String(u.id),
      label: u.name,
    }))
    return [{ value: '', label: 'Semua Unit' }, ...list]
  }, [optionsQuery.data?.units])

  const santriOptions = useMemo(() => {
    const childList = children.data || []
    if (childList.length > 0) {
      return childList.map((child) => ({
        value: String(child.id),
        label: child.name,
        subtext: `Kelas ${child.class_name || '-'} (${child.unit || '-'})`,
      }))
    }
    if (isStaff && staffMonitoringRows.length > 0) {
      return staffMonitoringRows.map((row) => ({
        value: String(row.id),
        label: row.name,
        subtext: `Kelas ${row.class_name || '-'} (${row.unit_name || '-'})`,
      }))
    }
    return []
  }, [children.data, isStaff, staffMonitoringRows])

  useEffect(() => {
    if (!santriOptions.length) return
    const existsInOptions = santriOptions.some((opt) => String(opt.value) === String(studentId))
    if (!studentId || (isStaff && debouncedStaffSearch && !existsInOptions)) {
      setStudentId(String(santriOptions[0].value))
    }
  }, [santriOptions, studentId, isStaff, debouncedStaffSearch])

  const enabled = mode === 'student' || Boolean(studentId)
  const overview = useQuery({
    queryKey: ['family-mutabaah', mode, studentId, date],
    queryFn: () => (mode === 'parent' || isStaff ? mutabaahService.parentMutabaah(studentId, { date }) : mutabaahService.studentMutabaah({ date })),
    enabled,
    placeholderData: keepPreviousData,
  })

  const history = useQuery({
    queryKey: ['family-mutabaah-history', mode, studentId, date],
    queryFn: () => (mode === 'parent' || isStaff ? mutabaahService.parentHistory(studentId, { until: date }) : mutabaahService.studentMutabaahHistory({ until: date })),
    enabled,
  })

  const weeklyReportQuery = useQuery({
    queryKey: ['family-mutabaah-weekly-preview', studentId, reportRange, reportDateFrom, reportDateTo],
    queryFn: () => mutabaahService.parentReportPreview(studentId, {
      range: reportRange,
      date,
      ...(reportDateFrom && reportDateTo ? { date_from: reportDateFrom, date_to: reportDateTo } : {}),
    }),
    enabled: Boolean(studentId) && weeklyReportModalOpen && Boolean(reportDateFrom) && Boolean(reportDateTo),
  })

  const data = overview.data

  const changeDay = (offset) => {
    const current = new Date(`${date}T12:00:00`)
    current.setDate(current.getDate() + offset)
    setDate(current.toLocaleDateString('en-CA'))
  }

  const sign = useMutation({
    mutationFn: ({ id, payload }) => mutabaahService.parentSignature(id, payload),
    onSuccess: (result) => {
      setSignatureOpen(false)
      queryClient.invalidateQueries({ queryKey: ['family-mutabaah'] })
      Swal.fire({ icon: 'success', title: 'Paraf tersimpan', text: result.message, timer: 1500, showConfirmButton: false })
    },
    onError: showError,
  })

  const updateNote = useMutation({
    mutationFn: ({ notes }) => mutabaahService.finalizeStudent({ student_id: studentId, supervisor_notes: notes }),
    onSuccess: (result) => {
      setNoteOpen(false)
      queryClient.invalidateQueries({ queryKey: ['family-mutabaah'] })
      Swal.fire({ icon: 'success', title: 'Catatan tersimpan', text: result?.message || 'Catatan pembimbing berhasil diperbarui.', timer: 1500, showConfirmButton: false })
    },
    onError: showError,
  })

  const handlePrint = (type) => {
    setPrintModalOpen(false)
    const activeStudent = children.data?.find((c) => String(c.id) === String(studentId)) || data?.student
    const studentName = activeStudent?.name || 'Santri'

    const columns = [
      { key: 'category', label: 'Kategori' },
      { key: 'name', label: 'Nama Agenda' },
      { key: 'status_label', label: 'Status' },
      { key: 'notes', label: 'Catatan' },
    ]

    const rows = (data?.today?.details || []).map((item) => ({
      category: item.category || '-',
      name: item.name || '-',
      status_label: statusMeta[item.status_value]?.label || 'Belum',
      notes: item.notes || '-',
    }))

    const payload = {
      title: `Laporan Mutaba'ah - ${studentName}`,
      subtitle: `Tanggal: ${new Date(`${date}T12:00:00`).toLocaleDateString('id-ID', { dateStyle: 'full' })}`,
      headers: columns.map((c) => c.label),
      rows: rows.map((r) => columns.map((c) => String(r[c.key] || '-'))),
    }

    if (type === 'clean') {
      printCleanTable(payload)
    } else {
      downloadPdfTable({ ...payload, filename: `Mutabaah_${studentName}_${date}.pdf` })
    }
  }

  return (
    <PageContainer className="space-y-6 pb-12">
      {/* BREADCRUMB NAV (§W) */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible" className="print:hidden">
        <AppBreadcrumb
          items={[
            { label: 'Dashboard', href: '/dashboard' },
            { label: 'Mutaba’ah Yaumiyyah', href: '/dashboard/mutabaah' },
            { label: 'Monitoring Orang Tua' },
          ]}
        />
      </motion.div>

      {/* MODERN HERO CARD HEADER (§B / §7.7 Vivid Emerald Responsive Hero) */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible" className="print:hidden">
        <HeroUiHeader
          title="Monitoring Mutaba’ah Yaumiyyah"
          subtitle={isStaff
            ? "Pantau pembiasaan ibadah harian seluruh santri, cek status paraf orang tua, dan beri catatan supervisi pembimbing."
            : "Pantau pembiasaan ibadah harian santri, rekap mingguan/bulanan, dan berikan paraf persetujuan."}
          badge={isStaff ? "Supervisi Sekolah" : "Portal Orang Tua"}
          icon={BookHeart}
          actions={
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 shadow-2xs">
              <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="tabular-nums">{children.data?.length || (data?.student ? 1 : 0)} Santri Terhubung</span>
            </span>
          }
        />
      </motion.div>

      {/* 📊 KPI CARDS GRID (§C + §7.3) */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ModernKpiCard
          icon={Users}
          label="Total Santri Terhubung"
          value={children.data?.length || (data?.student ? 1 : 0)}
          subtext={isStaff ? 'Santri terpilih / binaan' : 'Anak terdaftar di portal'}
          footerLabel="Data Terhubung"
          tag="Terhubung"
          tone="blue"
        />
        <ModernKpiCard
          icon={CheckCircle2}
          label="Pencapaian Hari Ini"
          value={`${Math.round(data?.today?.score || 0)}%`}
          subtext="Capaian amalan ibadah harian"
          footerLabel="Skor Harian"
          tag="Harian"
          tone="emerald"
        />
        <ModernKpiCard
          icon={Signature}
          label="Status Paraf Ortu"
          value={data?.today?.signature ? 'Sudah Diparaf' : 'Menunggu Paraf'}
          subtext={data?.today?.signature ? `Jenis: ${data.today.signature.signature_status}` : 'Belum dikonfirmasi ortu'}
          footerLabel="Konfirmasi Ortu"
          tag="Paraf"
          tone={data?.today?.signature ? 'emerald' : 'amber'}
        />
        <ModernKpiCard
          icon={History}
          label="Riwayat Mutabaah"
          value={history.data?.rows?.data?.length || 0}
          subtext="Hari difinalisasi tersimpan"
          footerLabel="Log Tersimpan"
          tag="Riwayat"
          tone="blue"
        />
      </motion.div>

      {/* 🧭 SUB NAV */}
      <MutabaahSubNav />

      {/* 🟢 MAIN WORKSPACE CONTAINER (SPLIT CARDS & GRIDS) */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="space-y-5"
      >
        {/* CARD 1: HEADER & FILTERS */}
        <section className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-sm dark:bg-[#1B2433]">
          {/* BARIS 1: TITLE & ACTION BUTTONS (§H.5) */}
          <motion.div variants={itemVariants} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3.5 sm:px-6 md:px-8 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-emerald-200/80 dark:border-emerald-800/60">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shrink-0 shadow-xs">
                <BookHeart className="size-5" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 border border-emerald-200/80 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/60">
                  {isStaff ? 'Supervisi & Monitoring Sekolah' : 'Portal Monitoring Orang Tua'}
                </span>
                <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white mt-0.5">Monitoring Mutaba’ah Yaumiyyah</h1>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                  {isStaff
                    ? 'Pantau pembiasaan ibadah harian seluruh santri, cek status paraf orang tua, dan beri catatan supervisi pembimbing.'
                    : 'Pantau pembiasaan ibadah harian santri, rekap mingguan/bulanan, dan berikan paraf persetujuan.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 self-start sm:self-auto flex-wrap">
              {/* PRINT BUTTON */}
              {Boolean(studentId) && (
                <SquircleActionButton variant="secondary" icon={FileText} label="Lihat Laporan Pekanan" onClick={() => setWeeklyReportModalOpen(true)} />
              )}
              <SquircleActionButton variant="print" icon={Printer} label="Cetak Data" onClick={() => setPrintModalOpen(true)} />

              {/* EXPORT BUTTON */}
              <SquircleActionButton variant="export" icon={Download} label="Export PDF" onClick={() => handlePrint('pdf')} />

              {/* MUSYRIF / STAFF NOTE ACTION BUTTON */}
              {isStaff && data?.today && (
                <button
                  type="button"
                  onClick={() => setNoteOpen(true)}
                  title="Edit Catatan Pembimbing"
                  className="inline-flex size-9 items-center justify-center rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition-all active:scale-95 cursor-pointer border-2 border-amber-500"
                >
                  <Edit3 className="size-4" />
                </button>
              )}

              {/* PARAF ACTION BUTTON (Khusus Akun Orang Tua, bukan Staff) */}
              {mode === 'parent' && !isStaff && data?.today && (
                <SquircleActionButton variant="secondary" icon={Signature} label="Beri Paraf Ortu" onClick={() => setSignatureOpen(true)} />
              )}
            </div>
          </motion.div>

          {/* BARIS 2: CONTROLS & FILTERS (§7.9 flex-wrap + field §J.3) */}
          <motion.div variants={itemVariants} className="px-4 py-3 sm:px-6 md:px-8 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:border-emerald-800/60 dark:bg-[#1B2433]">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 w-full">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
                Filter:
              </span>
              {/* UNIT FILTER */}
              {isStaff && optionsQuery.data?.units?.length > 0 && (
                <div className="w-full sm:w-auto min-w-[160px]">
                  <label className="sr-only">Unit pendidikan</label>
                  <HeroUiFilterSelect
                    value={unitId}
                    onChange={(val) => setUnitId(val)}
                    options={unitOptions}
                    placeholder="Semua Unit"
                    icon={Building2}
                    ariaLabel="Unit pendidikan"
                    popoverWidth="min-w-[200px]"
                  />
                </div>
              )}

              {/* INPUT PENCARIAN NAMA SANTRI / NIS */}
              {isStaff && (
                <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[160px]">
                  <label htmlFor="portal-search" className="sr-only">Cari santri</label>
                  <div className="relative flex items-center">
                    <div className="pointer-events-none absolute left-3.5 flex items-center text-slate-400 dark:text-slate-500">
                      <Search className="size-4" />
                    </div>
                    <input
                      id="portal-search"
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Cari Nama Santri / NIS..."
                      className="w-full h-9 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-800/60 dark:border-emerald-700/80 bg-white dark:bg-slate-800 pl-10 pr-4 text-xs font-semibold text-slate-800 placeholder:text-slate-400/80 transition-all duration-200 hover:border-emerald-300 dark:hover:border-emerald-700/80 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:text-slate-100 dark:hover:border-emerald-600/80"
                    />
                  </div>
                </div>
              )}

              {/* SANTRI SELECT DROPDOWN */}
              <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[220px]">
                <label className="sr-only">Pilih santri</label>
                <HeroUiFilterSelect
                  value={studentId}
                  onChange={(val) => setStudentId(val)}
                  options={santriOptions}
                  placeholder={
                    !santriOptions.length
                      ? (children.isLoading || (isStaff && staffMonitoringQuery.isLoading))
                        ? 'Memuat data santri...'
                        : '-- Tidak Ada Data Santri --'
                      : '-- Pilih Santri --'
                  }
                  icon={UserRound}
                  ariaLabel="Pilih santri"
                  popoverWidth="min-w-[280px] sm:w-96"
                  searchable
                  disabled={(children.isLoading && !santriOptions.length) || !santriOptions.length}
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => changeDay(-1)}
                  aria-label="Hari sebelumnya"
                  className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all duration-150 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="size-5 shrink-0" />
                </button>
                <label htmlFor="portal-date" className="sr-only">Tanggal</label>
                <DatePicker
                  id="portal-date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-40"
                  inputClassName="py-2 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => changeDay(1)}
                  aria-label="Hari berikutnya"
                  className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all duration-150 active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="size-5 shrink-0" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDate(today())
                  setUnitId('')
                  setClassId('')
                  setSearch('')
                }}
                className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border-2 border-emerald-300 bg-emerald-100/90 hover:bg-emerald-200 px-3.5 text-xs font-extrabold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 transition-all cursor-pointer"
              >
                <RotateCcw className="size-3.5" /> Atur Ulang
              </button>
            </div>
          </motion.div>
        </section>

        {/* CARD TABEL MONITORING ORANG TUA (KHUSUS STAFF / SEKOLAH) */}
        {isStaff && (
          <section className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-sm dark:bg-[#1B2433]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3.5 sm:px-6 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-emerald-200/80 dark:border-emerald-800/60">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shrink-0">
                  <Users className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                      Daftar Status Pengisian &amp; Persetujuan Orang Tua
                    </h2>
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {filteredStaffRows.length} Santri
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pantau santri unit Fullday &amp; Boarding yang sudah diisi serta disetujui/diparaf oleh orang tua.
                  </p>
                </div>
              </div>

              {/* Filter Program: Semua / Fullday / Boarding */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 self-start sm:self-auto">
                {[
                  { id: 'all', label: 'Semua Program' },
                  { id: 'fullday', label: 'Fullday' },
                  { id: 'boarding', label: 'Boarding' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setStaffProgramFilter(p.id); setStaffTablePage(1) }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${staffProgramFilter === p.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300'
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Segmented Status Tabs + Search + Per Halaman */}
            <div className="px-4 py-3 sm:px-6 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'Semua', count: staffMonitoringRows.length },
                  { id: 'signed', label: 'Disetujui / Diparaf Ortu', count: staffMonitoringRows.filter((r) => r.isSigned).length },
                  { id: 'filled', label: 'Sudah Diisi (Belum Paraf)', count: staffMonitoringRows.filter((r) => r.progress > 0 && !r.isSigned).length },
                  { id: 'empty', label: 'Belum Diisi', count: staffMonitoringRows.filter((r) => r.progress === 0).length },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { setStaffTableTab(t.id); setStaffTablePage(1) }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${staffTableTab === t.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300'
                      }`}
                  >
                    <span>{t.label}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${staffTableTab === t.id ? 'bg-white text-emerald-800' : 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200'
                      }`}>
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="size-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setStaffTablePage(1) }}
                    placeholder="Cari santri, NIS, kelas, atau unit..."
                    className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                <HeroUiFilterSelect
                  value={String(staffPageSize)}
                  onChange={(val) => { setStaffPageSize(Number(val)); setStaffTablePage(1) }}
                  options={[
                    { value: '10', label: '10 per hal' },
                    { value: '20', label: '20 per hal' },
                    { value: '50', label: '50 per hal' },
                    { value: '100', label: '100 per hal' },
                  ]}
                  placeholder="15 per hal"
                  size="lg"
                  popoverWidth="min-w-[140px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStaffTableTab('all')
                    setStaffProgramFilter('all')
                    setStaffSortKey('name')
                    setStaffSortDir('asc')
                    setStaffTablePage(1)
                  }}
                  className="h-10 rounded-xl border-2 border-emerald-300 bg-emerald-100/90 hover:bg-emerald-200 px-3.5 text-xs font-extrabold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 transition-all cursor-pointer"
                >
                  Atur Ulang
                </button>
              </div>
            </div>

            <TableRoot fullBleed={true} className="text-xs">
              <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
                <TableRow className="bg-transparent hover:bg-transparent">
                  <TableHead onClick={() => handleStaffSort('name')} className="px-4 py-3 font-black text-xs uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:bg-emerald-200/40 transition-colors">
                    <span className="inline-flex items-center">Santri &amp; NIS {renderStaffSortIcon('name')}</span>
                  </TableHead>
                  <TableHead onClick={() => handleStaffSort('class_name')} className="px-4 py-3 font-black text-xs uppercase tracking-wider whitespace-nowrap cursor-pointer select-none hover:bg-emerald-200/40 transition-colors">
                    <span className="inline-flex items-center">Kelas &amp; Unit {renderStaffSortIcon('class_name')}</span>
                  </TableHead>
                  <TableHead onClick={() => handleStaffSort('program')} className="px-4 py-3 font-black text-xs uppercase tracking-wider text-center whitespace-nowrap cursor-pointer select-none hover:bg-emerald-200/40 transition-colors">
                    <span className="inline-flex items-center justify-center">Program {renderStaffSortIcon('program')}</span>
                  </TableHead>
                  <TableHead onClick={() => handleStaffSort('progress')} className="px-4 py-3 font-black text-xs uppercase tracking-wider text-center whitespace-nowrap cursor-pointer select-none hover:bg-emerald-200/40 transition-colors">
                    <span className="inline-flex items-center justify-center">Capaian {renderStaffSortIcon('progress')}</span>
                  </TableHead>
                  <TableHead onClick={() => handleStaffSort('status')} className="px-4 py-3 font-black text-xs uppercase tracking-wider text-center whitespace-nowrap cursor-pointer select-none hover:bg-emerald-200/40 transition-colors">
                    <span className="inline-flex items-center justify-center">Status Orang Tua {renderStaffSortIcon('status')}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                {staffMonitoringQuery.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-6 text-center text-slate-500">Memuat daftar status santri...</TableCell>
                  </TableRow>
                ) : paginatedStaffRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-6 text-center text-slate-500 font-semibold">Belum ada data santri pada kategori ini.</TableCell>
                  </TableRow>
                ) : (
                  paginatedStaffRows.map((row) => (
                    <TableRow
                      key={row.id}
                      onClick={() => setStudentId(row.id)}
                      className={`cursor-pointer hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors ${String(studentId) === String(row.id) ? 'bg-emerald-50/70 dark:bg-emerald-950/40' : ''}`}
                    >
                      <TableCell className="px-4 py-3">
                        <div className="font-extrabold text-slate-900 dark:text-white">{row.name}</div>
                        <div className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300">NIS: {row.nis}</div>
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{row.class_name}</div>
                        <div className="text-[10px] text-slate-500">{row.unit_name}</div>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${row.program === 'boarding'
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                          : 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
                          }`}>
                          {row.program === 'boarding' ? 'Boarding' : 'Fullday'}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-center font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {row.progress}%
                      </TableCell>
                      <TableCell className="px-4 py-3 text-center">
                        {row.isSigned ? (
                          <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                            Disetujui Ortu
                          </span>
                        ) : row.progress > 0 || row.todayStatus === 'draft' ? (
                          <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                            Sudah Diisi · Menunggu Paraf
                          </span>
                        ) : (
                          <span className="inline-flex whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">
                            Belum Diisi
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </TableRoot>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 sm:px-6 border-t border-emerald-200/80 dark:border-emerald-800/60">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Menampilkan {paginatedStaffRows.length === 0 ? 0 : (staffSafePage - 1) * staffPageSize + 1}–{Math.min((staffSafePage - 1) * staffPageSize + paginatedStaffRows.length, staffTotalRows)} dari {staffTotalRows} santri ({staffPageSize}/halaman)
              </span>
              {staffTotalPages > 1 && (
                <AppPagination
          currentPage={staffSafePage}
          totalItems={filteredStaffRows.length}
          itemsPerPage={staffPageSize}
          onPageChange={(p) => setStaffTablePage(p)}
          onItemsPerPageChange={(val) => { setStaffPageSize(val === 'all' ? 99999 : Number(val) || 10); setStaffTablePage(1) }}
        />
              )}
            </div>
          </section>
        )}

        {/* LOADING & ERROR STATES (§U.1) */}
        {(overview.isLoading || children.isLoading) && <AppSkeleton variant="card" className="h-40" />}
        {overview.isError && <AppErrorState title="Data mutabaah gagal dimuat" description="Silakan periksa koneksi dan coba kembali." onRetry={() => overview.refetch()} compact />}

        {/* CONTENT WITH STAGGERED ITEM VARIANTS */}
        {!overview.isLoading && data && (
          <motion.div variants={containerVariants} className="space-y-5">
            {/* STUDENT SUMMARY HEADER CARD */}
            <motion.div variants={itemVariants}>
              <StudentSummary data={data} />
            </motion.div>

            {/* REKAP MINGGUAN & BULANAN GRID */}
            <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              <ProgressCard title="Rekap Mingguan" data={data.weekly} />
              <ProgressCard title="Rekap Bulanan" data={data.monthly} />
            </motion.div>

            {/* AGENDA HARI INI */}
            {data.today ? (
              <>
                <motion.div variants={itemVariants} className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 sm:p-6 shadow-sm dark:bg-[#1B2433]">
                  <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shadow-xs">
                        <BookHeart className="size-5" />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Agenda Mutabaah Hari Ini</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(`${data.date}T12:00:00`).toLocaleDateString('id-ID', { dateStyle: 'full' })}
                        </p>
                      </div>
                    </div>
                    <ProgressRing value={Number(data.today.score || 0)} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.today.details.map((item) => {
                      const meta = statusMeta[item.status_value] || statusMeta.na
                      const StatusIcon = meta.icon
                      return (
                        <motion.div
                          key={item.id}
                          whileHover={{ y: -2, scale: 1.02 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                          className="flex items-start gap-3 p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/70 hover:border-emerald-300 dark:hover:border-emerald-700/80 dark:border-emerald-800/60 dark:bg-slate-900/40"
                        >
                          <div className={`p-2 rounded-xl shrink-0 ${meta.bg} ${meta.text}`}>
                            <StatusIcon className="size-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">{item.category}</span>
                            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 ">{item.name}</h4>
                            {item.numeric_value !== null && item.numeric_value !== undefined && item.numeric_value !== '' && (
                              <p className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                                Capaian: {item.numeric_value} {item.input_type === 'duration' ? 'menit' : item.input_type === 'pages' ? 'halaman' : item.input_type === 'verses' ? 'ayat' : ''}
                              </p>
                            )}
                            {item.text_value && (
                              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5 line-clamp-2">
                                {item.text_value}
                              </p>
                            )}
                            {item.notes && <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{item.notes}</p>}
                          </div>
                          <span className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${meta.bg} ${meta.text}`}>
                            {item.input_type === 'yes_no'
                              ? (item.status_value === 'good' ? 'Ya' : item.status_value === 'not_done' ? 'Tidak' : meta.label)
                              : item.input_type === 'checklist'
                                ? (item.status_value === 'good' ? 'Selesai' : item.status_value === 'not_done' ? 'Belum' : meta.label)
                                : meta.label}
                          </span>
                        </motion.div>
                      )
                    })}
                  </div>
                </motion.div>

                {/* GRID 2 KOLOM: CATATAN MUSYRIF & PARAF ORANG TUA */}
                <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                  {/* CATATAN MUSYRIF / SUPERVISI */}
                  <div className="rounded-[22px] border-2 border-amber-300/80 dark:border-amber-800/60 bg-amber-50/50 p-5 dark:bg-amber-950/20 flex items-start justify-between gap-3 h-full">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-amber-100 border-2 border-amber-300 dark:border-amber-800 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 shadow-xs shrink-0">
                        <MessageSquareText className="size-5" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">Catatan Pembimbing / Musyrif / Kepala Sekolah</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {data.today.notes || 'Belum ada catatan pembimbing untuk hari ini.'}
                        </p>
                      </div>
                    </div>
                    {isStaff && (
                      <button
                        type="button"
                        onClick={() => setNoteOpen(true)}
                        title="Edit Catatan"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition-all active:scale-95 cursor-pointer border-2 border-amber-500"
                      >
                        <Edit3 className="size-4" />
                      </button>
                    )}
                  </div>

                  {/* PARAF ORANG TUA (STATUS & CONFIRMATION) */}
                  <div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/60 p-5 dark:bg-emerald-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 h-full">
                    <div className="flex items-center gap-3">
                      <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300 shrink-0">
                        <Signature className="size-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">Paraf Persetujuan Orang Tua</h4>
                        <p className="text-xs text-emerald-700 dark:text-emerald-300/80 mt-0.5">
                          {data.today.signature
                            ? `Diparaf pada ${new Date(data.today.signature.signed_at).toLocaleString('id-ID')} · Status: ${data.today.signature.signature_status}`
                            : 'Menunggu konfirmasi dan paraf dari Orang Tua'}
                        </p>
                        {data.today.signature?.comment && (
                          <p className="text-xs text-emerald-800 dark:text-emerald-200 font-medium italic mt-1">
                            Pesan Ortu: "{data.today.signature.comment}"
                          </p>
                        )}
                      </div>
                    </div>

                    {mode === 'parent' && !isStaff ? (
                      <MasterActionButton variant="primary" icon={Signature} onClick={() => setSignatureOpen(true)}>
                        {data.today.signature ? 'Perbarui Paraf' : 'Beri Paraf Persetujuan'}
                      </MasterActionButton>
                    ) : (
                      <span className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold border shrink-0 ${data.today.signature
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700'
                        : 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                        }`}>
                        {data.today.signature ? 'Sudah Diparaf Ortu' : 'Menunggu Paraf Ortu'}
                      </span>
                    )}
                  </div>
                </motion.div>
              </>
            ) : (
              <AppEmptyState
                title="Belum ada hasil hari ini"
                description="Hasil mutabaah akan tampil setelah pembimbing/musyrif mencatat amalan santri."
              />
            )}

            {/* RIWAYAT HARIAN TIMELINE */}
            <motion.div variants={itemVariants}>
              <HistoryTimeline rows={history.data?.rows?.data || []} />
            </motion.div>
          </motion.div>
        )}

        {/* MODAL PRATINJAU LAPORAN PEKANAN RESMI */}
        <AppModal
          isOpen={weeklyReportModalOpen}
          onClose={() => setWeeklyReportModalOpen(false)}
          icon={FileText}
          title="Laporan Perkembangan Pekanan"
          badge={weeklyReportQuery.data?.period_text || 'Format Resmi Pekanan'}
          description={weeklyReportQuery.data?.student?.name ? `${weeklyReportQuery.data.student.name} (${weeklyReportQuery.data.student.nis || '-'}) • ${weeklyReportQuery.data.class_name || '-'}` : 'Pratinjau data pekanan santri dari database'}
          maxWidth="max-w-4xl"
          zIndex={70}
          bodyClassName="space-y-4 text-xs"
          footer={
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Sumber: Database Mutaba&apos;ah &amp; Presensi Sekolah
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeeklyReportModalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 h-9.5 px-4 text-xs font-black border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Tutup
                </button>
                {mode === 'parent' && !isStaff && weeklyReportQuery.data?.latest_signable_header_id && !weeklyReportQuery.data?.latest_signable_header_signed && (
                  <button
                    type="button"
                    disabled={sign.isPending}
                    onClick={() => {
                      sign.mutate(
                        {
                          id: weeklyReportQuery.data.latest_signable_header_id,
                          payload: { signature_status: 'approved', comment: 'Disetujui melalui pratinjau laporan' },
                        },
                        { onSuccess: () => weeklyReportQuery.refetch() }
                      )
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white h-9.5 px-4 text-xs font-black border-2 border-amber-500 shadow-xs cursor-pointer"
                  >
                    <Signature className="size-3.5" />
                    <span>{sign.isPending ? 'Menyimpan...' : 'Beri Paraf Ortu'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const apiBase = resolveApiBaseUrl()
                    window.open(`${apiBase}/parent/mutabaah/${studentId}/weekly-pdf?range=${reportRange}&date=${date}&date_from=${reportDateFrom}&date_to=${reportDateTo}&scope=all`, '_blank')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9.5 px-5 text-xs font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  <span>Cetak PDF Resmi</span>
                </button>
              </div>
            </div>
          }
        >
          <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { key: 'pekanan', label: 'Pekanan (Maks 7 Hari)' },
                { key: 'bulanan', label: 'Bulanan (Maks 30 Hari)' },
                { key: 'semester', label: 'Semester (6 Bulan)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setReportRange(opt.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${reportRange === opt.key
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-emerald-200 hover:bg-emerald-100/60 dark:bg-slate-800 dark:text-slate-200 dark:border-emerald-800'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <IconInput
                type="date"
                value={reportDateFrom}
                onChange={(e) => {
                  const nextFrom = e.target.value
                  setReportDateFrom(nextFrom)
                  if (nextFrom && reportDateTo) {
                    const maxDays = reportRange === 'pekanan' ? 6 : reportRange === 'bulanan' ? 29 : 182
                    const f = new Date(`${nextFrom}T12:00:00`)
                    const t = new Date(`${reportDateTo}T12:00:00`)
                    if (t < f || (t - f) / 86400000 > maxDays) {
                      const capped = new Date(f)
                      capped.setDate(capped.getDate() + maxDays)
                      setReportDateTo(capped.toLocaleDateString('en-CA'))
                    }
                  }
                }}
                className="h-9 rounded-xl border-2 border-[#b6f6d9] bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
              />
              <span className="text-xs font-bold text-slate-500">s.d.</span>
              <IconInput
                type="date"
                min={reportDateFrom || undefined}
                max={(() => {
                  if (!reportDateFrom) return undefined
                  const f = new Date(`${reportDateFrom}T12:00:00`)
                  const maxDays = reportRange === 'pekanan' ? 6 : reportRange === 'bulanan' ? 29 : 182
                  f.setDate(f.getDate() + maxDays)
                  return f.toLocaleDateString('en-CA')
                })()}
                value={reportDateTo}
                onChange={(e) => {
                  const nextTo = e.target.value
                  if (reportDateFrom && nextTo) {
                    const maxDays = reportRange === 'pekanan' ? 6 : reportRange === 'bulanan' ? 29 : 182
                    const f = new Date(`${reportDateFrom}T12:00:00`)
                    const t = new Date(`${nextTo}T12:00:00`)
                    if (t < f) {
                      setReportDateTo(reportDateFrom)
                      return
                    }
                    if ((t - f) / 86400000 > maxDays) {
                      const capped = new Date(f)
                      capped.setDate(capped.getDate() + maxDays)
                      setReportDateTo(capped.toLocaleDateString('en-CA'))
                      return
                    }
                  }
                  setReportDateTo(nextTo)
                }}
                className="h-9 rounded-xl border-2 border-[#b6f6d9] bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
          {weeklyReportQuery.isLoading ? (
            <AppSkeleton variant="card" className="h-48" />
          ) : weeklyReportQuery.data ? (
            <div className="space-y-4">
              {/* Kop Lembaga */}
              <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 text-center">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
                  {weeklyReportQuery.data.foundation_name}
                </p>
                <h4 className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {weeklyReportQuery.data.unit_name}
                </h4>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  Periode: {weeklyReportQuery.data.period_text} • Skor Pekanan: {Math.round(Number(weeklyReportQuery.data.summary?.score ?? 0))}% ({weeklyReportQuery.data.summary?.filled_days ?? 0}/{weeklyReportQuery.data.summary?.total_days ?? 7} hari)
                </p>
              </div>

              {/* 1. Kedisiplinan & Kehadiran Pagi */}
              <div>
                <h5 className="text-xs font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-2">
                  1. Kedisiplinan &amp; Kehadiran Pagi
                </h5>
                <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-black">
                      <tr>
                        <th className="p-2 border-b border-emerald-200">Hari, Tanggal</th>
                        <th className="p-2 border-b border-emerald-200 text-center">Status Kehadiran</th>
                        <th className="p-2 border-b border-emerald-200 text-center">Waktu / Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/40">
                      {(weeklyReportQuery.data.weekly_attendance || []).map((att, idx) => (
                        <tr key={idx} className="bg-white dark:bg-slate-900">
                          <td className="p-2 font-bold text-slate-800 dark:text-slate-200">{att.day_date}</td>
                          <td className="p-2 text-center font-extrabold text-emerald-700 dark:text-emerald-300">{att.status_label}</td>
                          <td className="p-2 text-center text-slate-500">{att.time || att.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {weeklyReportQuery.data.discipline_summary && Number(weeklyReportQuery.data.discipline_summary.total ?? 0) > 0 && (
                  <div className="mt-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 text-xs">
                    <div className="font-extrabold text-slate-800 dark:text-slate-100 mb-1">
                      Catatan Kedisiplinan ({weeklyReportQuery.data.discipline_summary.positive_count ?? 0} Baik · {weeklyReportQuery.data.discipline_summary.violation_count ?? 0} Pembinaan)
                    </div>
                    <ul className="space-y-1">
                      {(weeklyReportQuery.data.discipline_summary.items || []).slice(0, 5).map((dItem, dIdx) => (
                        <li key={dIdx} className={dItem.type === 'baik' ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                          • [{dItem.date}] {dItem.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* 2. Rekap Shalat & Rincian Mutaba'ah */}
              <div>
                <h5 className="text-xs font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-2">
                  2. Rekap Shalat &amp; Rincian Butir Mutaba&apos;ah
                </h5>
                <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 mb-3 shadow-md shadow-emerald-500/10">
                  <table className="w-full text-center border-collapse text-xs">
                    <thead className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-black">
                      <tr>
                        <th className="p-2 border-b border-emerald-200 text-left">Hari</th>
                        <th className="p-2 border-b border-emerald-200">Subuh</th>
                        <th className="p-2 border-b border-emerald-200">Zuhur</th>
                        <th className="p-2 border-b border-emerald-200">Ashar</th>
                        <th className="p-2 border-b border-emerald-200">Maghrib</th>
                        <th className="p-2 border-b border-emerald-200">Isya</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/40">
                      {(weeklyReportQuery.data.weekly_worship || []).map((w, idx) => (
                        <tr key={idx} className="bg-white dark:bg-slate-900">
                          <td className="p-2 text-left font-bold text-slate-800 dark:text-slate-200">{w.day_name} ({w.date_short})</td>
                          <td className="p-2">{w.subuh_label}</td>
                          <td className="p-2">{w.zuhur_label}</td>
                          <td className="p-2">{w.ashar_label}</td>
                          <td className="p-2">{w.maghrib_label}</td>
                          <td className="p-2">{w.isya_label}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {Array.isArray(weeklyReportQuery.data.item_breakdown) && weeklyReportQuery.data.item_breakdown.length > 0 && (
                  <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-black">
                        <tr>
                          <th className="p-2 border-b border-emerald-200 w-10 text-center">No</th>
                          <th className="p-2 border-b border-emerald-200">Rincian Agenda</th>
                          <th className="p-2 border-b border-emerald-200 text-center">Capaian Pekanan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/40">
                        {weeklyReportQuery.data.item_breakdown.map((it, idx) => (
                          <tr key={it.agenda_item_id || idx} className="bg-white dark:bg-slate-900">
                            <td className="p-2 text-center font-bold text-slate-500">{idx + 1}</td>
                            <td className="p-2 font-semibold text-slate-800 dark:text-slate-200">{it.name}</td>
                            <td className="p-2 text-center font-extrabold text-emerald-700 dark:text-emerald-300">
                              {it.total_filled > 0 ? `${it.good_count}/${it.target_days ?? it.total_filled} (${it.percentage}%)` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* 3. Kehadiran Mata Pelajaran */}
              <div>
                <h5 className="text-xs font-black text-indigo-800 dark:text-indigo-300 uppercase tracking-wider mb-2">
                  3. Rekapitulasi Kehadiran Mata Pelajaran
                </h5>
                <div className="overflow-x-auto rounded-[22px] border-2 border-indigo-200 dark:border-indigo-800/80 shadow-md shadow-indigo-500/10">
                  <table className="w-full text-center border-collapse text-xs">
                    <thead className="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 font-black">
                      <tr>
                        <th className="p-2 border-b border-indigo-200 text-left">Mata Pelajaran</th>
                        <th className="p-2 border-b border-indigo-200">Hadir</th>
                        <th className="p-2 border-b border-indigo-200">Izin/Sakit</th>
                        <th className="p-2 border-b border-indigo-200">Alpa</th>
                        <th className="p-2 border-b border-indigo-200">Persentase</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-indigo-100 dark:divide-indigo-900/40">
                      {!Array.isArray(weeklyReportQuery.data.subject_attendance) || weeklyReportQuery.data.subject_attendance.length === 0 ? (
                        <tr className="bg-white dark:bg-slate-900">
                          <td colSpan={5} className="p-3 text-slate-500">Belum ada catatan presensi mata pelajaran pada periode ini.</td>
                        </tr>
                      ) : (
                        weeklyReportQuery.data.subject_attendance.map((sa, sIdx) => (
                          <tr key={sIdx} className="bg-white dark:bg-slate-900">
                            <td className="p-2 text-left font-bold text-slate-800 dark:text-slate-200">{sa.subject_name}</td>
                            <td className="p-2 font-bold text-emerald-700 dark:text-emerald-300">{(sa.hadir || 0) + (sa.terlambat || 0)}</td>
                            <td className="p-2 text-amber-600">{(sa.izin || 0) + (sa.sakit || 0)}</td>
                            <td className="p-2 text-rose-600">{sa.alpa || 0}</td>
                            <td className="p-2 font-extrabold text-indigo-700 dark:text-indigo-300">{sa.percentage ?? 0}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </AppModal>

        {/* MODAL PARAF ORANG TUA (WITH ANIMATE PRESENCE SPRING POPUP) */}
        <AnimatePresence>
          {signatureOpen && data?.today && (
            <SignatureSheet
              close={() => setSignatureOpen(false)}
              submit={(payload) => sign.mutate({ id: data.today.id, payload })}
              saving={sign.isPending}
            />
          )}
        </AnimatePresence>

        {/* MODAL CATATAN PEMBIMBING (WITH ANIMATE PRESENCE SPRING POPUP) */}
        <AnimatePresence>
          {noteOpen && data?.today && (
            <NoteSheet
              close={() => setNoteOpen(false)}
              initialNote={data.today.notes || ''}
              submit={(notes) => updateNote.mutate({ notes })}
              saving={updateNote.isPending}
            />
          )}
        </AnimatePresence>

        {/* MODAL CETAK DATA (§Q — prop onPrint/onDownload, bukan onPrintClean) */}
        {printModalOpen && (
          <PrintOptionModal
            isOpen={printModalOpen}
            onClose={() => setPrintModalOpen(false)}
            onPrint={() => handlePrint('clean')}
            onDownload={() => handlePrint('pdf')}
            title="Laporan Mutaba'ah Santri"
            subtitle={`Tanggal: ${new Date(`${date}T12:00:00`).toLocaleDateString('id-ID', { dateStyle: 'full' })}`}
          />
        )}
      </motion.div>
    </PageContainer>
  )
}

function StudentSummary({ data }) {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 shadow-sm dark:bg-[#1B2433] flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3.5">
        {data.student.photo ? (
          <img src={data.student.photo} alt={data.student.name} className="h-9 w-12 rounded-xl object-cover border border-emerald-200/80 dark:border-emerald-800/60" />
        ) : (
          <div className="grid h-9 w-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700 font-bold text-sm dark:bg-emerald-950 dark:text-emerald-300">
            {data.student.name?.slice(0, 2)?.toUpperCase() || <UserRound className="size-6" />}
          </div>
        )}
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Profil Santri</span>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{data.student.name}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            NIS: {data.student.nis} · Kelas: {data.student.class_name || '-'} · Unit: {data.student.unit || '-'}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        <ProgressRing value={Number(data.today?.score || 0)} />
      </div>
    </motion.div>
  )
}

function ProgressCard({ title, data }) {
  const formatShortDate = (iso) => {
    if (!iso) return ''
    const d = new Date(`${iso}T12:00:00`)
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
  }
  const periodLabel = data?.from && data?.until ? `${formatShortDate(data.from)} – ${formatShortDate(data.until)}` : null
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-5 shadow-xs dark:border-emerald-800/60 dark:bg-[#1B2433]"
    >
      <div className="flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-800/60 pb-3 dark:border-emerald-800/60 mb-3">
        <div>
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</h4>
          {periodLabel && <p className="text-[11px] font-medium text-slate-400 mt-0.5">{periodLabel}</p>}
        </div>
        <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{data.score}%</span>
      </div>
      <p className="text-xs text-slate-400 mb-3">
        {data.total_days ? `${data.days} dari ${data.total_days} hari tercatat dalam periode` : `${data.days} hari tercatat dalam periode`}
      </p>
      <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
        <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <span>Baik</span>
          <p className="text-xs font-black mt-0.5">{data.good}</p>
        </div>
        <div className="rounded-xl bg-amber-50 p-2 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <span>Kurang</span>
          <p className="text-xs font-black mt-0.5">{data.less}</p>
        </div>
        <div className="rounded-xl bg-rose-50 p-2 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
          <span>Belum</span>
          <p className="text-xs font-black mt-0.5">{data.not_done}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
          <span>N/A</span>
          <p className="text-xs font-black mt-0.5">{data.na}</p>
        </div>
      </div>
    </motion.div>
  )
}

function ProgressRing({ value }) {
  const rounded = Math.round(value)
  return (
    <div className="flex flex-col items-center justify-center rounded-xl bg-emerald-50 px-3.5 py-2 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60">
      <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">{rounded}%</span>
      <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">Skor Total</span>
    </div>
  )
}

function HistoryTimeline({ rows }) {
  return (
    <div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 shadow-sm dark:bg-[#1B2433]">
      <div className="flex items-center gap-2.5 border-b border-emerald-200/80 dark:border-emerald-800/60 pb-3 mb-4">
        <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shadow-sm shrink-0">
          <History className="size-4" />
        </div>
        <h3 className="text-sm font-black text-slate-900 dark:text-white">Riwayat Mutabaah Harian</h3>
      </div>
      <div className="space-y-2.5">
        {rows.map((row) => (
          <motion.div
            key={row.id}
            whileHover={{ x: 3 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="flex items-center justify-between p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/70 hover:border-emerald-300 dark:hover:border-emerald-700/80 dark:border-emerald-800/60 dark:bg-slate-900/40 text-xs"
          >
            <div className="flex items-center gap-3">
              <span className={`size-2.5 rounded-full ${(row.signed_at || row.parent_signed || row.signature_status === 'approved') ? 'bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-950' : 'bg-slate-300 dark:bg-slate-600'}`} />
              <div>
                <b className="block font-bold text-slate-800 dark:text-slate-200">
                  {new Date(row.activity_date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
                </b>
                <p className="text-[10px] text-slate-400">
                  Baik {row.good_count} · Kurang {row.less_count} · Belum {row.not_done_count} · N/A {row.na_count}
                </p>
                {row.supervisor_notes && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 italic">"{row.supervisor_notes}"</p>
                )}
              </div>
            </div>
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">{row.score || 0}%</span>
          </motion.div>
        ))}
        {!rows.length && <AppEmptyState title="Belum ada riwayat" description="Belum ada riwayat mutabaah yang difinalisasi." />}
      </div>
    </div>
  )
}

function SignatureSheet({ close, submit, saving }) {
  const [status, setStatus] = useState('approved')
  const [comment, setComment] = useState('')

  return (
    <AppModal
      isOpen={true}
      onClose={() => { if (!saving) close() }}
      disableBackdropClose={saving}
      hideCloseButton={saving}
      badge="Konfirmasi Orang Tua"
      title="Paraf Mutaba’ah Yaumiyyah"
      icon={Signature}
      maxWidth="max-w-md"
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="mutabaah-signature-form"
            disabled={saving}
            className="inline-flex h-9.5 items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Signature className="size-3.5" strokeWidth={2.2} />
            )}
            <span>{saving ? 'Menyimpan...' : 'Konfirmasi Paraf'}</span>
          </button>
        </div>
      }
    >
      <form id="mutabaah-signature-form" onSubmit={(e) => { e.preventDefault(); submit({ signature_status: status, comment: comment || null, device_info: { platform: navigator.platform, app: 'Dareliman Edu Web' } }) }} className="space-y-4">
        <div className="space-y-2">
          <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${status === 'approved' ? 'border-[#059669] bg-emerald-50/50 dark:bg-emerald-950/30' : 'border-emerald-200/80 dark:border-emerald-700/80'}`}>
            <input type="radio" value="approved" checked={status === 'approved'} onChange={(e) => setStatus(e.target.value)} className="mt-0.5 text-emerald-600 focus:ring-emerald-500" />
            <div>
              <b className="block text-xs text-slate-900 dark:text-white">Setujui & Beri Paraf</b>
              <small className="text-[10px] text-slate-400">Saya telah memeriksa hasil mutabaah harian anak.</small>
            </div>
          </label>

          <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${status === 'clarification_requested' ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-amber-50/50 dark:bg-amber-950/30' : 'border-emerald-200/80 dark:border-emerald-700/80'}`}>
            <input type="radio" value="clarification_requested" checked={status === 'clarification_requested'} onChange={(e) => setStatus(e.target.value)} className="mt-0.5 text-amber-600 focus:ring-amber-500" />
            <div>
              <b className="block text-xs text-slate-900 dark:text-white">Minta Klarifikasi</b>
              <small className="text-[10px] text-slate-400">Memerlukan penjelaskan lebih lanjut dari pembimbing.</small>
            </div>
          </label>

          <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${status === 'unable_to_verify' ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-rose-50/50 dark:bg-rose-950/30' : 'border-emerald-200/80 dark:border-emerald-700/80'}`}>
            <input type="radio" value="unable_to_verify" checked={status === 'unable_to_verify'} onChange={(e) => setStatus(e.target.value)} className="mt-0.5 text-rose-600 focus:ring-rose-500" />
            <div>
              <b className="block text-xs text-slate-900 dark:text-white">Tidak Dapat Memverifikasi</b>
              <small className="text-[10px] text-slate-400">Data belum dapat saya pastikan kebenarannya.</small>
            </div>
          </label>
        </div>

        <div>
          <label htmlFor="paraf-note" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">Catatan Tambahan (Opsional)</label>
          <div className="relative">
            <div className="pointer-events-none absolute left-3.5 top-3 flex items-center text-slate-400 dark:text-slate-500">
              <MessageSquareText className="size-4" />
            </div>
            <textarea
              id="paraf-note"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Tuliskan pesan untuk pembimbing..."
              className="w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400/80 transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
            />
          </div>
        </div>
      </form>
    </AppModal>
  )
}

function NoteSheet({ close, initialNote, submit, saving }) {
  const [note, setNote] = useState(initialNote)

  return (
    <AppModal
      isOpen={true}
      onClose={() => { if (!saving) close() }}
      disableBackdropClose={saving}
      hideCloseButton={saving}
      badge="Supervisi Sekolah"
      title="Edit Catatan Pembimbing / Musyrif"
      icon={MessageSquareText}
      maxWidth="max-w-md"
      footer={
        <div className="flex w-full items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form="mutabaah-note-form"
            disabled={saving}
            className="inline-flex h-9.5 items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <CheckCircle2 className="size-3.5" strokeWidth={2.2} />
            )}
            <span>{saving ? 'Menyimpan...' : 'Simpan Catatan'}</span>
          </button>
        </div>
      }
    >
      <form id="mutabaah-note-form" onSubmit={(e) => { e.preventDefault(); submit(note) }} className="space-y-4">
        <div>
          <label htmlFor="note-text" className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">Pesan / Evaluasi Musyrif untuk Santri & Orang Tua</label>
          <div className="relative">
            <div className="pointer-events-none absolute left-3.5 top-3 flex items-center text-slate-400 dark:text-slate-500">
              <MessageSquareText className="size-4" />
            </div>
            <textarea
              id="note-text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={4}
              placeholder="Tuliskan evaluasi amalan ibadah santri hari ini..."
              className="w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400/80 transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
            />
          </div>
        </div>
      </form>
    </AppModal>
  )
}

function showError(error) {
  Swal.fire({ icon: 'error', title: 'Tidak dapat menyimpan', text: error?.response?.data?.message || 'Terjadi kesalahan.', confirmButtonColor: '#059669' })
}
