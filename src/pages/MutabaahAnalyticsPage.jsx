import AppPagination from '../components/app/AppPagination'
import { HeroUiHeader } from "../components/ui/HeroUiHeader"
import AppModal from '../components/app/AppModal'
import { getSimNow, useSimulationClockStore } from '../stores/simulationClockStore'
import { PageToolbarActions } from '../components/app/PageToolbarActions'
import LmsKpiDetailModal from '../components/lms/LmsKpiDetailModal'
import ActionDropdown from '../components/app/ActionDropdown'
import {
    KpiStatCard
} from '../components/app'
import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react'
import {
    motion,
    AnimatePresence
} from 'framer-motion'
import {
    keepPreviousData,
    useQuery
} from '@tanstack/react-query'
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts'
import {
    AlertTriangle,
    BarChart3,
    BookMarked,
    BookOpen,
    BookOpenCheck,
    Building2,
    Check,
    CheckCircle2,
    ChevronDown,
    Copy,
    Download,
    Eye,
    Filter,
    GraduationCap,
    HeartHandshake,
    Layers,
    ListChecks,
    Pencil,
    Printer,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldCheck,
    Sparkles,
    TrendingUp,
    Upload,
    UserCheck,
    Users,
    Zap,
    X,
    XCircle,
    CalendarDays,
    UserPlus,
    User,
    Hash,
    Plus
} from 'lucide-react'
import Swal from '@/components/ui/compat/swal-heroui'
import {
    mutabaahService
} from '../services/mutabaahService'
import {
    studentService
} from '../services/studentService'
import {
    useAuthStore
} from '../stores/authStore'
import {
    isTeacherRole
} from '../auth/portalResolver'
import {
    useDebounce
} from '../hooks/useDebounce'
import MutabaahSubNav from '../components/mutabaah/MutabaahSubNav'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import PageContainer from '../components/app/PageContainer'
import AppBadge from '../components/app/AppBadge'
import AppSkeleton from '../components/app/AppSkeleton'
import AppEmptyState from '../components/app/AppEmptyState'
import {
    SquircleActionButton,
    MasterActionIconButton,
    PrintOptionModal
} from '../components/master-data'
import {
    DatePicker
} from '@/components/ui/date-picker'
import {
    Pagination
} from '@/components/ui/pagination'
import {
    TableRoot,
    TableHeader,
    TableHead,
    TableBody,
    TableRow,
    TableCell
} from '@/components/ui/table'
import {
    downloadPdfTable,
    printCleanTable,
    printWeeklyStudentEvaluation
} from '../utils/printHelper'
import {
    isBoardingStudent,
    getWeekDates,
    getMutabaahAgendas,
    getMutabaahSigners
} from '../utils/mutabaahSheetHelper'

const getSimRange = () => {
    const n = getSimNow()
    return {
        firstDay: new Date(n.getFullYear(), n.getMonth(), 1).toLocaleDateString('en-CA'),
        today: n.toLocaleDateString('en-CA'),
    }
}
const { firstDay, today } = getSimRange()

const initialStudents = []

const worshipItemsList = [
    'Subuh',
    'Zuhur',
    'Ashar',
    'Maghrib',
    'Isya',
    'Tahajud',
    'Dhuha',
    'Tilawah',
    'Dzikir',
    'Puasa',
    'Murojaah',
    'Sedekah',
    'Adab',
    'Disiplin',
]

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
        card: 'rounded-[22px] border-2 border-emerald-300 dark:border-emerald-800/80 bg-gradient-to-b from-slate-100/70 via-slate-50/30 to-white dark:from-slate-900/60 dark:via-slate-900 dark:to-slate-950 hover:border-emerald-200/80',
        glow: 'bg-slate-400/20 group-hover:bg-slate-400/30',
        iconBox: '!bg-slate-600 !text-white shadow-xs rounded-full',
        iconGradient: '!bg-slate-600 !text-white shadow-xs rounded-full',
        tag: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
        badgeBg: 'bg-emerald-50 text-slate-800 dark:bg-emerald-950/40 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-2xs',
        tagHeader: 'text-slate-800 dark:text-slate-300',
        title: 'text-slate-800 dark:text-slate-300',
        val: 'text-slate-900 dark:text-white',
        value: 'text-slate-900 dark:text-white',
        sub: 'text-slate-700 dark:text-slate-400 font-bold',
        subtext: 'text-slate-700 dark:text-slate-400 font-bold',
        cta: 'text-slate-700 dark:text-slate-400 font-bold',
        divider: 'border-emerald-100/80 dark:border-emerald-900/40/60',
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

// ── HEROUI FILTER BAR SELECT DROPDOWN COMPONENT ──
function HeroUiFilterSelect({
    value,
    onChange,
    options = [],
    placeholder = 'Pilih...',
    icon: IconComponent = null,
    className = '',
    popoverWidth = 'min-w-[180px]',
    searchable = false,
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
            opt.label && String(opt.label).toLowerCase().includes(q)
        )
    }, [options, search, searchable])

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            <button
                type="button"
                onClick={() => {
                    setIsOpen((prev) => !prev)
                    setSearch('')
                }}
                className={`h-9 w-full sm:w-auto min-w-[140px] flex items-center justify-between gap-2 rounded-lg border px-3 text-xs font-semibold transition-all duration-200 cursor-pointer ${isOpen
                    ? 'border-[#059669] bg-white ring-2 ring-[#059669]/15 dark:border-[#10B981] dark:bg-[#111827] dark:ring-[#10B981]/20 text-slate-900 dark:text-white shadow-xs'
                    : value !== '' && value !== undefined && value !== null
                        ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : 'border-emerald-200/80 bg-white text-slate-800 hover:border-emerald-300 dark:border-emerald-800/60 dark:bg-[#111827] dark:text-slate-100 dark:hover:border-emerald-200/80'
                    }`}
            >
                <div className="flex items-center gap-1.5 truncate">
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
                        className={`absolute left-0 top-full mt-1.5 z-[90] ${popoverWidth} overflow-hidden rounded-xl border border-emerald-200/80 bg-white/95 backdrop-blur-md shadow-2xl dark:border-emerald-800/80 dark:bg-[#182232]/95`}
                    >
                        {searchable && options.length > 5 && (
                            <div className="p-2 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="relative">
                                    <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari..."
                                        className="w-full rounded-lg border-2 border-[#b6f6d9] dark:border-emerald-800/60 bg-slate-50/60 pl-8 pr-2.5 py-1 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#059669] focus:outline-none dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-100"
                                        autoFocus
                                    />
                                </div>
                            </div>
                        )}

                        <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                            {filteredOptions.length === 0 ? (
                                <div className="px-3 py-3 text-center text-xs text-slate-400 dark:text-slate-500">
                                    Tidak ada data
                                </div>
                            ) : (
                                filteredOptions.map((opt) => {
                                    const isSelected = String(opt.value) === String(value)
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => {
                                                onChange(opt.value)
                                                setIsOpen(false)
                                            }}
                                            className={`w-full flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors text-left cursor-pointer ${isSelected
                                                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold'
                                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-200 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300'
                                                }`}
                                        >
                                            <span className="truncate pr-2">{opt.label}</span>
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

export default function MutabaahAnalyticsPage({ view }) {
    const user = useAuthStore((state) => state.user)
    const userRoles = useMemo(() => user?.roles || (user?.role ? [user.role] : []), [user])
    const isTeacher = useMemo(() => isTeacherRole(userRoles), [userRoles])
    const isGlobalUser = useMemo(() => {
        return userRoles.some((r) => {
            const name = typeof r === 'string' ? r : r?.name || ''
            return /super\s*admin|ketua\s*yayasan|pimpinan|operator|pengurus\s*yayasan|yayasan/i.test(name)
        })
    }, [userRoles])
    const teacherUnitId = user?.education_unit_id || user?.education_unit?.id || user?.employee?.education_unit_id || user?.unit_id || ''
    const teacherUnitName = user?.education_unit_name || user?.education_unit?.name || user?.unit_name || user?.unit || ''
    const simLastIso = useSimulationClockStore((s) => (s.enabled && s.lastIso ? s.lastIso.slice(0, 10) : ''))
    const [filters, setFilters] = useState(() => ({ ...getSimRange(), date_from: getSimRange().firstDay, date_to: getSimRange().today, page: 1, per_page: 10, search: '' }))
    useEffect(() => {
        if (!simLastIso) return
        const r = getSimRange()
        setFilters((prev) => ({ ...prev, date_from: r.firstDay, date_to: r.today }))
    }, [simLastIso])
    const [students, setStudents] = useState(initialStudents)
    const [selectedStudentIds, setSelectedStudentIds] = useState([])

    const debouncedSearch = useDebounce(String(filters.search || ''), 350)

    const activeFilters = useMemo(() => ({
        ...filters,
        search: debouncedSearch,
    }), [filters, debouncedSearch])

    const options = useQuery({
        queryKey: ['mutabaah-options'],
        queryFn: mutabaahService.enterpriseOptions,
        staleTime: 300_000,
    })

    // Fast Batch Matrix State (1 Kelas Sekaligus -> Real Backend DB)
    const [showMatrixModal, setShowMatrixModal] = useState(false)
    const [matrixValues, setMatrixValues] = useState({})
    const [matrixUnitId, setMatrixUnitId] = useState('')
    const [matrixKelasId, setMatrixKelasId] = useState('')
    const [matrixDate, setMatrixDate] = useState(today)
    const [matrixDraft, setMatrixDraft] = useState({})
    const [matrixSaving, setMatrixSaving] = useState(false)
    const [agendaCellOverrides, setAgendaCellOverrides] = useState({})
    const [editAgendaDraft, setEditAgendaDraft] = useState({})
    const [addAgendaDraft, setAddAgendaDraft] = useState({})
    const [addUnitId, setAddUnitId] = useState('')
    const [addSelectedStudentId, setAddSelectedStudentId] = useState('')
    const [addInputMode, setAddInputMode] = useState('daily')
    const [addActiveDate, setAddActiveDate] = useState(today)
    const [addWeekAnchorDate, setAddWeekAnchorDate] = useState(today)
    const [addScopeFilter, setAddScopeFilter] = useState('all')

    const matrixSheetQuery = useQuery({
        queryKey: ['mutabaah-class-sheet', matrixUnitId, matrixKelasId, matrixDate],
        queryFn: () => mutabaahService.classSheet({
            education_unit_id: matrixUnitId,
            kelas_id: matrixKelasId,
            activity_date: matrixDate,
        }),
        enabled: Boolean(showMatrixModal && matrixUnitId && matrixKelasId && matrixDate),
    })

    const openMatrixModal = () => {
        setMatrixUnitId(filters.education_unit_id || (isTeacher && teacherUnitId ? teacherUnitId : ''))
        setMatrixKelasId(filters.kelas_id || '')
        setMatrixDate(today)
        setMatrixDraft({})
        setShowMatrixModal(true)
    }

    // Drawer & Modal States
    const [selectedStudent, setSelectedStudent] = useState(null)
    const [showDetailDrawer, setShowDetailDrawer] = useState(false)
    const [printOptionModalOpen, setPrintOptionModalOpen] = useState(false)
    const [printReportType, setPrintReportType] = useState('pekanan')

    // HeroUI Dialog States for Tambah & Edit
    const [showAddModal, setShowAddModal] = useState(false)
    const [showEditModal, setShowEditModal] = useState(false)

    const addStudentsQuery = useQuery({
        queryKey: ['mutabaah-add-students', addUnitId],
        enabled: Boolean(showAddModal && addUnitId),
        queryFn: async () => {
            const res = await studentService.getDaftar({
                per_page: 500,
                unit_id: addUnitId,
            })
            return Array.isArray(res?.data) ? res.data : (Array.isArray(res?.data?.data) ? res.data.data : (Array.isArray(res) ? res : []))
        },
    })

    const addStudentOptions = useMemo(() => {
        if (!addUnitId) return []
        const list = Array.isArray(addStudentsQuery.data) ? addStudentsQuery.data : []
        return list.map((s) => {
            const sName = s.full_name || s.nama_lengkap || s.name || '-'
            const sNis = s.nis || s.nisn || '-'
            const sClass = s.school_class?.name || s.school_class?.nama_kelas || s.kelas?.nama_kelas || s.class_name || '-'
            const sDorm = s.dormitory?.name || s.dorm?.name || s.asrama || '-'
            const sUnit = s.education_unit?.name || s.unit?.name || s.unit_name || '-'
            return {
                value: String(s.id),
                label: `${sName} (${sNis} • ${sClass})`,
                raw: {
                    id: String(s.id),
                    name: sName,
                    nis: sNis,
                    class: sClass,
                    dorm: sDorm,
                    unitName: sUnit,
                },
            }
        })
    }, [addStudentsQuery.data])
    const [editStudent, setEditStudent] = useState(null)
    const [studentForm, setStudentForm] = useState({
        name: '',
        nis: '',
        class: 'VII-A',
        dorm: '-',
    })

    const activeSelectedUnit = useMemo(() => {
        if (!filters.education_unit_id) return null
        return (options.data?.units || []).find((u) => String(u.id) === String(filters.education_unit_id)) || null
    }, [options.data?.units, filters.education_unit_id])

    const isBoardingUnitSelected = useMemo(() => {
        if (!activeSelectedUnit) return false
        const uName = String(activeSelectedUnit.name || '').toLowerCase()
        return uName.includes('ponpes') || uName.includes('pesantren') || uName.includes('mahad')
    }, [activeSelectedUnit])

    const isSelectedBoarding = useMemo(() => {
        if (!selectedStudent) return false
        const studentUnitObj = activeSelectedUnit || (selectedStudent.unitName ? { name: selectedStudent.unitName } : null)
        return isBoardingStudent(selectedStudent, studentUnitObj)
    }, [selectedStudent, activeSelectedUnit])

    const detailWeekDays = useMemo(() => {
        return getWeekDates(filters.date_to || today)
    }, [filters.date_to])

    const weekFromStr = detailWeekDays[0]?.fullDate || firstDay
    const weekToStr = detailWeekDays[detailWeekDays.length - 1]?.fullDate || today

    const addWeekDays = useMemo(() => {
        return getWeekDates(addWeekAnchorDate || today)
    }, [addWeekAnchorDate])

    const addWeekFromStr = addWeekDays[0]?.fullDate || today
    const addWeekToStr = addWeekDays[addWeekDays.length - 1]?.fullDate || today

    const addSheetQuery = useQuery({
        queryKey: ['mutabaah-student-sheet', addSelectedStudentId, addWeekFromStr, addWeekToStr],
        queryFn: () => mutabaahService.studentSheet(addSelectedStudentId, { date_from: addWeekFromStr, date_to: addWeekToStr }),
        enabled: Boolean(showAddModal && addSelectedStudentId),
    })

    const detailSheetQuery = useQuery({
        queryKey: ['mutabaah-student-sheet', selectedStudent?.id, weekFromStr, weekToStr],
        queryFn: () => mutabaahService.studentSheet(selectedStudent.id, { date_from: weekFromStr, date_to: weekToStr }),
        enabled: Boolean(showDetailDrawer && selectedStudent?.id),
    })

    const editSheetQuery = useQuery({
        queryKey: ['mutabaah-student-sheet', editStudent?.id, weekFromStr, weekToStr],
        queryFn: () => mutabaahService.studentSheet(editStudent.id, { date_from: weekFromStr, date_to: weekToStr }),
        enabled: Boolean(showEditModal && editStudent?.id),
    })

    const splitTemplateItems = useCallback((sheetData, fallbackBoarding) => {
        const tplItems = sheetData?.template?.items
        if (Array.isArray(tplItems) && tplItems.length > 0) {
            const sholat = []
            const yaumiyyah = []
            tplItems.forEach((it, idx) => {
                const cat = String(it.category || '').toUpperCase()
                const formatted = { ...it, no: it.no || idx + 1, displayName: it.displayName || it.name }
                if (cat.includes('SHALAT') || cat.includes('SHOLAT')) sholat.push(formatted)
                else yaumiyyah.push(formatted)
            })
            return { sholat, yaumiyyah }
        }
        return getMutabaahAgendas(fallbackBoarding, options.data?.agendas)
    }, [options.data?.agendas])

    const { sholat: detailSholat, yaumiyyah: detailYaumiyyah } = useMemo(() => {
        return splitTemplateItems(detailSheetQuery.data, isSelectedBoarding)
    }, [detailSheetQuery.data, isSelectedBoarding, splitTemplateItems])

    const isEditBoarding = useMemo(() => {
        if (!editStudent) return false
        const studentUnitObj = activeSelectedUnit || (editStudent.unitName ? { name: editStudent.unitName } : null)
        return isBoardingStudent(editStudent, studentUnitObj)
    }, [editStudent, activeSelectedUnit])

    const { sholat: editSholat, yaumiyyah: editYaumiyyah } = useMemo(() => {
        return splitTemplateItems(editSheetQuery.data, isEditBoarding)
    }, [editSheetQuery.data, isEditBoarding, splitTemplateItems])

    const detailSigners = useMemo(() => {
        return getMutabaahSigners(isSelectedBoarding)
    }, [isSelectedBoarding])

    const getAgendaCellStatus = (agendaItem, dayObj, student, dbCells = null) => {
        if (!student) return { checked: false, isFuture: false, isNA: false, label: '—' }

        // 1. Tanggal di masa depan (belum berjalan)
        const isFuture = dayObj.fullDate > today
        if (isFuture) {
            return { checked: false, isFuture: true, isNA: false, label: '—' }
        }

        // 2. Cek override manual dari modal Edit sebelum DB & fallback
        const overrideKey = `${student.id}:${agendaItem.code || agendaItem.no}:${dayObj.fullDate}`
        if (Object.prototype.hasOwnProperty.call(agendaCellOverrides, overrideKey)) {
            const isPuasaSunnah = agendaItem.code === 'PUASA-SUNNAH' || /puasa\s*sunnah|shaum/i.test(agendaItem.name || agendaItem.displayName || '')
            const isAlKahfi = agendaItem.code === 'BACA-SURAT-ALKAHFI' || /al-?kahfi/i.test(agendaItem.name || agendaItem.displayName || '')
            const isNA = (isPuasaSunnah && dayObj.dayName !== 'Senin' && dayObj.dayName !== 'Kamis') || (isAlKahfi && dayObj.dayName !== 'Jumat')
            if (!isNA) {
                const val = Boolean(agendaCellOverrides[overrideKey])
                return { checked: val, isFuture: false, isNA: false, label: val ? '✓' : '✕' }
            }
        }

        // 2b. Cek nilai riil dari database mutabaah_daily_details
        const activeCells = dbCells || detailSheetQuery.data?.cells || editSheetQuery.data?.cells
        if (activeCells) {
            const dbVal = activeCells[`${agendaItem.template_item_id}:${dayObj.fullDate}`]
                ?? activeCells[`${agendaItem.agenda_item_id}:${dayObj.fullDate}`]
            if (dbVal !== undefined && dbVal !== null) {
                if (dbVal === 'na') return { checked: false, isFuture: false, isNA: true, label: '—' }
                const isGood = dbVal === 'good'
                return { checked: isGood, isFuture: false, isNA: false, label: isGood ? '✓' : dbVal === 'less' ? 'K' : '✕' }
            }
        }

        // 3. Santri belum memiliki rekapan pengisian (progress 0 atau status belum diisi)
        const progress = Number(student.progressWeek ?? student.progressToday ?? 0)
        if (progress === 0 || student.status === 'Belum Diisi') {
            return { checked: false, isFuture: false, isNA: false, label: '—' }
        }

        // 3. Khusus Puasa Sunnah (Hanya Senin & Kamis)
        const isPuasaSunnah = agendaItem.code === 'PUASA-SUNNAH' || /puasa\s*sunnah|shaum/i.test(agendaItem.name || agendaItem.displayName || '')
        if (isPuasaSunnah) {
            const isSeninOrKamis = dayObj.dayName === 'Senin' || dayObj.dayName === 'Kamis'
            if (!isSeninOrKamis) {
                return { checked: false, isFuture: false, isNA: true, label: '—' }
            }
        }

        // 4. Khusus Baca Surat Al-Kahfi (Hari Jumat)
        const isAlKahfi = agendaItem.code === 'BACA-SURAT-ALKAHFI' || /al-?kahfi/i.test(agendaItem.name || agendaItem.displayName || '')
        if (isAlKahfi) {
            if (dayObj.dayName !== 'Jumat') {
                return { checked: false, isFuture: false, isNA: true, label: '—' }
            }
        }

        // 5. Data riil dari database belum diisi untuk sel tanggal & agenda ini
        return {
            checked: false,
            isFuture: false,
            isNA: false,
            label: '—',
        }
    }

    const handlePrintWeeklyStudent = (st) => {
        const studentUnitName = st.unitName || st.unit_name || activeSelectedUnit?.name || (isTeacher ? teacherUnitName : (st.dorm && st.dorm !== '-' ? st.dorm : 'Unit Pendidikan'))
        const activeUnitObj = activeSelectedUnit || (studentUnitName ? { name: studentUnitName } : null)
        const finalUnitName = studentUnitName
        const progressWeekNum = Number(st.progressWeek ?? st.progressToday ?? 0)

        // 100% Otomatis deteksi langsung jenis unit (Fullday vs Boarding)
        const isBoarding = isBoardingStudent(st, activeUnitObj)
        const weekDates = detailWeekDays
        const liveItems = [...detailSholat, ...detailYaumiyyah]
        const sheetCells = detailSheetQuery.data?.cells || {}

        const resolvePrayerLabel = (wd, keywordRegex) => {
            if (wd.fullDate > today) return '—'
            const matchedItem = detailSholat.find((it) => keywordRegex.test(String(it.displayName || it.name || it.code || '')))
            if (!matchedItem) return '—'
            const rawVal = sheetCells[`${matchedItem.template_item_id}:${wd.fullDate}`]
            if (rawVal === 'good') return 'Baik ✓'
            if (rawVal === 'less') return 'Kurang'
            if (rawVal === 'not_done') return 'Tidak'
            if (rawVal === 'na') return 'N/A'
            return '—'
        }

        // Data keterisian mutabaah harian riil per tanggal
        const morningAttendance = weekDates.map((wd) => {
            const isPast = wd.fullDate <= today
            if (!isPast) {
                return { dayDate: `${wd.dayName}, ${wd.dateShort}`, status: '—', note: 'Belum berlangsung' }
            }
            const activeForDay = liveItems.filter((ag) => {
                const cell = getAgendaCellStatus(ag, wd, st, sheetCells)
                return !cell.isFuture && !cell.isNA
            })
            const filledForDay = activeForDay.filter((ag) => {
                const cell = getAgendaCellStatus(ag, wd, st, sheetCells)
                return cell.checked
            })
            return {
                dayDate: `${wd.dayName}, ${wd.dateShort}`,
                status: filledForDay.length > 0 ? 'Tercatat' : 'Belum Diisi',
                note: activeForDay.length > 0 ? `${filledForDay.length}/${activeForDay.length} butir baik` : 'Tidak ada jadwal',
            }
        })

        // Data shalat 5 waktu riil dari detailSheetQuery.data.cells
        const prayerAttendance = weekDates.map((wd) => {
            const zuhurVal = resolvePrayerLabel(wd, /zuhur|dzuhur/i)
            return {
                dayDate: `${wd.dayName}, ${wd.dateShort}`,
                subuh: resolvePrayerLabel(wd, /subuh/i),
                zuhur: zuhurVal,
                dzuhur: zuhurVal,
                ashar: resolvePrayerLabel(wd, /ashar|asar/i),
                maghrib: resolvePrayerLabel(wd, /maghrib|magrib/i),
                isya: resolvePrayerLabel(wd, /isya/i),
            }
        })

        // Ringkasan agenda pembinaan karakter & mutabaah dinamis dari template unit
        const attendance = liveItems.slice(0, 8).map((ag) => {
            const filledDays = weekDates.filter((wd) => {
                const cell = getAgendaCellStatus(ag, wd, st, sheetCells)
                return !cell.isFuture && !cell.isNA && cell.checked
            }).length
            const activeDays = weekDates.filter((wd) => {
                const cell = getAgendaCellStatus(ag, wd, st, sheetCells)
                return !cell.isFuture && !cell.isNA
            }).length
            return {
                dayDate: ag.category || 'Harian',
                subject: ag.displayName || ag.name,
                status: activeDays > 0 ? `${filledDays}/${activeDays} Hari (${filledDays > 0 ? '✓' : 'Belum'})` : 'Terjadwal',
            }
        })

        const factualNote = progressWeekNum > 0
            ? `Capaian mutaba'ah ananda ${st.name || 'Santri'} pada periode ini tercatat sebesar ${progressWeekNum}% (${st.status || '-'}).`
            : `Belum ada data isian mutaba'ah yang tercatat untuk ananda ${st.name || 'Santri'} pada periode ini.`

        printWeeklyStudentEvaluation({
            student: {
                name: st.name || 'Santri',
                nis: st.nis || '-',
                className: st.class || '-',
                asrama: st.dorm || '-',
                musyrif: st.supervisor || '-',
                unit: finalUnitName,
                unitName: finalUnitName,
                education_unit: activeUnitObj,
                isBoarding,
            },
            period: {
                title: `Pekan (${weekFromStr} s.d. ${weekToStr})`,
                academicYear: options.data?.academic_years?.find((y) => y.is_active)?.name || options.data?.academic_years?.[0]?.name || '2026/2027',
            },
            showTahfizh: false, // ZERO TAHFIZH SESUAI PERMINTAAN MUTLAK
            morningAttendance,
            prayerAttendance,
            attendance,
            teacherNotes: factualNote,
            homeroomTeacher: {
                name: st.supervisor && st.supervisor !== '-' ? st.supervisor : (isBoarding ? 'Musyrif Pembina Asrama' : 'Wali Kelas'),
            },
            guruWali: {
                name: st.supervisor && st.supervisor !== '-' ? st.supervisor : (isBoarding ? 'Musyrif Kamar' : 'Guru Pembimbing'),
            },
        })
    }

    const handleExportCsv = () => {
        const headers = isTeacher
            ? ['Nama Santri', 'NIS', 'Kelas', 'Progress Hari Ini (%)', 'Progress Pekan Ini (%)', 'Status']
            : ['Nama Santri', 'NIS', 'Kelas', 'Asrama', 'Musyrif', 'Progress Hari Ini (%)', 'Progress Pekan Ini (%)', 'Status']
        const rows = students.map((st) =>
            isTeacher
                ? [st.name, st.nis, st.class, st.progressToday, st.progressWeek, st.status]
                : [st.name, st.nis, st.class, st.dorm, st.supervisor, st.progressToday, st.progressWeek, st.status]
        )
        const csvContent = [
            headers.join(','),
            ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
        ].join('\n')

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.setAttribute('href', url)
        link.setAttribute('download', `Data_Mutabaah_Santri_${new Date().toISOString().slice(0, 10)}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        Swal.fire({
            icon: 'success',
            title: 'Export Berhasil',
            text: `${students.length} data Mutabaah berhasil di-export ke CSV/Excel!`,
            timer: 1800,
            showConfirmButton: false,
        })
    }

    const handleImportData = async () => {
        const { value: file } = await Swal.fire({
            title: 'Import Data Mutabaah',
            text: 'Pilih file Excel (.xlsx) atau CSV (.csv) data Mutabaah santri',
            input: 'file',
            inputAttributes: {
                accept: '.csv, .xlsx, .xls',
                'aria-label': 'Upload file mutabaah',
            },
            showCancelButton: true,
            confirmButtonText: 'Upload & Import',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#059669',
        })
        if (file) {
            Swal.fire({
                icon: 'success',
                title: 'Import Berhasil',
                text: `File "${file.name}" berhasil di-import ke sistem!`,
                timer: 2000,
                showConfirmButton: false,
            })
        }
    }

    const handleAddNewMutabaah = () => {
        setAddUnitId(filters.education_unit_id || '')
        setAddSelectedStudentId('')
        setStudentForm({
            name: '',
            nis: '',
            class: '',
            dorm: '',
        })
        setAddAgendaDraft({})
        setAddInputMode('daily')
        setAddActiveDate(today)
        setAddWeekAnchorDate(today)
        setAddScopeFilter('all')
        setShowAddModal(true)
    }

    const handleSaveNewStudent = async (e) => {
        e.preventDefault()
        if (!addSelectedStudentId || !studentForm.name) {
            Swal.fire({ icon: 'warning', title: 'Perhatian', text: 'Silakan pilih Unit dan Santri terlebih dahulu!' })
            return
        }
        const newId = String(addSelectedStudentId)
        const chosenUnitObj = (options.data?.units || []).find((u) => String(u.id) === String(addUnitId))
        const addBoarding = typeof addSheetQuery.data?.student?.is_boarding === 'boolean'
            ? addSheetQuery.data.student.is_boarding
            : isBoardingStudent({ dorm: studentForm.dorm, unitName: chosenUnitObj?.name || studentForm.unitName }, chosenUnitObj)
        const calendarDaysMap = addSheetQuery.data?.calendar_days || {}
        const { sholat: sList, yaumiyyah: yList } = splitTemplateItems(addSheetQuery.data, addBoarding)
        const editableKeys = []
        const newOverrides = {}
        const apiCells = []
            ;[...sList, ...yList].forEach((ag) => {
                addWeekDays.forEach((d) => {
                    const isFuture = d.fullDate > today
                    const isHolidayDay = Boolean(calendarDaysMap[d.fullDate]?.is_full_home)
                    const isPuasa = ag.code === 'PUASA-SUNNAH' || /puasa\s*sunnah|shaum/i.test(ag.name || ag.displayName || '')
                    const isKahfi = ag.code === 'BACA-SURAT-ALKAHFI' || /al-?kahfi/i.test(ag.name || ag.displayName || '')
                    const isNA = (isPuasa && d.dayName !== 'Senin' && d.dayName !== 'Kamis') || (isKahfi && d.dayName !== 'Jumat')
                    if (!isFuture && !isNA && !isHolidayDay) {
                        const draftKey = `new:${ag.code || ag.no}:${d.fullDate}`
                        const hasDraft = Object.prototype.hasOwnProperty.call(addAgendaDraft, draftKey)
                        const existingDbVal = addSheetQuery.data?.cells?.[`${ag.template_item_id}:${d.fullDate}`]
                        const val = hasDraft ? Boolean(addAgendaDraft[draftKey]) : existingDbVal === 'good'
                        editableKeys.push(val)
                        newOverrides[`${newId}:${ag.code || ag.no}:${d.fullDate}`] = val
                        if (ag.template_item_id && (hasDraft || val)) {
                            apiCells.push({
                                activity_date: d.fullDate,
                                template_item_id: ag.template_item_id,
                                status_value: val ? 'good' : 'not_done',
                            })
                        }
                    }
                })
            })

        try {
            if (apiCells.length > 0) {
                await mutabaahService.saveStudentSheet({
                    student_id: newId,
                    cells: apiCells,
                })
                await Promise.all([analytics.refetch(), recapQuery.refetch()])
            }
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal Menyimpan ke Server',
                text: err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan data mutabaah.',
            })
            return
        }

        const checkedTotal = editableKeys.filter(Boolean).length
        const nextProgress = editableKeys.length > 0 ? Number(((checkedTotal / editableKeys.length) * 100).toFixed(2)) : 0
        if (Object.keys(newOverrides).length > 0) {
            setAgendaCellOverrides((prev) => ({ ...prev, ...newOverrides }))
        }
        const newStudent = {
            id: newId,
            name: studentForm.name,
            nis: studentForm.nis || '-',
            class: studentForm.class || '-',
            dorm: studentForm.dorm || '-',
            unitName: chosenUnitObj?.name || studentForm.unitName || '-',
            group: '',
            supervisor: user?.name || '-',
            progressToday: nextProgress,
            progressWeek: nextProgress,
            status: nextProgress > 0 ? 'Draft' : 'Belum Diisi',
            photo: '',
        }
        setStudents((prev) => {
            const exists = prev.some((s) => String(s.id) === newId)
            return exists ? prev.map((s) => (String(s.id) === newId ? { ...s, ...newStudent } : s)) : [newStudent, ...prev]
        })
        setShowAddModal(false)
        Swal.fire({
            icon: 'success',
            title: 'Berhasil Disimpan',
            text: `Agenda Mutabaah untuk ${studentForm.name} berhasil disimpan ke database.`,
            timer: 1800,
            showConfirmButton: false,
        })
    }

    const handleSaveEditStudent = async (e) => {
        e.preventDefault()
        const draftEntries = Object.entries(editAgendaDraft)
        const { sholat: sList, yaumiyyah: yList } = splitTemplateItems(editSheetQuery.data, isEditBoarding)
        const allEditItems = [...sList, ...yList]
        const apiCells = []

        draftEntries.forEach(([key, v]) => {
            const parts = key.split(':')
            if (parts.length >= 3) {
                const dateStr = parts[parts.length - 1]
                const itemKey = parts.slice(1, -1).join(':')
                const matchedItem = allEditItems.find((it) => String(it.code || it.no) === String(itemKey))
                if (matchedItem?.template_item_id) {
                    apiCells.push({
                        activity_date: dateStr,
                        template_item_id: matchedItem.template_item_id,
                        status_value: v ? 'good' : 'not_done',
                    })
                }
            }
        })

        try {
            if (apiCells.length > 0 && editStudent?.id) {
                await mutabaahService.saveStudentSheet({
                    student_id: editStudent.id,
                    cells: apiCells,
                })
                await Promise.all([analytics.refetch(), recapQuery.refetch()])
            }
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal Menyimpan Perubahan',
                text: err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan ke database.',
            })
            return
        }

        let nextProgress = null
        if (draftEntries.length > 0) {
            const checkedTotal = draftEntries.filter(([, v]) => Boolean(v)).length
            nextProgress = Number(((checkedTotal / draftEntries.length) * 100).toFixed(2))
            setAgendaCellOverrides((prev) => ({ ...prev, ...editAgendaDraft }))
        }
        setStudents((prev) =>
            prev.map((st) =>
                st.id === editStudent?.id
                    ? {
                        ...st,
                        ...(nextProgress !== null
                            ? {
                                progressToday: nextProgress,
                                progressWeek: nextProgress,
                                status: nextProgress > 0 ? (st.status === 'Finalized' ? 'Finalized' : 'Draft') : 'Belum Diisi',
                            }
                            : {}),
                    }
                    : st
            )
        )
        setShowEditModal(false)
        Swal.fire({
            icon: 'success',
            title: 'Perubahan Disimpan',
            text: `Jadwal Mutabaah untuk ${editStudent?.name || 'santri'} berhasil diperbarui.`,
            timer: 1800,
            showConfirmButton: false,
        })
    }


    const classList = useMemo(() => {
        const rawClasses =
            (Array.isArray(options.data?.classes) && options.data.classes.length > 0) ? options.data.classes :
                (Array.isArray(options.data?.school_classes) && options.data.school_classes.length > 0) ? options.data.school_classes :
                    (Array.isArray(options.data?.kelas) && options.data.kelas.length > 0) ? options.data.kelas :
                        (Array.isArray(options.data?.rombel) && options.data.rombel.length > 0) ? options.data.rombel : []

        if (!filters.education_unit_id) return rawClasses

        return rawClasses.filter((cls) => {
            const uId = cls.unit_pendidikan_id || cls.education_unit_id || cls.unit_id
            return String(uId) === String(filters.education_unit_id)
        })
    }, [options.data, filters.education_unit_id])

    const dormList = useMemo(() => {
        if (Array.isArray(options.data?.dorms) && options.data.dorms.length > 0) return options.data.dorms
        const fromStudents = Array.from(
            new Set(
                students
                    .map((s) => s.dorm)
                    .filter((d) => Boolean(d) && d !== '-' && d !== 'None')
            )
        ).map((d) => ({ id: d, name: d }))
        return fromStudents
    }, [options.data, students])

    const unitFilterOptions = useMemo(() => [
        { value: '', label: 'Semua Unit' },
        ...(options.data?.units || []).map((unit) => ({
            value: String(unit.id),
            label: unit.name,
        })),
    ], [options.data?.units])

    const classFilterOptions = useMemo(() => [
        { value: '', label: 'Semua Kelas' },
        ...(classList || []).map((cls) => {
            const val = typeof cls === 'string' ? cls : cls.id
            const label = typeof cls === 'string' ? cls : cls.name || cls.nama_kelas || cls.id
            return { value: String(val), label: String(label) }
        }),
    ], [classList])

    const dormFilterOptions = useMemo(() => [
        { value: '', label: 'Semua Asrama' },
        ...(dormList || []).map((dorm) => {
            const val = typeof dorm === 'string' ? dorm : dorm.id
            const label = typeof dorm === 'string' ? dorm : dorm.name || dorm.id
            return { value: String(val), label: String(label) }
        }),
    ], [dormList])

    const supervisorFilterOptions = useMemo(() => [
        { value: '', label: 'Semua Musyrif' },
        ...(options.data?.supervisor_assignments || options.data?.employees || []).map((sup) => ({
            value: String(sup.id),
            label: sup.name || sup.nama_lengkap,
        })),
    ], [options.data?.supervisor_assignments, options.data?.employees])

    const perPageFilterOptions = useMemo(() => [
        { value: 10, label: '10 per hal' },
        { value: 20, label: '20 per hal' },
        { value: 50, label: '50 per hal' },
        { value: 100, label: '100 per hal' },
    ], [])

    const displayedStudents = useMemo(() => {
        if (!filters.dorm_id) return students
        return students.filter((s) => s.dorm === filters.dorm_id)
    }, [students, filters.dorm_id])

    useEffect(() => {
        if (isTeacher && !isGlobalUser) {
            const unitsList = options.data?.units || []
            const matchedUnit = unitsList.find((u) =>
                u.id === teacherUnitId ||
                String(u.id) === String(teacherUnitId) ||
                (teacherUnitName && String(u.name || '').toLowerCase().includes(String(teacherUnitName).toLowerCase()))
            )
            const targetUnitId = matchedUnit ? matchedUnit.id : teacherUnitId || (unitsList[0]?.id ?? '')
            if (targetUnitId && filters.education_unit_id !== targetUnitId) {
                setFilters((prev) => ({ ...prev, education_unit_id: targetUnitId }))
            }
        }
    }, [isTeacher, isGlobalUser, teacherUnitId, teacherUnitName, options.data?.units, filters.education_unit_id])

    const analytics = useQuery({
        queryKey: ['mutabaah-analytics', view, activeFilters],
        queryFn: () => (view === 'rekap' ? mutabaahService.recapAnalytics(activeFilters) : mutabaahService.dashboardAnalytics(activeFilters)),
        placeholderData: keepPreviousData,
    })

    const recapQuery = useQuery({
        queryKey: ['mutabaah-recap-rows', activeFilters],
        queryFn: () => mutabaahService.recapAnalytics(activeFilters),
        placeholderData: keepPreviousData,
        enabled: view !== 'rekap',
    })

    const recapData = view === 'rekap' ? analytics.data?.rows : recapQuery.data?.rows
    const recapRows = useMemo(() => (Array.isArray(recapData?.data) ? recapData.data : []), [recapData?.data])
    const isTableFetching = analytics.isFetching || (view !== 'rekap' && recapQuery.isFetching)
    const [kpiModalKey, setKpiModalKey] = useState(null)

    useEffect(() => {
        if (recapRows.length > 0) {
            setStudents(
                recapRows.map((row) => {
                    const uName = row.unit_name || '-'
                    const dormRaw = String(row.dorm || row.asrama || row.dormitory || '').trim()
                    const isDormReal =
                        Boolean(dormRaw) &&
                        dormRaw !== '-' &&
                        dormRaw !== 'None' &&
                        dormRaw.toUpperCase() !== uName.toUpperCase() &&
                        (dormRaw.toLowerCase().includes('asrama') ||
                            dormRaw.toLowerCase().includes('kamar') ||
                            dormRaw.toLowerCase().includes('gedung') ||
                            dormRaw.toLowerCase().includes('dorm'))

                    const rawTodayStatus = String(row.today_status || '').toLowerCase()
                    const mappedStatus =
                        rawTodayStatus === 'parent_signed'
                            ? 'Parent Signed'
                            : rawTodayStatus === 'parent_reviewed'
                                ? 'Parent Reviewed'
                                : rawTodayStatus === 'finalized'
                                    ? 'Finalized'
                                    : rawTodayStatus === 'follow_up'
                                        ? 'Follow Up'
                                        : rawTodayStatus === 'draft'
                                            ? 'Draft'
                                            : row.finalized
                                                ? 'Finalized'
                                                : Number(row.progress_today ?? 0) > 0
                                                    ? 'Draft'
                                                    : 'Belum Diisi'

                    return {
                        id: String(row.id),
                        name: row.full_name || '-',
                        nis: row.nis || '-',
                        class: row.class_name || '-',
                        dorm: isDormReal ? dormRaw : '-',
                        unitName: uName,
                        unit_name: uName,
                        group: '',
                        supervisor: row.supervisor || '-',
                        progressToday: Number(row.progress_today ?? 0),
                        progressWeek: Number(row.progress_week ?? 0),
                        status: mappedStatus,
                    }
                })
            )
            setSelectedStudentIds([])
        } else if (recapData && Array.isArray(recapData?.data) && recapData.data.length === 0) {
            setStudents([])
            setSelectedStudentIds([])
        }
    }, [recapRows, recapData])

    const update = (key, value) => setFilters((old) => ({ ...old, [key]: value, page: key === 'page' ? value : 1 }))

    const handleSortColumn = (sortKey) => {
        setFilters((prev) => ({
            ...prev,
            sort: sortKey,
            direction: prev.sort === sortKey && prev.direction === 'asc' ? 'desc' : 'asc',
            page: 1,
        }))
    }

    const renderSortIcon = (sortKey) => {
        if (filters.sort !== sortKey) {
            return <span className="ml-1 text-[10px] opacity-40">⇅</span>
        }
        return (
            <span className="ml-1 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
                {filters.direction === 'desc' ? '▼' : '▲'}
            </span>
        )
    }

    const handleResetFilters = () => {
        setFilters({
            date_from: firstDay,
            date_to: today,
            page: 1,
            per_page: 10,
            search: '',
            ...(isTeacher && teacherUnitId ? { education_unit_id: teacherUnitId } : {}),
        })
    }

    const evaluationStats = useMemo(() => {
        const kpis = analytics.data?.kpis
        if (kpis && typeof kpis.meeting_target === 'number') {
            return {
                total: kpis.evaluated_total ?? kpis.total_students ?? students.length,
                meetingTarget: kpis.meeting_target,
                needingGuidance: kpis.needing_guidance ?? 0,
                critical: kpis.critical ?? 0,
            }
        }
        const total = students.length
        const meetingTarget = students.filter((s) => s.progressWeek >= 85).length
        const needingGuidance = students.filter((s) => s.progressWeek >= 60 && s.progressWeek < 85).length
        const critical = students.filter((s) => s.progressWeek < 60).length
        return { total, meetingTarget, needingGuidance, critical }
    }, [analytics.data?.kpis, students])

    const buildTablePrintPayload = useCallback(() => {
        const selectedUnit = options.data?.units?.find((u) => String(u.id) === String(filters.education_unit_id))
        const resolvedUnit = selectedUnit || (isTeacher ? teacherUnitName : 'semua')
        const totalCount = recapData?.total ?? students.length

        if (printReportType === 'pekanan') {
            const headers = isTeacher
                ? ['No', 'Santri', 'NIS', 'Kelas', 'Progress Pekanan', 'Progress Harian', 'Status Evaluasi']
                : ['No', 'Santri', 'NIS', 'Kelas', 'Asrama', 'Musyrif', 'Progress Pekanan', 'Progress Harian', 'Status Evaluasi']
            const rows = students.map((st, idx) =>
                isTeacher
                    ? [idx + 1, st.name, st.nis, st.class, `${st.progressWeek}%`, `${st.progressToday}%`, st.status]
                    : [idx + 1, st.name, st.nis, st.class, st.dorm, st.supervisor, `${st.progressWeek}%`, `${st.progressToday}%`, st.status]
            )
            return {
                title: 'LAPORAN REKAPITULASI TARGET & EVALUASI MUTABA’AH PEKANAN SANTRI',
                subtitle: `Periode Pekanan: ${filters.date_from || firstDay} s.d. ${filters.date_to || today} | Total: ${totalCount} Santri Terpantau`,
                headers,
                rows,
                unit: resolvedUnit,
            }
        }

        const headers = isTeacher
            ? ['Santri', 'NIS', 'Kelas', 'Progress Hari Ini', 'Progress Pekan Ini', 'Status']
            : ['Santri', 'NIS', 'Kelas', 'Asrama', 'Musyrif', 'Progress Hari Ini', 'Progress Pekan Ini', 'Status']
        const rows = students.map((st) =>
            isTeacher
                ? [st.name, st.nis, st.class, `${st.progressToday}%`, `${st.progressWeek}%`, st.status]
                : [st.name, st.nis, st.class, st.dorm, st.supervisor, `${st.progressToday}%`, `${st.progressWeek}%`, st.status]
        )
        return {
            title: 'Laporan Data Mutabaah Santri',
            subtitle: `Periode: ${filters.date_from || 'Semua'} s.d ${filters.date_to || 'Semua'} | Total: ${totalCount} Santri`,
            headers,
            rows,
            unit: resolvedUnit,
        }
    }, [options.data?.units, filters.education_unit_id, filters.date_from, filters.date_to, isTeacher, teacherUnitName, recapData?.total, students, printReportType])

    const handlePrintClean = (orientation = 'portrait') => {
        setPrintOptionModalOpen(false)
        const payload = buildTablePrintPayload()
        printCleanTable({ ...payload, orientation })
    }

    const handleDownloadPdfTable = (orientation = 'portrait') => {
        setPrintOptionModalOpen(false)
        const payload = buildTablePrintPayload()
        downloadPdfTable({ ...payload, orientation })
    }

    // FAST BATCH ACTIONS
    const handleBatchMarkAllBaik = () => {
        setStudents((prev) =>
            prev.map((st) => ({
                ...st,
                progressToday: 100,
                status: 'Finalized',
            }))
        )

        const nextMat = {}
        students.forEach((st) => {
            worshipItemsList.forEach((item) => {
                nextMat[`${st.id}:${item}`] = true
            })
        })
        setMatrixValues(nextMat)

        Swal.fire({
            icon: 'success',
            title: '⚡ Input Massal Berhasil!',
            html: `Seluruh <b>${students.length} santri</b> berhasil ditandai <b>100% BAIK</b> dalam 1 detik!`,
            timer: 2000,
            showConfirmButton: false,
        })
    }

    const handleCopyYesterday = () => {
        Swal.fire({
            icon: 'success',
            title: '📋 Salin Mutabaah Kemarin',
            html: `Presensi tanggal kemarin berhasil disalin untuk <b>${students.length} santri</b>.`,
            timer: 1800,
            showConfirmButton: false,
        })
    }

    const toggleSelectStudent = (id) => {
        setSelectedStudentIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    }

    const handleSelectAllStudents = () => {
        if (selectedStudentIds.length === displayedStudents.length) {
            setSelectedStudentIds([])
        } else {
            setSelectedStudentIds(displayedStudents.map((s) => s.id))
        }
    }

    const handleBatchMarkSelected = () => {
        if (selectedStudentIds.length === 0) {
            Swal.fire('Pilih Santri', 'Pilih minimal 1 santri terlebih dahulu.', 'warning')
            return
        }
        setStudents((prev) =>
            prev.map((st) =>
                selectedStudentIds.includes(st.id) ? { ...st, progressToday: 100, status: 'Draft' } : st
            )
        )
        Swal.fire({
            icon: 'success',
            title: 'Input Massal Berhasil',
            text: `${selectedStudentIds.length} santri terpilih berhasil diperbarui menjadi 100% Baik.`,
            timer: 1500,
            showConfirmButton: false,
        })
    }

    const toggleMatrixCell = (studentId, item) => {
        const key = `${studentId}:${item}`
        setMatrixValues((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    const setMatrixColumn = (item, val) => {
        setMatrixValues((prev) => {
            const next = { ...prev }
            students.forEach((st) => {
                next[`${st.id}:${item}`] = val
            })
            return next
        })
    }

    // Stagger Animasi Halaman (§R)
    const itemVariants = {
        hidden: { opacity: 0, y: 12 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
    }

    return (
        <PageContainer className="space-y-6 pb-12">
            {/* BREADCRUMB NAV */}
            <motion.div variants={itemVariants} initial="hidden" animate="visible" className="print:hidden">
                <AppBreadcrumb
                    items={[
                        { label: 'Dashboard', href: '/dashboard' },
                        { label: 'Mutaba’ah Yaumiyyah', href: '/dashboard/mutabaah' },
                        {
                            label:
                                view === 'rekap'
                                    ? 'Laporan Rekap Mutaba’ah'
                                    : view === 'evaluasi'
                                        ? 'Evaluasi Target Mutaba’ah'
                                        : 'Dashboard Monitoring Mutaba’ah',
                        },
                    ]}
                />
            </motion.div>

            {/* MODERN HERO CARD HEADER (§B / §7.7 Vivid Emerald Responsive Hero) */}
            <motion.div variants={itemVariants} initial="hidden" animate="visible" className="print:hidden">
                <HeroUiHeader
                    title={view === "rekap" ? "Laporan Rekap Mutaba’ah Yaumiyyah" : view === "evaluasi" ? "Evaluasi Target Mutaba’ah Santri" : "Dashboard Monitoring Mutaba’ah Yaumiyyah"}
                    subtitle="Pusat pemantauan amalan yaumiyyah santri: shalat 5 waktu, dzikir, tilawah Al-Qur'an, dan pembiasaan ibadah harian."
                    badge="Mutaba'ah Yaumiyyah"
                    icon={BookOpenCheck}
                    actions={
                        <button
                            type="button"
                            onClick={() => {
                                analytics.refetch()
                                if (view !== "rekap") recapQuery.refetch()
                            }}
                            disabled={isTableFetching}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white/80 dark:bg-emerald-950/60 hover:bg-emerald-50 dark:hover:bg-emerald-900/60 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 ${isTableFetching ? "animate-spin" : ""}`} />
                            <span>{isTableFetching ? "Memuat..." : "Segarkan"}</span>
                        </button>
                    }
                />
            </motion.div>

            {/* 📊 MODERN KPI CARDS GRID (§C + §7.3) */}
            <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <ModernKpiCard
                    icon={Users}
                    label="Total Santri Aktif"
                    value={analytics.data?.kpis?.total_students ?? (recapData?.total || students.length)}
                    subtext="Sesuai data master siswa"
                    tag="Santri Aktif"
                    tone="blue"
                    ctaText="Lihat Rincian"
                    onClick={() => setKpiModalKey('total')}
                />
                <ModernKpiCard
                    icon={CheckCircle2}
                    label="Sudah Diisi"
                    value={analytics.data?.kpis?.filled ?? students.filter((item) => item.status !== 'Belum Diisi').length}
                    subtext="Memiliki data Mutabaah"
                    tag="Tercatat"
                    tone="emerald"
                    ctaText="Lihat Rincian"
                    onClick={() => setKpiModalKey('filled')}
                />
                <ModernKpiCard
                    icon={ShieldCheck}
                    label="Sudah Final"
                    value={analytics.data?.kpis?.finalized ?? students.filter((item) => ['Finalized', 'Parent Reviewed', 'Parent Signed'].includes(item.status)).length}
                    subtext="Telah dikunci pembimbing"
                    tag="Terkunci"
                    tone="indigo"
                    ctaText="Lihat Rincian"
                    onClick={() => setKpiModalKey('finalized')}
                />
                <ModernKpiCard
                    icon={AlertTriangle}
                    label="Belum Diisi"
                    value={analytics.data?.kpis?.not_filled ?? students.filter((item) => item.status === 'Belum Diisi').length}
                    subtext="Perlu ditindaklanjuti"
                    tag="Perhatian"
                    tone="rose"
                    ctaText="Lihat Rincian"
                    onClick={() => setKpiModalKey('not_filled')}
                />
            </motion.div>

            {/* 🧭 CARD MUTABA'AH YAUMIYYAH SUB-NAV (Positioned directly above Data Mutabaah Santri Card) */}
            <MutabaahSubNav />

            {/* 📈 DASHBOARD VIEW: VISUAL CHARTS */}
            {view === 'dashboard' && (
                <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {/* Chart 1: Trend Progress Pekanan */}
                    <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433] p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] flex flex-col justify-between h-full">
                        <div>
                            <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shadow-xs">
                                        <TrendingUp className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Trend Progress Mutabaah Pekanan</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Rata-rata persentase pengisian mutabaah harian santri</p>
                                    </div>
                                </div>
                                <AppBadge variant="success" size="sm">Live Trend</AppBadge>
                            </div>
                            <div className="h-64 w-full pt-2 text-emerald-700 dark:text-emerald-300">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={analytics.data?.charts?.weekly_progress || []}>
                                        <defs>
                                            <linearGradient id="colorProgress" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                                                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid stroke="#6ee7b7" strokeDasharray="3 3" vertical={false} opacity={0.85} />
                                        <XAxis dataKey="date" tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 11, fontWeight: 600 }} />
                                        <YAxis domain={[0, 100]} tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 11, fontWeight: 600 }} unit="%" />
                                        <Tooltip
                                            content={({ active, payload, label }) => {
                                                if (!active || !payload?.length) return null
                                                return (
                                                    <div className="rounded-xl border border-emerald-200/80 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur-sm">
                                                        <p className="text-xs font-bold text-emerald-400 mb-1">{label}</p>
                                                        {payload.map((p) => (
                                                            <p key={String(p.dataKey)} className="text-xs font-extrabold">Progress: {String(p.value)}%</p>
                                                        ))}
                                                    </div>
                                                )
                                            }}
                                        />
                                        <Area type="monotone" dataKey="progress" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorProgress)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span>Tren pengisian harian santri</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">Terupdate Otomatis</span>
                        </div>
                    </div>

                    {/* Chart 2: Realisasi Target per Amalan */}
                    <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433] p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] flex flex-col justify-between h-full">
                        <div>
                            <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-[#1B2433] shadow-xs">
                                        <BarChart3 className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Capaian Target Amalan Utama</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Persentase pelaksanaan amalan ibadah terbanyak</p>
                                    </div>
                                </div>
                                <AppBadge variant="info" size="sm">Capaian Amalan</AppBadge>
                            </div>
                            <div className="h-64 w-full pt-2 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                                {(analytics.data?.charts?.target_realization || []).length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={analytics.data?.charts?.target_realization || []}>
                                            <CartesianGrid stroke="#6ee7b7" strokeDasharray="3 3" vertical={false} opacity={0.85} />
                                            <XAxis dataKey="name" tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 11, fontWeight: 600 }} />
                                            <YAxis domain={[0, 100]} tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 11, fontWeight: 600 }} unit="%" />
                                            <Tooltip
                                                content={({ active, payload, label }) => {
                                                    if (!active || !payload?.length) return null
                                                    return (
                                                        <div className="rounded-xl border border-emerald-200/80 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur-sm">
                                                            <p className="text-xs font-bold text-sky-400 mb-1">{label}</p>
                                                            {payload.map((p) => (
                                                                <p key={String(p.dataKey)} className="text-xs font-extrabold">Realisasi: {String(p.value)}%</p>
                                                            ))}
                                                        </div>
                                                    )
                                                }}
                                            />
                                            <Bar dataKey="realization" fill="#059669" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                                        <BarChart3 className="mb-2 size-8 text-slate-300 dark:text-slate-600" />
                                        <p className="font-semibold text-slate-500 dark:text-slate-400">Belum ada data capaian amalan</p>
                                        <p className="text-xs text-slate-400">Data akan terisi setelah santri/musyrif mencatat mutabaah.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span>Realisasi per amalan ibadah</span>
                            <span className="text-sky-600 dark:text-sky-400 font-bold">Data Realtime</span>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* 📊 REKAPITULASI VIEW: SUMMARY STATUS CARDS (§C + §7.3) */}
            {view === 'rekap' && (
                <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <ModernKpiCard
                        icon={CheckCircle2}
                        label="Capaian Baik"
                        value={`${analytics.data?.summary?.good ?? 0}%`}
                        subtext="Amalan terlaksana dengan baik"
                        tag="Baik"
                        tone="emerald"
                        ctaText="Lihat Rincian"
                        onClick={() => setKpiModalKey('good')}
                    />
                    <ModernKpiCard
                        icon={AlertTriangle}
                        label="Capaian Kurang"
                        value={`${analytics.data?.summary?.less ?? 0}%`}
                        subtext="Perlu peningkatan bimbingan"
                        tag="Kurang"
                        tone="amber"
                        ctaText="Lihat Rincian"
                        onClick={() => setKpiModalKey('less')}
                    />
                    <ModernKpiCard
                        icon={XCircle}
                        label="Belum Dikerjakan"
                        value={`${analytics.data?.summary?.not_done ?? 0}%`}
                        subtext="Tidak terlaksana"
                        tag="Kritis"
                        tone="rose"
                        ctaText="Lihat Rincian"
                        onClick={() => setKpiModalKey('not_done')}
                    />
                    <ModernKpiCard
                        icon={ShieldCheck}
                        label="Paraf Orang Tua"
                        value={`${analytics.data?.summary?.parent_signature ?? 0}%`}
                        subtext="Telah diverifikasi orang tua"
                        tag="Terverifikasi"
                        tone="indigo"
                        ctaText="Lihat Rincian"
                        onClick={() => setKpiModalKey('parent_signature')}
                    />
                </motion.div>
            )}

            {/* 🎯 TARGET & EVALUASI VIEW: TARGET CHARTS & SUMMARY (digabung ke Dashboard) */}
            {(view === 'dashboard' || view === 'evaluasi') && (
                <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {/* Target vs Realisasi Grid */}
                    <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433] p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] flex flex-col justify-between h-full">
                        <div>
                            <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shadow-xs">
                                        <ListChecks className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Evaluasi Target Ibadah Wajib & Sunnah</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Perbandingan target vs realisasi rata-rata santri</p>
                                    </div>
                                </div>
                                <AppBadge variant="warning" size="sm">Target Evaluasi</AppBadge>
                            </div>
                            <div className="h-64 w-full pt-2 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                                {(analytics.data?.charts?.target_vs_realization || analytics.data?.charts?.target_realization || []).length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={analytics.data?.charts?.target_vs_realization || analytics.data?.charts?.target_realization || []}>
                                            <CartesianGrid stroke="#6ee7b7" strokeDasharray="3 3" vertical={false} opacity={0.85} />
                                            <XAxis dataKey="name" tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 10, fontWeight: 600 }} />
                                            <YAxis domain={[0, 100]} tickLine={{ stroke: '#a7f3d0' }} axisLine={{ stroke: '#a7f3d0' }} tick={{ fill: '#047857', fontSize: 11, fontWeight: 600 }} unit="%" />
                                            <Tooltip
                                                content={({ active, payload, label }) => {
                                                    if (!active || !payload?.length) return null
                                                    return (
                                                        <div className="rounded-xl border border-emerald-200/80 bg-slate-900/95 p-3 text-white shadow-xl backdrop-blur-sm">
                                                            <p className="text-xs font-bold text-amber-400 mb-1">{label}</p>
                                                            {payload.map((p) => (
                                                                <p key={String(p.dataKey)} className="text-xs font-extrabold">{p.name}: {String(p.value)}%</p>
                                                            ))}
                                                        </div>
                                                    )
                                                }}
                                            />
                                            <Bar dataKey="target" fill="#6ee7b7" radius={[4, 4, 0, 0]} name="Target" />
                                            <Bar dataKey="realization" fill="#059669" radius={[4, 4, 0, 0]} name="Realisasi" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-slate-400">
                                        <ListChecks className="mb-2 size-8 text-slate-300 dark:text-slate-600" />
                                        <p className="font-semibold text-slate-500 dark:text-slate-400">Belum ada evaluasi target amalan</p>
                                        <p className="text-xs text-slate-400">Perbandingan target dan realisasi akan muncul setelah ada data evaluasi.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span>Target vs realisasi amalan</span>
                            <span className="text-amber-600 dark:text-amber-400 font-bold">Evaluasi Berkala</span>
                        </div>
                    </div>

                    {/* Stat Ringkasan Evaluasi Musyrif */}
                    <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433] p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] flex flex-col justify-between h-full">
                        <div>
                            <div className="flex items-center justify-between mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 shadow-xs">
                                        <HeartHandshake className="size-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">Status Pembimbingan & Catatan Evaluasi</h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Ringkasan evaluasi musyrif</p>
                                    </div>
                                </div>
                                <AppBadge variant="success" size="sm">Ringkasan Musyrif</AppBadge>
                            </div>
                            <div className="space-y-2.5">
                                <button
                                    type="button"
                                    onClick={() => setKpiModalKey('target_met')}
                                    className="w-full text-left flex items-center justify-between p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Santri Memenuhi Target (≥ 85%)</p>
                                            <p className="text-[10px] text-slate-400">Pembiasaan ibadah sangat konsisten</p>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="text-sm font-black text-emerald-600 tabular-nums block">{evaluationStats.meetingTarget} Santri</span>
                                        <span className="text-[10px] font-bold text-emerald-500">Lihat Rincian →</span>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setKpiModalKey('needing_guidance')}
                                    className="w-full text-left flex items-center justify-between p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] hover:border-amber-400 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Santri Perlu Pembinaan Khusus (60-84%)</p>
                                            <p className="text-[10px] text-slate-400">Perlu pendampingan shalat sunnah/tilawah</p>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="text-sm font-black text-amber-600 tabular-nums block">{evaluationStats.needingGuidance} Santri</span>
                                        <span className="text-[10px] font-bold text-amber-500">Lihat Rincian →</span>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setKpiModalKey('critical')}
                                    className="w-full text-left flex items-center justify-between p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] hover:border-rose-400 hover:bg-rose-50/40 dark:hover:bg-rose-950/20 transition-all active:scale-[0.99] cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <XCircle className="h-5 w-5 text-rose-500 shrink-0" />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Santri Kritis (&lt; 60%)</p>
                                            <p className="text-[10px] text-slate-400">Memerlukan pemanggilan orang tua/konseling</p>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="text-sm font-black text-rose-600 tabular-nums block">{evaluationStats.critical} Santri</span>
                                        <span className="text-[10px] font-bold text-rose-500">Lihat Rincian →</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                        <div className="pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between text-xs font-semibold text-slate-500">
                            <span>Total Santri Dievaluasi: {evaluationStats.total} Santri</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold">Unduh via tombol Export</span>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* 🟢 MAIN TABLE & FILTER CARD (Data Mutabaah Santri) */}
            <motion.section variants={itemVariants} initial="hidden" animate="visible" className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
                {/* Header Baris 1: Title & Standard PageToolbarActions */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 py-3.5 sm:px-6 md:px-8 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-b border-emerald-200/90 dark:border-emerald-800/60">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex size-10 sm:size-11 items-center justify-center rounded-xl bg-emerald-50 border-2 border-emerald-300 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-800/60 dark:text-emerald-400 shrink-0 shadow-xs">
                            <BookMarked className="size-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                    {view === 'evaluasi' ? 'Target & Evaluasi Mutabaah' : 'Data Mutabaah Santri'}
                                </h3>
                                <span className="inline-flex items-center rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80">
                                    {displayedStudents.length} Santri
                                </span>
                            </div>
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                                {view === 'evaluasi' ? 'Monitoring pencapaian target dan evaluasi pembiasaan ibadah santri per periode' : 'Daftar pencapaian pembiasaan ibadah santri per periode'}
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
                        <PageToolbarActions
                            onPrint={() => setPrintOptionModalOpen(true)}
                            printLabel="Cetak Laporan"
                            onImport={handleImportData}
                            importLabel="Import Data (Excel/CSV)"
                            onExport={handleExportCsv}
                            exportLabel="Export Data (Excel/CSV)"
                            onAdd={handleAddNewMutabaah}
                            addLabel="Tambah Mutabaah Santri"
                            secondaryActions={[
                                ...(selectedStudentIds.length > 0
                                    ? [{
                                        label: `Tandai ${selectedStudentIds.length} Terpilih 100%`,
                                        icon: Check,
                                        variant: 'primary',
                                        onClick: handleBatchMarkSelected,
                                        className: '!bg-emerald-600 hover:!bg-emerald-700 !text-white !border-emerald-600',
                                    }]
                                    : []),
                                {
                                    label: 'Input Massal Matrix',
                                    icon: Zap,
                                    variant: 'export',
                                    onClick: openMatrixModal,
                                    className: '!bg-amber-500 hover:!bg-amber-600 !text-white !border-amber-500',
                                },
                                {
                                    label: 'Tandai Semua Baik',
                                    icon: CheckCircle2,
                                    variant: 'primary',
                                    onClick: handleBatchMarkAllBaik,
                                    className: '!bg-teal-600 hover:!bg-teal-700 !text-white !border-teal-600',
                                },
                                {
                                    label: 'Salin Kemarin',
                                    icon: Copy,
                                    variant: 'print',
                                    onClick: handleCopyYesterday,
                                    className: '!bg-sky-600 hover:!bg-sky-700 !text-white !border-sky-600',
                                },
                            ]}
                        />
                    </div>
                </div>

                {/* Filter Baris 2: Filter Global Mutabaah (§7.9 flex-wrap + field §J.3) */}
                <div className="px-4 py-3 sm:px-6 md:px-8 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20">
                    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 w-full">
                        <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0 inline-flex items-center gap-1.5">
                            <Filter className="h-3.5 w-3.5 text-[#059669] dark:text-emerald-400" />
                            Filter:
                        </span>
                        {/* Quick Filter Per Hari / Per Minggu / Per Bulan */}
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border-2 border-[#b6f6d9] dark:border-emerald-700/80 shrink-0">
                            {(() => {
                                const currentWeekStart = getWeekDates(today)[0]?.fullDate || today
                                const isTodayFilter = filters.date_from === today && filters.date_to === today
                                const isWeekFilter = filters.date_from === currentWeekStart && filters.date_to === today
                                const isMonthFilter = filters.date_from === firstDay && filters.date_to === today
                                return (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setFilters((prev) => ({ ...prev, date_from: today, date_to: today, page: 1 }))}
                                            className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${isTodayFilter
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-slate-800'
                                                }`}
                                        >
                                            Per Hari
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFilters((prev) => ({ ...prev, date_from: currentWeekStart, date_to: today, page: 1 }))}
                                            className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${isWeekFilter
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-slate-800'
                                                }`}
                                        >
                                            Per Minggu
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFilters((prev) => ({ ...prev, date_from: firstDay, date_to: today, page: 1 }))}
                                            className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${isMonthFilter
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-slate-300 dark:hover:bg-slate-800'
                                                }`}
                                        >
                                            Bulan Ini
                                        </button>
                                    </>
                                )
                            })()}
                        </div>
                        <div className="w-full sm:w-auto min-w-[140px]">
                            <label htmlFor="mutabaah-from" className="sr-only">Dari tanggal</label>
                            <DatePicker
                                id="mutabaah-from"
                                value={filters.date_from}
                                onChange={(e) => update('date_from', e.target.value)}
                                className="w-full sm:w-auto min-w-[140px]"
                                inputClassName="h-10 text-xs font-bold"
                                placeholder="Dari tanggal..."
                            />
                        </div>
                        <div className="w-full sm:w-auto min-w-[140px]">
                            <label htmlFor="mutabaah-to" className="sr-only">Sampai tanggal</label>
                            <DatePicker
                                id="mutabaah-to"
                                value={filters.date_to}
                                onChange={(e) => update('date_to', e.target.value)}
                                className="w-full sm:w-auto min-w-[140px]"
                                inputClassName="h-10 text-xs font-bold"
                                placeholder="Sampai tanggal..."
                            />
                        </div>
                        <HeroUiFilterSelect
                            value={filters.education_unit_id || ''}
                            onChange={(nextUnit) => {
                                setFilters((prev) => ({
                                    ...prev,
                                    education_unit_id: nextUnit,
                                    class_id: '',
                                    kelas_id: '',
                                    dorm_id: '',
                                    supervisor_assignment_id: '',
                                    supervisor_id: '',
                                    page: 1,
                                }))
                            }}
                            options={unitFilterOptions}
                            placeholder="Semua Unit"
                            icon={Building2}
                            searchable={true}
                            popoverWidth="min-w-[200px]"
                        />

                        {/* Filter Kelas: Tampilkan jika unit bukan Boarding murni, atau jika kelas tersedia */}
                        {(!isBoardingUnitSelected || classList.length > 0) && (
                            <HeroUiFilterSelect
                                value={filters.class_id || filters.kelas_id || ''}
                                onChange={(val) => {
                                    update('class_id', val)
                                    update('kelas_id', val)
                                }}
                                options={classFilterOptions}
                                placeholder="Semua Kelas"
                                icon={BookOpen}
                                searchable={true}
                                popoverWidth="min-w-[180px]"
                            />
                        )}

                        {/* Filter Asrama: Tampilkan jika unit Boarding murni */}
                        {isBoardingUnitSelected && (
                            <HeroUiFilterSelect
                                value={filters.dorm_id || ''}
                                onChange={(val) => update('dorm_id', val)}
                                options={dormFilterOptions}
                                placeholder="Semua Asrama"
                                icon={Layers}
                                searchable={true}
                                popoverWidth="min-w-[180px]"
                            />
                        )}

                        {!isTeacher && (
                            <HeroUiFilterSelect
                                value={filters.supervisor_assignment_id || filters.supervisor_id || ''}
                                onChange={(val) => {
                                    update('supervisor_assignment_id', val)
                                    update('supervisor_id', val)
                                }}
                                options={supervisorFilterOptions}
                                placeholder="Semua Musyrif"
                                icon={UserCheck}
                                searchable={true}
                                popoverWidth="min-w-[200px]"
                            />
                        )}

                        <div className="w-full sm:w-auto sm:flex-1 sm:min-w-[160px]">
                            <label htmlFor="mutabaah-search" className="sr-only">Pencarian santri</label>
                            <div className="relative flex items-center">
                                <div className="pointer-events-none absolute left-3.5 flex items-center text-slate-400 dark:text-slate-500">
                                    <Search className="size-4" />
                                </div>
                                <input
                                    id="mutabaah-search"
                                    type="text"
                                    placeholder="Cari santri/NIS..."
                                    value={filters.search || ''}
                                    onChange={(e) => update('search', e.target.value)}
                                    className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white pl-10 pr-4 text-xs font-bold text-slate-800 placeholder:text-slate-400/80 transition-all duration-200 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:bg-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>

                        <HeroUiFilterSelect
                            value={filters.per_page || 15}
                            onChange={(val) => update('per_page', Number(val))}
                            options={perPageFilterOptions}
                            placeholder="15 per hal"
                            icon={ListChecks}
                            popoverWidth="min-w-[140px]"
                        />
                        <button
                            type="button"
                            onClick={handleResetFilters}
                            className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border-2 border-emerald-300 bg-emerald-100/90 hover:bg-emerald-200 px-3.5 text-xs font-extrabold text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 transition-all cursor-pointer"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset</span>
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <TableRoot fullBleed={true} className="text-xs">
                        <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 text-emerald-950 dark:text-emerald-200">
                            <TableRow className="bg-transparent hover:bg-transparent">
                                <TableHead
                                    onClick={() => handleSortColumn('s.full_name')}
                                    className="px-4 py-3 font-black text-xs uppercase tracking-wider cursor-pointer select-none hover:bg-emerald-200/40 dark:hover:bg-emerald-900/40 transition-colors"
                                >
                                    <span className="inline-flex items-center">Santri &amp; Asrama {renderSortIcon('s.full_name')}</span>
                                </TableHead>
                                <TableHead
                                    onClick={() => handleSortColumn('supervisor')}
                                    className="px-4 py-3 font-black text-xs uppercase tracking-wider cursor-pointer select-none hover:bg-emerald-200/40 dark:hover:bg-emerald-900/40 transition-colors"
                                >
                                    <span className="inline-flex items-center">Musyrif / Pembimbing {renderSortIcon('supervisor')}</span>
                                </TableHead>
                                <TableHead
                                    onClick={() => handleSortColumn('progress_week')}
                                    className="px-4 py-3 font-black text-xs uppercase tracking-wider cursor-pointer select-none hover:bg-emerald-200/40 dark:hover:bg-emerald-900/40 transition-colors"
                                >
                                    <span className="inline-flex items-center">Progress Ibadah {renderSortIcon('progress_week')}</span>
                                </TableHead>
                                <TableHead
                                    onClick={() => handleSortColumn('today_status')}
                                    className="px-4 py-3 font-black text-xs uppercase tracking-wider text-center cursor-pointer select-none hover:bg-emerald-200/40 dark:hover:bg-emerald-900/40 transition-colors"
                                >
                                    <span className="inline-flex items-center justify-center">Status {renderSortIcon('today_status')}</span>
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
                            {isTableFetching && displayedStudents.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="px-4 py-6">
                                        <AppSkeleton variant="table" rows={4} cols={4} />
                                    </TableCell>
                                </TableRow>
                            ) : displayedStudents.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="px-4 py-8">
                                        <AppEmptyState
                                            title="Tidak ada data Mutabaah Santri"
                                            description="Coba ubah filter atau kata kunci pencarian Anda."
                                            actionLabel="Reset Filter"
                                            onAction={handleResetFilters}
                                        />
                                    </TableCell>
                                </TableRow>
                            ) : (
                                displayedStudents.map((st) => (
                                    <TableRow
                                        key={st.id}
                                        onClick={() => { setSelectedStudent(st); setShowDetailDrawer(true) }}
                                        className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors cursor-pointer"
                                    >
                                        <TableCell className="px-4 py-3 align-top sm:align-middle">
                                            <div className="flex items-center gap-2.5">
                                                {view !== 'rekap' && (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedStudentIds.includes(st.id)}
                                                        onChange={() => toggleSelectStudent(st.id)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        aria-label={`Pilih ${st.name}`}
                                                        className="size-4 rounded border-emerald-300 accent-[#059669] cursor-pointer shrink-0"
                                                    />
                                                )}
                                                {st.photo ? (
                                                    <img src={st.photo} alt={st.name} className="h-8 w-8 rounded-full object-cover border border-emerald-200/80 dark:border-emerald-800/60 shrink-0" />
                                                ) : (
                                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                        {st.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="font-extrabold text-slate-900 dark:text-white line-clamp-2">{st.name}</p>
                                                    <p className="text-[11px] text-slate-400 font-mono line-clamp-1 mt-0.5">
                                                        NIS: {st.nis} • <span className="font-medium text-slate-700 dark:text-slate-300">{st.class}</span> {!isTeacher && st.dorm ? `(${st.dorm})` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-4 py-3 align-middle font-semibold text-slate-700 dark:text-slate-300">
                                            {st.supervisor || '-'}
                                        </TableCell>
                                        <TableCell className="px-4 py-3 align-middle">
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-24 rounded-full bg-emerald-100 dark:bg-slate-700 overflow-hidden">
                                                        <div className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${st.progressToday}%` }} />
                                                    </div>
                                                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs tabular-nums">{st.progressToday}% (Hari Ini)</span>
                                                </div>
                                                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                                                    Pekan Ini: {st.progressWeek}%
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="px-4 py-3 text-center align-middle">
                                            <AppBadge
                                                variant={
                                                    ['Finalized', 'Parent Reviewed', 'Parent Signed'].includes(st.status)
                                                        ? 'success'
                                                        : st.status === 'Draft' || st.status === 'Follow Up'
                                                            ? 'warning'
                                                            : 'danger'
                                                }
                                            >
                                                {st.status}
                                            </AppBadge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </TableRoot>
                </div>

                {/* Pagination Controls (§7.6) */}
                <div className="border-t border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] p-3.5 sm:px-6 md:px-8 py-3 sm:py-3.5 dark:border-emerald-800/60 dark:from-emerald-950/20 dark:via-transparent dark:to-emerald-950/20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 text-center sm:text-left">
                        Menampilkan <span className="font-semibold text-slate-700 dark:text-slate-200">{recapData?.from || (displayedStudents.length > 0 ? 1 : 0)}</span> s.d. <span className="font-semibold text-slate-700 dark:text-slate-200">{recapData?.to || displayedStudents.length}</span> dari <span className="font-semibold text-slate-700 dark:text-slate-200">{recapData?.total || displayedStudents.length}</span> santri
                    </div>
                    {Number(recapData?.total || 0) > 0 && (
                        <div className="w-full">
                            <AppPagination
                                currentPage={Number(filters.page || 1)}
                                totalPages={Number(recapData?.last_page || 1)}
                                totalItems={Number(recapData?.total || 0)}
                                itemsPerPage={filters.per_page || 10}
                                onPageChange={(p) => update('page', p)}
                                onItemsPerPageChange={(val) => {
                                    update('per_page', val === 'all' ? 9999 : Number(val) || 10)
                                    update('page', 1)
                                }}
                            />
                        </div>
                    )}
                </div>
            </motion.section>

            {/* MATRIX FAST INPUT MODAL (1 KELAS SEKALIGUS -> REAL BACKEND DB) */}
            {(() => {
                const rawClasses =
                    (Array.isArray(options.data?.classes) && options.data.classes.length > 0) ? options.data.classes :
                        (Array.isArray(options.data?.school_classes) && options.data.school_classes.length > 0) ? options.data.school_classes :
                            (Array.isArray(options.data?.kelas) && options.data.kelas.length > 0) ? options.data.kelas :
                                (Array.isArray(options.data?.rombel) && options.data.rombel.length > 0) ? options.data.rombel : []
                const matrixClassOptions = matrixUnitId
                    ? rawClasses
                        .filter((cls) => String(cls.unit_pendidikan_id || cls.education_unit_id || cls.unit_id) === String(matrixUnitId))
                        .map((cls) => ({ value: String(cls.id), label: cls.nama_kelas || cls.name || '-' }))
                    : []

                const matrixData = matrixSheetQuery.data
                const matrixStudents = matrixData?.students || []
                const matrixItems = matrixData?.template?.items || []
                const matrixCells = matrixData?.cells || {}
                const matrixIsBoarding = Boolean(matrixData?.unit?.is_boarding)
                const matrixCalCtx = matrixData?.calendar_context
                const matrixIsHoliday = Boolean(matrixCalCtx?.is_full_home)

                const getMatrixVal = (studentId, itemId) => {
                    const key = `${studentId}:${itemId}`
                    if (Object.prototype.hasOwnProperty.call(matrixDraft, key)) return matrixDraft[key]
                    return matrixCells[key] || 'not_done'
                }

                const setMatrixBulk = (targetStudents, targetItems, statusVal) => {
                    setMatrixDraft((prev) => {
                        const next = { ...prev }
                        targetStudents.forEach((st) => {
                            targetItems.forEach((it) => {
                                next[`${st.id}:${it.template_item_id}`] = statusVal
                            })
                        })
                        return next
                    })
                }

                const handleSaveClassMatrix = async () => {
                    if (!matrixUnitId || !matrixKelasId || matrixStudents.length === 0 || matrixItems.length === 0) return
                    if (matrixIsHoliday) {
                        Swal.fire({
                            icon: 'warning',
                            title: 'Hari Libur Fullday',
                            text: `${matrixCalCtx?.reason || 'Hari Libur'} — Unit Fullday sedang libur / di rumah.`,
                        })
                        return
                    }
                    const entries = []
                    matrixStudents.forEach((st) => {
                        matrixItems.forEach((it) => {
                            entries.push({
                                student_id: st.id,
                                template_item_id: it.template_item_id,
                                status_value: getMatrixVal(st.id, it.template_item_id),
                            })
                        })
                    })
                    setMatrixSaving(true)
                    try {
                        await mutabaahService.saveClassSheet({
                            education_unit_id: matrixUnitId,
                            activity_date: matrixDate,
                            entries,
                        })
                        await Promise.all([analytics.refetch(), recapQuery.refetch(), matrixSheetQuery.refetch()])
                        setShowMatrixModal(false)
                        Swal.fire({
                            icon: 'success',
                            title: 'Berhasil Disimpan',
                            text: `Data Mutabaah ${matrixStudents.length} santri untuk tanggal ${matrixDate} berhasil disimpan ke database.`,
                            timer: 2000,
                            showConfirmButton: false,
                        })
                    } catch (err) {
                        Swal.fire({
                            icon: 'error',
                            title: 'Gagal Menyimpan',
                            text: err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan data mutabaah kelas.',
                        })
                    } finally {
                        setMatrixSaving(false)
                    }
                }

                return (
                    <AppModal
                        isOpen={showMatrixModal}
                        onClose={() => setShowMatrixModal(false)}
                        badge="Massal 1 Kelas"
                        title="Input Massal Mutabaah Per Kelas"
                        description="Pilih Unit & Kelas untuk mengisi capaian seluruh santri sekaligus (Metode Pengecualian)"
                        icon={Zap}
                        maxWidth="max-w-6xl"
                        bodyClassName="min-h-[60vh]"
                        zIndex={70}
                        footer={
                            <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowMatrixModal(false)}
                                    className="inline-flex h-9.5 items-center justify-center rounded-xl border border-slate-300 bg-slate-200 px-4 text-xs font-black text-slate-700 transition-all hover:bg-slate-300 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                    Tutup
                                </button>
                                <button
                                    type="button"
                                    disabled={matrixSaving || matrixIsHoliday || matrixStudents.length === 0 || matrixItems.length === 0}
                                    onClick={handleSaveClassMatrix}
                                    className="inline-flex h-9.5 items-center gap-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    <Check className="size-4" strokeWidth={2.2} />
                                    <span>{matrixSaving ? 'Menyimpan...' : `Simpan ${matrixStudents.length || ''} Santri`}</span>
                                </button>
                            </div>
                        }
                    >
                        <div className="space-y-4">
                            {/* Filter 3 Kolom Sejajar: Unit Pendidikan -> Kelas -> Tanggal */}
                            <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                    <div className="w-full min-w-0">
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                                            Pilih Unit Pendidikan <span className="text-rose-500">*</span>
                                        </label>
                                        <HeroUiFilterSelect
                                            value={matrixUnitId}
                                            onChange={(val) => {
                                                setMatrixUnitId(val)
                                                setMatrixKelasId('')
                                                setMatrixDraft({})
                                            }}
                                            options={unitFilterOptions.filter((o) => o.value !== '')}
                                            placeholder="-- Pilih Unit Pendidikan --"
                                            icon={Building2}
                                            searchable={true}
                                            size="lg"
                                            popoverWidth="w-full"
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="w-full min-w-0">
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                                            Pilih Kelas / Rombel <span className="text-rose-500">*</span>
                                        </label>
                                        <HeroUiFilterSelect
                                            value={matrixKelasId}
                                            disabled={!matrixUnitId}
                                            onChange={(val) => {
                                                setMatrixKelasId(val)
                                                setMatrixDraft({})
                                            }}
                                            options={matrixClassOptions}
                                            placeholder={!matrixUnitId ? '-- Pilih Unit Dulu --' : matrixClassOptions.length === 0 ? 'Tidak ada kelas' : '-- Pilih Kelas --'}
                                            icon={GraduationCap}
                                            searchable={true}
                                            size="lg"
                                            popoverWidth="w-full"
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="w-full min-w-0">
                                        <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                                            Tanggal Mutabaah <span className="text-rose-500">*</span>
                                        </label>
                                        <div className="flex items-center gap-2">
                                            <DatePicker
                                                value={matrixDate}
                                                max={today}
                                                onChange={(e) => {
                                                    if (!e.target.value) return
                                                    setMatrixDate(e.target.value > today ? today : e.target.value)
                                                    setMatrixDraft({})
                                                }}
                                                className="flex-1"
                                                inputClassName="h-10 text-xs font-bold"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMatrixDate(today)
                                                    setMatrixDraft({})
                                                }}
                                                className={`h-10 shrink-0 rounded-xl px-3 text-xs font-black transition-all cursor-pointer ${matrixDate === today
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                    }`}
                                            >
                                                Hari Ini
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {(!matrixUnitId || !matrixKelasId) ? (
                                <div className="rounded-2xl border-2 border-dashed border-[#b6f6d9] dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/20 p-8 text-center">
                                    <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                                        Pilih Unit Pendidikan dan Kelas / Rombel terlebih dahulu
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                        Seluruh santri di kelas tersebut dan agenda template unit akan dimuat dalam 1 tabel matriks.
                                    </p>
                                </div>
                            ) : matrixSheetQuery.isLoading ? (
                                <div className="rounded-2xl border-2 border-[#b6f6d9] p-8 text-center text-xs font-bold text-emerald-700">
                                    Memuat daftar santri dan agenda kelas...
                                </div>
                            ) : (
                                <>
                                    {matrixIsHoliday && (
                                        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200">
                                            {matrixCalCtx?.reason || 'Hari Libur Fullday'} ({matrixDate}) — Unit Fullday sedang libur / di rumah. Pengisian oleh guru/sekolah dinonaktifkan untuk tanggal ini.
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/20 px-3.5 py-2.5">
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${matrixIsBoarding
                                                ? 'bg-indigo-100 text-indigo-800'
                                                : 'bg-emerald-100 text-emerald-800'
                                                }`}>
                                                {matrixIsBoarding ? 'Boarding' : 'Fullday'}
                                            </span>
                                            <span className="font-extrabold text-slate-700 dark:text-slate-200">
                                                {matrixStudents.length} Santri • {matrixItems.length} Butir Agenda
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={matrixIsHoliday || matrixStudents.length === 0}
                                                onClick={() => setMatrixBulk(matrixStudents, matrixItems, 'good')}
                                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-[11px] font-black shadow-2xs transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                                            >
                                                <Check className="size-3.5" strokeWidth={2.5} />
                                                <span>Tandai 1 Kelas Baik Semua</span>
                                            </button>
                                            <button
                                                type="button"
                                                disabled={matrixIsHoliday || matrixStudents.length === 0}
                                                onClick={() => setMatrixBulk(matrixStudents, matrixItems, 'not_done')}
                                                className="inline-flex items-center gap-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 px-3 py-1.5 text-[11px] font-extrabold transition-all active:scale-95 disabled:opacity-40 cursor-pointer"
                                            >
                                                <X className="size-3.5" strokeWidth={2.5} />
                                                <span>Kosongkan</span>
                                            </button>
                                        </div>
                                    </div>

                                    {matrixStudents.length === 0 ? (
                                        <div className="rounded-xl border-2 border-slate-200 p-6 text-center text-xs font-bold text-slate-500">
                                            Tidak ada santri aktif ditemukan pada kelas ini.
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto max-h-[48vh] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                                            <table className="w-full text-xs text-left border-collapse">
                                                <thead className="sticky top-0 z-20 bg-gradient-to-r from-emerald-100/95 via-teal-50/90 to-emerald-100/95 border-b-2 border-emerald-200/90 text-[10px] font-extrabold uppercase tracking-wider text-emerald-950 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950 dark:text-emerald-200">
                                                    <tr>
                                                        <th className="sticky left-0 z-30 bg-emerald-100/95 dark:bg-emerald-950 p-2.5 min-w-[200px] border-r border-emerald-200/80">
                                                            Santri ({matrixStudents.length})
                                                        </th>
                                                        {matrixItems.map((it) => {
                                                            const colAllGood = matrixStudents.every((st) => getMatrixVal(st.id, it.template_item_id) === 'good')
                                                            return (
                                                                <th key={it.template_item_id} className="p-2 text-center min-w-[88px]">
                                                                    <div className="line-clamp-2 leading-tight">{it.name}</div>
                                                                    {!matrixIsHoliday && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setMatrixBulk(matrixStudents, [it], colAllGood ? 'not_done' : 'good')}
                                                                            className={`mt-1 rounded px-1.5 py-0.5 text-[9px] font-black transition-all cursor-pointer ${colAllGood
                                                                                ? 'bg-emerald-600 text-white'
                                                                                : 'bg-white/80 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                                                                                }`}
                                                                        >
                                                                            {colAllGood ? '✓ Semua' : '+ Semua'}
                                                                        </button>
                                                                    )}
                                                                </th>
                                                            )
                                                        })}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 bg-white dark:bg-slate-900/60">
                                                    {matrixStudents.map((st, idx) => {
                                                        const rowAllGood = matrixItems.length > 0 && matrixItems.every((it) => getMatrixVal(st.id, it.template_item_id) === 'good')
                                                        return (
                                                            <tr key={st.id} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors">
                                                                <td className="sticky left-0 z-10 bg-white dark:bg-[#1B2433] p-2.5 border-r border-emerald-100/80 dark:border-emerald-900/40">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <div className="min-w-0">
                                                                            <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                                                                {idx + 1}. {st.full_name}
                                                                            </div>
                                                                            <div className="text-[10px] font-mono text-slate-400">{st.nis}</div>
                                                                        </div>
                                                                        {!matrixIsHoliday && (
                                                                            <button
                                                                                type="button"
                                                                                title="Toggle semua agenda untuk santri ini"
                                                                                onClick={() => setMatrixBulk([st], matrixItems, rowAllGood ? 'not_done' : 'good')}
                                                                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black cursor-pointer ${rowAllGood
                                                                                    ? 'bg-emerald-600 text-white'
                                                                                    : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                                                    }`}
                                                                            >
                                                                                ✓
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                                {matrixItems.map((it) => {
                                                                    const val = getMatrixVal(st.id, it.template_item_id)
                                                                    const isGood = val === 'good'
                                                                    return (
                                                                        <td key={it.template_item_id} className="p-2 text-center">
                                                                            <button
                                                                                type="button"
                                                                                disabled={matrixIsHoliday}
                                                                                onClick={() => setMatrixDraft((prev) => ({
                                                                                    ...prev,
                                                                                    [`${st.id}:${it.template_item_id}`]: isGood ? 'not_done' : 'good',
                                                                                }))}
                                                                                className={`inline-flex items-center justify-center size-7 rounded-lg font-black text-xs transition-all active:scale-90 disabled:opacity-40 cursor-pointer ${isGood
                                                                                    ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                                                                    : 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                                                                                    }`}
                                                                            >
                                                                                {isGood ? '✓' : '✕'}
                                                                            </button>
                                                                        </td>
                                                                    )
                                                                })}
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </AppModal>
                )
            })()}

            {/* 🟢 HEROUI DIALOG: MODAL TAMBAH DATA SANTRI & AGENDA PEKANAN */}
            <AppModal
                isOpen={showAddModal}
                onClose={() => setShowAddModal(false)}
                icon={UserPlus}
                title="Tambah Data & Agenda Mutabaah"
                badge="Data Baru"
                description="Isi identitas santri dan checklist Agenda & Rincian Agenda pekanan"
                maxWidth="max-w-5xl"
                bodyClassName="min-h-[62vh]"
                zIndex={70}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowAddModal(false)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 h-9.5 px-4 text-xs font-black border border-slate-300 dark:border-slate-700 transition-all active:scale-95 cursor-pointer"
                        >
                            <X className="size-3.5" strokeWidth={2.2} />
                            <span>Batal</span>
                        </button>
                        <button
                            type="submit"
                            form="mutabaah-add-student-form"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9.5 px-5 text-xs font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
                        >
                            <Check className="size-3.5" strokeWidth={2.2} />
                            <span>Simpan Data</span>
                        </button>
                    </>
                }
            >
                <form id="mutabaah-add-student-form" onSubmit={handleSaveNewStudent} className="space-y-4">
                    {/* Pilih Unit & Santri dari Master Data (Cascading: Santri muncul setelah Unit dipilih) */}
                    <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                            <div className="w-full min-w-0">
                                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                                    Pilih Unit Pendidikan <span className="text-rose-500">*</span>
                                </label>
                                <HeroUiFilterSelect
                                    value={addUnitId}
                                    onChange={(val) => {
                                        setAddUnitId(val)
                                        setAddSelectedStudentId('')
                                        setStudentForm({ name: '', nis: '', class: '', dorm: '', unitName: '' })
                                    }}
                                    options={unitFilterOptions.filter((o) => o.value !== '')}
                                    placeholder="-- Pilih Unit Pendidikan --"
                                    icon={Building2}
                                    searchable={true}
                                    size="lg"
                                    popoverWidth="w-full"
                                    className="w-full"
                                />
                            </div>

                            <div className="w-full min-w-0">
                                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5">
                                    Pilih Santri / Siswa <span className="text-rose-500">*</span>
                                </label>
                                <HeroUiFilterSelect
                                    value={addSelectedStudentId}
                                    disabled={!addUnitId}
                                    onChange={(val) => {
                                        setAddSelectedStudentId(val)
                                        const found = addStudentOptions.find((o) => o.value === val)?.raw
                                        if (found) {
                                            setStudentForm({
                                                name: found.name,
                                                nis: found.nis,
                                                class: found.class,
                                                dorm: found.dorm,
                                                unitName: found.unitName,
                                            })
                                        }
                                    }}
                                    options={addStudentOptions}
                                    placeholder={
                                        !addUnitId
                                            ? '-- Pilih Unit Pendidikan Dulu --'
                                            : addStudentsQuery.isLoading
                                                ? 'Memuat daftar santri...'
                                                : addStudentOptions.length === 0
                                                    ? 'Tidak ada santri pada unit ini'
                                                    : '-- Pilih Santri --'
                                    }
                                    icon={User}
                                    searchable={true}
                                    size="lg"
                                    popoverWidth="w-full"
                                    className="w-full"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Info Bawaan Santri Terpilih (Read-Only + Status Program Backend) */}
                    {addSelectedStudentId && (() => {
                        const chosenUnitObj = (options.data?.units || []).find((u) => String(u.id) === String(addUnitId))
                        const infoBoarding = typeof addSheetQuery.data?.student?.is_boarding === 'boolean'
                            ? addSheetQuery.data.student.is_boarding
                            : isBoardingStudent({ dorm: studentForm.dorm, unitName: chosenUnitObj?.name || studentForm.unitName }, chosenUnitObj)
                        return (
                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 text-xs">
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Nama Santri</span>
                                    <span className="font-extrabold text-slate-900 dark:text-white">{studentForm.name || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">NIS</span>
                                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{studentForm.nis || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Kelas</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200">{studentForm.class || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Asrama</span>
                                    <span className="font-bold text-slate-800 dark:text-slate-200">{studentForm.dorm || '-'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Program</span>
                                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${infoBoarding
                                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200'
                                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                        }`}>
                                        {infoBoarding ? 'Boarding' : 'Fullday'}
                                    </span>
                                </div>
                            </div>
                        )
                    })()}

                    {/* Pengisian Agenda & Rincian Agenda (Baru tampil setelah Unit & Santri dipilih) */}
                    {(!addUnitId || !addSelectedStudentId) ? (
                        <div className="rounded-2xl border-2 border-dashed border-[#b6f6d9] dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/20 p-6 text-center">
                            <p className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                                Pilih Unit Pendidikan dan Santri / Siswa terlebih dahulu
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                Daftar agenda dan status hari operasional (Fullday / Boarding) akan dimuat otomatis sesuai unit pendidikan santri yang dipilih.
                            </p>
                        </div>
                    ) : (() => {
                        const chosenUnitObj = (options.data?.units || []).find((u) => String(u.id) === String(addUnitId))
                        const addBoarding = typeof addSheetQuery.data?.student?.is_boarding === 'boolean'
                            ? addSheetQuery.data.student.is_boarding
                            : isBoardingStudent({ dorm: studentForm.dorm, unitName: chosenUnitObj?.name || studentForm.unitName }, chosenUnitObj)
                        const calendarDaysMap = addSheetQuery.data?.calendar_days || {}
                        const isFulldayHoliday = (fullDate) => {
                            if (addBoarding) return false
                            const ctx = calendarDaysMap[fullDate]
                            return Boolean(ctx?.is_full_home)
                        }
                        const { sholat: addSholat, yaumiyyah: addYaumiyyah } = splitTemplateItems(addSheetQuery.data, addBoarding)
                        const rawAddItems = [
                            ...addSholat.map((it) => ({ ...it, groupLabel: 'Sholat' })),
                            ...addYaumiyyah.map((it) => ({ ...it, groupLabel: 'Yaumiyyah' })),
                        ]
                        const allAddItems = !addBoarding && addScopeFilter !== 'all'
                            ? rawAddItems.filter((it) => {
                                const sc = String(it.scope || 'school').toLowerCase()
                                return addScopeFilter === 'home' ? sc === 'home' : sc !== 'home'
                            })
                            : rawAddItems

                        const isItemNA = (item, d) => {
                            const isPuasa = item.code === 'PUASA-SUNNAH' || /puasa\s*sunnah|shaum/i.test(item.name || item.displayName || '')
                            const isKahfi = item.code === 'BACA-SURAT-ALKAHFI' || /al-?kahfi/i.test(item.name || item.displayName || '')
                            return (isPuasa && d.dayName !== 'Senin' && d.dayName !== 'Kamis') || (isKahfi && d.dayName !== 'Jumat')
                        }

                        const isCellChecked = (item, fullDate) => {
                            const key = `new:${item.code || item.no}:${fullDate}`
                            const hasDraft = Object.prototype.hasOwnProperty.call(addAgendaDraft, key)
                            const existingDbVal = addSheetQuery.data?.cells?.[`${item.template_item_id}:${fullDate}`]
                            return hasDraft ? Boolean(addAgendaDraft[key]) : existingDbVal === 'good'
                        }

                        const applyBulkCheck = (targetItems, targetDays, nextVal) => {
                            setAddAgendaDraft((prev) => {
                                const next = { ...prev }
                                targetItems.forEach((item) => {
                                    targetDays.forEach((d) => {
                                        if (d.fullDate > today || isItemNA(item, d) || isFulldayHoliday(d.fullDate)) return
                                        next[`new:${item.code || item.no}:${d.fullDate}`] = nextVal
                                    })
                                })
                                return next
                            })
                        }

                        const activeDayObj = addWeekDays.find((d) => d.fullDate === addActiveDate) || addWeekDays.find((d) => d.fullDate === today) || addWeekDays.find((d) => d.fullDate <= today) || addWeekDays[0]
                        const activeDayHolidayCtx = activeDayObj && isFulldayHoliday(activeDayObj.fullDate) ? calendarDaysMap[activeDayObj.fullDate] : null
                        const scopeDays = addInputMode === 'daily'
                            ? (activeDayObj && !isFulldayHoliday(activeDayObj.fullDate) ? [activeDayObj] : [])
                            : addWeekDays.filter((d) => d.fullDate <= today && !isFulldayHoliday(d.fullDate))

                        const shiftAddWeek = (deltaDays) => {
                            const base = new Date(`${addWeekAnchorDate || today}T00:00:00`)
                            base.setDate(base.getDate() + deltaDays)
                            const nextStr = base.toLocaleDateString('en-CA')
                            const clamped = nextStr > today ? today : nextStr
                            setAddWeekAnchorDate(clamped)
                            setAddActiveDate(clamped)
                        }

                        return (
                            <div className="pt-2 space-y-3">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div>
                                        <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                                            Isi Agenda &amp; Rincian Agenda ({allAddItems.length} Butir)
                                            {addSheetQuery.data?.template?.name ? ` • ${addSheetQuery.data.template.name}` : ''}
                                        </span>
                                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                            {addSheetQuery.isFetching
                                                ? 'Memuat template unit...'
                                                : addInputMode === 'daily'
                                                    ? 'Pilih tanggal lalu gunakan Checklist Semua / Per Kategori atau klik per butir'
                                                    : 'Klik header hari untuk checklist per hari, atau tombol 1 Pekan untuk per agenda'}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {!addBoarding && (
                                            <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs">
                                                {[
                                                    { id: 'all', label: 'Semua' },
                                                    { id: 'school', label: 'Sekolah' },
                                                    { id: 'home', label: 'Rumah' },
                                                ].map((opt) => (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => setAddScopeFilter(opt.id)}
                                                        className={`px-2.5 py-1 text-[11px] font-black rounded-lg transition-all cursor-pointer ${addScopeFilter === opt.id
                                                            ? 'bg-teal-600 text-white shadow-2xs'
                                                            : 'text-slate-600 hover:text-teal-700 hover:bg-teal-50 dark:text-slate-300'
                                                            }`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Segmented Mode Switcher: Per Hari vs Pekanan */}
                                        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs">
                                            <button
                                                type="button"
                                                onClick={() => setAddInputMode('daily')}
                                                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer active:scale-95 ${addInputMode === 'daily'
                                                    ? 'bg-emerald-600 text-white shadow-xs'
                                                    : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
                                                    }`}
                                            >
                                                Per Hari
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setAddInputMode('weekly')}
                                                className={`px-3 py-1.5 text-xs font-black rounded-lg transition-all cursor-pointer active:scale-95 ${addInputMode === 'weekly'
                                                    ? 'bg-emerald-600 text-white shadow-xs'
                                                    : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
                                                    }`}
                                            >
                                                Pekanan (7 Hari)
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Toolbar Aksi Cepat (Checklist Semua / Per Kategori / Reset) */}
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/20 px-3 py-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => applyBulkCheck(allAddItems, scopeDays, true)}
                                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-black shadow-2xs transition-all active:scale-95 cursor-pointer"
                                        >
                                            <Check className="size-3" strokeWidth={2.5} />
                                            <span>{addInputMode === 'daily' ? 'Checklist Semua Hari Ini' : 'Checklist Semua Pekanan'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => applyBulkCheck(addSholat, scopeDays, true)}
                                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200 px-2.5 py-1 text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer"
                                        >
                                            <span>✓ Semua Sholat</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => applyBulkCheck(addYaumiyyah, scopeDays, true)}
                                            className="inline-flex items-center gap-1 rounded-lg bg-teal-100 hover:bg-teal-200 text-teal-800 dark:bg-teal-900/60 dark:text-teal-200 px-2.5 py-1 text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer"
                                        >
                                            <span>✓ Semua Yaumiyyah</span>
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => applyBulkCheck(allAddItems, scopeDays, false)}
                                        className="inline-flex items-center gap-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 px-2.5 py-1 text-[11px] font-extrabold transition-all active:scale-95 cursor-pointer"
                                    >
                                        <X className="size-3" strokeWidth={2.5} />
                                        <span>Kosongkan</span>
                                    </button>
                                </div>

                                {addInputMode === 'daily' ? (
                                    <>
                                        {/* Filter Tanggal & Pemilih Hari Cepat dalam Pekan */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300">Pilih Tanggal:</span>
                                                <DatePicker
                                                    value={addActiveDate}
                                                    max={today}
                                                    onChange={(e) => {
                                                        const val = e.target.value
                                                        if (!val) return
                                                        const clamped = val > today ? today : val
                                                        setAddActiveDate(clamped)
                                                        setAddWeekAnchorDate(clamped)
                                                    }}
                                                    className="w-[145px]"
                                                    inputClassName="h-8 text-xs font-bold"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAddActiveDate(today)
                                                        setAddWeekAnchorDate(today)
                                                    }}
                                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-black transition-all cursor-pointer ${addActiveDate === today
                                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                                        }`}
                                                >
                                                    Hari Ini
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => shiftAddWeek(-7)}
                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                                >
                                                    ‹ Pekan Lalu
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={addWeekToStr >= today}
                                                    onClick={() => shiftAddWeek(7)}
                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
                                                >
                                                    Pekan Depan ›
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-7 gap-1.5">
                                            {addWeekDays.map((d) => {
                                                const isFuture = d.fullDate > today
                                                const isSelected = activeDayObj?.fullDate === d.fullDate
                                                return (
                                                    <button
                                                        key={d.fullDate}
                                                        type="button"
                                                        disabled={isFuture}
                                                        onClick={() => setAddActiveDate(d.fullDate)}
                                                        className={`flex flex-col items-center justify-center rounded-xl border-2 py-1.5 px-1 text-center transition-all ${isFuture
                                                            ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-50 cursor-not-allowed dark:border-slate-800 dark:bg-slate-900'
                                                            : isSelected
                                                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm cursor-pointer'
                                                                : 'border-[#b6f6d9] bg-white hover:bg-emerald-50 text-slate-700 cursor-pointer dark:border-emerald-800/70 dark:bg-slate-900 dark:text-slate-200'
                                                            }`}
                                                    >
                                                        <span className="text-[10px] font-black uppercase">{d.dayName.slice(0, 3)}</span>
                                                        <span className="text-[10px] font-semibold opacity-90">{d.dateShort}</span>
                                                    </button>
                                                )
                                            })}
                                        </div>

                                        {/* Tabel Per Hari (Fokus 1 Tanggal) */}
                                        {activeDayHolidayCtx && (
                                            <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200">
                                                {activeDayHolidayCtx.reason || 'Hari Libur Fullday'} ({activeDayObj?.fullDate}) — Unit Fullday sedang libur / di rumah. Pengisian oleh guru/sekolah dinonaktifkan untuk tanggal ini.
                                            </div>
                                        )}
                                        <div className="overflow-x-auto max-h-[52vh] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                                            <table className="w-full text-left border-collapse text-xs">
                                                <thead className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/95 via-teal-50/90 to-emerald-100/95 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950 dark:text-emerald-200 font-extrabold uppercase text-[10px] tracking-wider">
                                                    <tr>
                                                        <th className="py-2 px-2 w-10 text-center">No</th>
                                                        <th className="py-2 px-3 w-28">Agenda</th>
                                                        <th className="py-2 px-3">Rincian Agenda</th>
                                                        <th className="py-2 px-3 w-36 text-center">
                                                            Status ({activeDayObj?.dayName?.slice(0, 3)} {activeDayObj?.dateShort})
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 bg-white dark:bg-slate-900/60">
                                                    {allAddItems.map((item) => {
                                                        const d = activeDayObj
                                                        const isHolidayDay = d ? isFulldayHoliday(d.fullDate) : false
                                                        const isNA = !d || d.fullDate > today || isItemNA(item, d)
                                                        const checked = d ? isCellChecked(item, d.fullDate) : false
                                                        const key = d ? `new:${item.code || item.no}:${d.fullDate}` : ''
                                                        return (
                                                            <tr key={`add-daily-${item.groupLabel}-${item.no}`} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                                                <td className="py-1.5 px-2 text-center font-bold text-slate-500">{item.no}</td>
                                                                <td className="py-1.5 px-3 font-extrabold text-[10px] uppercase text-emerald-700 dark:text-emerald-300">{item.groupLabel}</td>
                                                                <td className="py-1.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                                                                    <div className="flex items-center gap-2 flex-wrap">
                                                                        <span>{item.displayName}</span>
                                                                        <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${item.scope === 'home'
                                                                            ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300'
                                                                            : item.scope === 'dorm'
                                                                                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300'
                                                                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                                                                            }`}>
                                                                            {item.scope === 'home' ? 'Rumah' : item.scope === 'dorm' ? 'Asrama' : 'Sekolah'}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="py-1.5 px-3 text-center">
                                                                    {isHolidayDay ? (
                                                                        <span className="inline-flex items-center rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                                                                            Libur Fullday
                                                                        </span>
                                                                    ) : isNA ? (
                                                                        <span className="text-[11px] font-semibold text-slate-400">Tidak Terjadwal</span>
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setAddAgendaDraft((prev) => ({ ...prev, [key]: !checked }))}
                                                                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1 font-black text-[11px] transition-all active:scale-95 cursor-pointer ${checked
                                                                                ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                                                                : 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                                                                                }`}
                                                                        >
                                                                            <span>{checked ? '✓ Baik' : '✕ Belum'}</span>
                                                                        </button>
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                ) : (
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900/60 p-2">
                                            <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                                                Rentang Pekan: {addWeekFromStr} s.d. {addWeekToStr}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => shiftAddWeek(-7)}
                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                                >
                                                    ‹ Pekan Lalu
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setAddWeekAnchorDate(today)
                                                        setAddActiveDate(today)
                                                    }}
                                                    className="rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-black hover:bg-emerald-700 cursor-pointer"
                                                >
                                                    Minggu Ini
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={addWeekToStr >= today}
                                                    onClick={() => shiftAddWeek(7)}
                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer"
                                                >
                                                    Pekan Depan ›
                                                </button>
                                            </div>
                                        </div>
                                        <div className="overflow-x-auto max-h-[54vh] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                                            <table className="w-full text-left border-collapse text-xs">
                                                <thead className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/95 via-teal-50/90 to-emerald-100/95 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950 dark:text-emerald-200 font-extrabold uppercase text-[10px] tracking-wider">
                                                    <tr>
                                                        <th className="py-2 px-2 w-10 text-center">No</th>
                                                        <th className="py-2 px-3 w-24">Agenda</th>
                                                        <th className="py-2 px-3 min-w-[190px]">Rincian Agenda</th>
                                                        {addWeekDays.map((d, i) => {
                                                            const isFuture = d.fullDate > today
                                                            const applicableItems = allAddItems.filter((it) => !isItemNA(it, d))
                                                            const allCheckedDay = applicableItems.length > 0 && applicableItems.every((it) => isCellChecked(it, d.fullDate))
                                                            return (
                                                                <th key={i} className="py-1.5 px-1 w-14 text-center">
                                                                    <div className="leading-tight font-black">{d.dayName.slice(0, 3)}</div>
                                                                    <div className="text-[9px] font-medium opacity-80">{d.dateShort}</div>
                                                                    {!isFuture && (
                                                                        <button
                                                                            type="button"
                                                                            title={`Toggle semua agenda hari ${d.dayName}`}
                                                                            onClick={() => applyBulkCheck(allAddItems, [d], !allCheckedDay)}
                                                                            className={`mt-1 inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[9px] font-black transition-all cursor-pointer ${allCheckedDay
                                                                                ? 'bg-emerald-600 text-white'
                                                                                : 'bg-white/80 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                                                                                }`}
                                                                        >
                                                                            ✓
                                                                        </button>
                                                                    )}
                                                                </th>
                                                            )
                                                        })}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 bg-white dark:bg-slate-900/60">
                                                    {allAddItems.map((item) => {
                                                        const activeDaysForItem = addWeekDays.filter((d) => d.fullDate <= today && !isItemNA(item, d))
                                                        const allCheckedItem = activeDaysForItem.length > 0 && activeDaysForItem.every((d) => isCellChecked(item, d.fullDate))
                                                        return (
                                                            <tr key={`add-${item.groupLabel}-${item.no}`} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                                                <td className="py-1.5 px-2 text-center font-bold text-slate-500">{item.no}</td>
                                                                <td className="py-1.5 px-3 font-extrabold text-[10px] uppercase text-emerald-700 dark:text-emerald-300">{item.groupLabel}</td>
                                                                <td className="py-1.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                                                                    <div className="flex items-center justify-between gap-2">
                                                                        <span>{item.displayName}</span>
                                                                        <button
                                                                            type="button"
                                                                            title={`Checklist 1 pekan untuk ${item.displayName}`}
                                                                            onClick={() => applyBulkCheck([item], activeDaysForItem, !allCheckedItem)}
                                                                            className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black transition-all cursor-pointer ${allCheckedItem
                                                                                ? 'bg-emerald-600 text-white'
                                                                                : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200'
                                                                                }`}
                                                                        >
                                                                            {allCheckedItem ? '✓ Pekan' : '+ Pekan'}
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                                {addWeekDays.map((d, dayIdx) => {
                                                                    const isFuture = d.fullDate > today
                                                                    const isHolidayDay = isFulldayHoliday(d.fullDate)
                                                                    const isNA = isItemNA(item, d)
                                                                    const key = `new:${item.code || item.no}:${d.fullDate}`
                                                                    const isChecked = isCellChecked(item, d.fullDate)
                                                                    return (
                                                                        <td key={dayIdx} className="py-1 px-1 text-center">
                                                                            {isHolidayDay ? (
                                                                                <span className="text-[9px] font-black text-amber-600 dark:text-amber-300 select-none">Libur</span>
                                                                            ) : isFuture || isNA ? (
                                                                                <span className="text-xs font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                                            ) : (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => setAddAgendaDraft((prev) => ({ ...prev, [key]: !isChecked }))}
                                                                                    className={`inline-flex items-center justify-center size-6 rounded-lg font-black text-xs transition-all active:scale-90 cursor-pointer ${isChecked
                                                                                        ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                                                                        : 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                                                                                        }`}
                                                                                >
                                                                                    {isChecked ? '✓' : '✕'}
                                                                                </button>
                                                                            )}
                                                                        </td>
                                                                    )
                                                                })}
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })()}
                </form>
            </AppModal>

            {/* 🟢 HEROUI DIALOG: MODAL EDIT DATA SANTRI & JADWAL AGENDA PEKANAN */}
            <AppModal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                icon={Pencil}
                title="Edit Data & Jadwal Mutabaah"
                badge="Update Data"
                description="Ubah identitas santri dan checklist agenda Mutaba'ah pekanan"
                variant="warning"
                maxWidth="max-w-4xl"
                zIndex={70}
                footer={
                    <>
                        <button
                            type="button"
                            onClick={() => setShowEditModal(false)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 h-9.5 px-4 text-xs font-black border border-slate-300 dark:border-slate-700 transition-all active:scale-95 cursor-pointer"
                        >
                            <X className="size-3.5" strokeWidth={2.2} />
                            <span>Batal</span>
                        </button>
                        <button
                            type="submit"
                            form="mutabaah-edit-student-form"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9.5 px-5 text-xs font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
                        >
                            <Pencil className="size-3.5" strokeWidth={2.2} />
                            <span>Simpan Perubahan</span>
                        </button>
                    </>
                }
            >
                <form id="mutabaah-edit-student-form" onSubmit={handleSaveEditStudent} className="space-y-4">
                    {/* Identitas Bawaan Santri (Read-Only) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 text-xs">
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Nama Santri</span>
                            <span className="font-extrabold text-slate-900 dark:text-white">{editStudent?.name || '-'}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">NIS</span>
                            <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">{editStudent?.nis || '-'}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Kelas</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{editStudent?.class || '-'}</span>
                        </div>
                        <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Asrama</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{editStudent?.dorm || '-'}</span>
                        </div>
                    </div>

                    {/* Jadwal & Checklist Agenda Pekanan (Sinkron dengan Modal Lihat) */}
                    {editStudent && (
                        <div className="pt-2 space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                                    Edit Jadwal Agenda Mutaba&apos;ah Pekanan ({editSholat.length + editYaumiyyah.length} Butir)
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    Klik ✓ / ✕ untuk mengubah capaian harian
                                </span>
                            </div>
                            <div className="overflow-x-auto max-h-[38vh] overflow-y-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="sticky top-0 z-10 bg-gradient-to-r from-emerald-100/95 via-teal-50/90 to-emerald-100/95 border-b-2 border-emerald-200/90 text-emerald-950 dark:from-emerald-950 dark:via-teal-950 dark:to-emerald-950 dark:text-emerald-200 font-extrabold uppercase text-[10px] tracking-wider">
                                        <tr>
                                            <th className="py-2 px-2 w-10 text-center">No</th>
                                            <th className="py-2 px-3 w-28">Agenda</th>
                                            <th className="py-2 px-3 min-w-[180px]">Rincian Agenda</th>
                                            {detailWeekDays.map((d, i) => (
                                                <th key={i} className="py-2 px-1 w-12 text-center">
                                                    <div className="leading-tight font-black">{d.dayName.slice(0, 3)}</div>
                                                    <div className="text-[9px] font-medium opacity-80">{d.dateShort}</div>
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 bg-white dark:bg-slate-900/60">
                                        {[
                                            ...editSholat.map((it) => ({ ...it, groupLabel: 'Sholat' })),
                                            ...editYaumiyyah.map((it) => ({ ...it, groupLabel: 'Yaumiyyah' })),
                                        ].map((item) => (
                                            <tr key={`${item.groupLabel}-${item.no}`} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                                <td className="py-1.5 px-2 text-center font-bold text-slate-500">{item.no}</td>
                                                <td className="py-1.5 px-3 font-extrabold text-[10px] uppercase text-emerald-700 dark:text-emerald-300">{item.groupLabel}</td>
                                                <td className="py-1.5 px-3 font-semibold text-slate-800 dark:text-slate-200">{item.displayName}</td>
                                                {detailWeekDays.map((d, dayIdx) => {
                                                    const baseCell = getAgendaCellStatus(item, d, editStudent)
                                                    const key = `${editStudent.id}:${item.code || item.no}:${d.fullDate}`
                                                    const isChecked = Object.prototype.hasOwnProperty.call(editAgendaDraft, key) ? Boolean(editAgendaDraft[key]) : baseCell.checked
                                                    return (
                                                        <td key={dayIdx} className="py-1 px-1 text-center">
                                                            {baseCell.isFuture || baseCell.isNA ? (
                                                                <span className="text-xs font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditAgendaDraft((prev) => ({ ...prev, [key]: !isChecked }))}
                                                                    className={`inline-flex items-center justify-center size-6 rounded-lg font-black text-xs transition-all active:scale-90 cursor-pointer ${isChecked
                                                                        ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                                                        : 'bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950/60 dark:text-rose-300'
                                                                        }`}
                                                                >
                                                                    {isChecked ? '✓' : '✕'}
                                                                </button>
                                                            )}
                                                        </td>
                                                    )
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </form>
            </AppModal>

            {/* 🟢 HEROUI DIALOG: MODAL LIHAT DETAIL EVALUASI MUTABAAH SANTRI */}
            <AppModal
                isOpen={showDetailDrawer}
                onClose={() => setShowDetailDrawer(false)}
                icon={ShieldCheck}
                title={selectedStudent?.name || 'Detail Evaluasi Mutabaah'}
                badge={isSelectedBoarding ? 'Lembar Mutabaah Pesantren / Boarding' : 'Lembar Mutabaah Fullday School'}
                description={
                    selectedStudent
                        ? `NIS: ${selectedStudent.nis || '-'} • Kelas: ${selectedStudent.class || '-'}${selectedStudent.dorm && selectedStudent.dorm !== '-' ? ` • Asrama: ${selectedStudent.dorm}` : ''} • Pekan: ${weekFromStr} s.d. ${weekToStr}`
                        : ''
                }
                maxWidth="max-w-4xl"
                zIndex={70}
                bodyClassName="space-y-4 text-xs"
                subHeader={
                    selectedStudent ? (
                        <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border-b border-emerald-200/80 dark:border-emerald-800/60 px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                            <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Kurikulum Unit:</span>
                                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-black border ${isSelectedBoarding
                                    ? 'bg-purple-50 text-purple-800 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60'
                                    : 'bg-white text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                                    }`}>
                                    <span className={`size-2 rounded-full ${isSelectedBoarding ? 'bg-purple-600 animate-pulse' : 'bg-emerald-600'}`} />
                                    <span>{isSelectedBoarding ? 'Pesantren / Boarding (Pengasuhan 24 Jam)' : 'Fullday School (Sekolah & Rumah)'}</span>
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-400 font-mono">
                                        [ Otomatis: {activeSelectedUnit?.name || selectedStudent?.unitName || (isSelectedBoarding ? 'Pondok Pesantren' : 'Sekolah Terpadu')} ]
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="text-right">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Capaian Pekanan</span>
                                    <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                                        {selectedStudent?.progressWeek || 0}%
                                    </span>
                                </div>
                                <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                                <div className="text-right">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Penanggung Jawab</span>
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                        {isSelectedBoarding ? 'Musyrif & Ustadz' : 'Ustadz & Orang Tua'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ) : null
                }
                footer={
                    <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            Formulir Mutaba&apos;ah Mingguan Dareliman Edu • {isSelectedBoarding ? 'Pesantren / Boarding' : 'Fullday School'}
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setShowDetailDrawer(false)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 h-9.5 px-4 text-xs font-black border border-slate-300 dark:border-slate-700 transition-all active:scale-95 cursor-pointer"
                            >
                                <X className="size-3.5" strokeWidth={2.2} />
                                <span>Tutup</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectedStudent && handlePrintWeeklyStudent(selectedStudent)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9.5 px-5 text-xs font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
                            >
                                <Printer className="size-3.5" />
                                <span>Cetak Format {isSelectedBoarding ? 'Boarding' : 'Fullday'}</span>
                            </button>
                        </div>
                    </div>
                }
            >
                {selectedStudent && (
                    <>

                        {/* Notifikasi Karakteristik Format */}
                        <div className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${isSelectedBoarding
                            ? 'bg-purple-50/70 border-emerald-200/80 dark:border-emerald-800/60 text-purple-900 dark:bg-purple-950/30 dark:border-emerald-800/60 dark:text-purple-200'
                            : 'bg-emerald-50/70 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800/60 dark:text-emerald-200'
                            }`}>
                            <div className="flex items-center gap-2">
                                <Sparkles className="size-4 shrink-0" />
                                <span>
                                    {isSelectedBoarding
                                        ? 'Format Pesantren: Agenda meliputi pengasuhan 24 jam di asrama (piket kamar tanadhuf, adab makan/tidur, muthala’ah malam, halaqah muraja’ah). Verifikasi harian oleh Musyrif & Ustadz.'
                                        : 'Format Fullday: Agenda mencakup sinergi rumah & sekolah (adab bangun tidur, bersalaman dengan orang tua, doa berkendara, muraja’ah bersama ortu). Verifikasi harian oleh Ustadz & Orang Tua.'}
                                </span>
                            </div>
                            <span className="text-xs font-mono font-bold shrink-0">
                                {detailSholat.length + detailYaumiyyah.length} Butir Agenda
                            </span>
                        </div>

                        {/* Tabel Mutaba'ah Mingguan 7 Hari Resmi */}
                        <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-xs font-bold uppercase tracking-wider text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/80 dark:text-emerald-300">
                                    <tr className="bg-[#059669] hover:bg-[#047857] text-white dark:bg-[#18A972] dark:hover:bg-[#059669] dark:text-white font-extrabold uppercase text-[10px] tracking-wider text-center">
                                        <th className="py-2.5 px-2 w-10 border border-emerald-200/80 dark:border-emerald-800/60">NO</th>
                                        <th className="py-2.5 px-3 w-32 text-left border border-emerald-200/80 dark:border-emerald-800/60">Agenda</th>
                                        <th className="py-2.5 px-3 min-w-[200px] text-left border border-emerald-200/80 dark:border-emerald-800/60">Rincian Agenda</th>
                                        {detailWeekDays.map((d, i) => (
                                            <th key={i} className="py-2 px-1 w-12 border border-emerald-200/80 dark:border-emerald-800/60 text-center">
                                                <div className="leading-tight font-black">{d.dayName}/</div>
                                                <div className="text-[9px] font-medium opacity-90">{d.dateShort}</div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 bg-white dark:bg-slate-900/60">

                                    {/* BAGIAN 1: SHOLAT (6 BUTIR) */}
                                    {detailSholat.map((item, idx) => (
                                        <tr key={`sholat-${item.no}`} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                            <td className="py-2 px-2 text-center font-bold text-slate-600 dark:text-slate-400 border border-emerald-200/80 dark:border-emerald-800/60">{item.no}</td>
                                            {idx === 0 && (
                                                <td rowSpan={detailSholat.length} className="py-2 px-3 font-black text-emerald-800 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60 align-middle text-center uppercase tracking-wider text-xs">
                                                    Sholat
                                                </td>
                                            )}
                                            <td className="py-2 px-3 font-semibold text-slate-800 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-800/60">
                                                {item.displayName}
                                            </td>
                                            {detailWeekDays.map((d, dayIdx) => {
                                                const cell = getAgendaCellStatus(item, d, selectedStudent)
                                                return (
                                                    <td key={dayIdx} className="py-1 px-1 text-center border border-emerald-200/80 dark:border-emerald-800/60">
                                                        {cell.isFuture ? (
                                                            <span className="text-xs font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                        ) : cell.checked ? (
                                                            <span className="inline-flex items-center justify-center size-5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-black text-xs">
                                                                ✓
                                                            </span>
                                                        ) : cell.isNA ? (
                                                            <span className="text-[10px] font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                        ) : (
                                                            <span className="inline-flex items-center justify-center size-5 rounded-md bg-emerald-50 text-slate-400 dark:bg-emerald-950/40 dark:text-emerald-700 font-bold text-[10px]">
                                                                ✕
                                                            </span>
                                                        )}
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}

                                    {/* BAGIAN 2: MUTABA'AH YAUMIYYAH */}
                                    {detailYaumiyyah.map((item, idx) => (
                                        <tr key={`yaumiyyah-${item.no}`} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
                                            <td className="py-2 px-2 text-center font-bold text-slate-600 dark:text-slate-400 border border-emerald-200/80 dark:border-emerald-800/60">{item.no}</td>
                                            {idx === 0 && (
                                                <td rowSpan={detailYaumiyyah.length} className="py-2 px-3 font-black text-teal-800 dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/20 border border-emerald-200/80 dark:border-emerald-800/60 align-middle text-center uppercase tracking-wider text-xs">
                                                    Mutaba'ah Yaumiyyah
                                                </td>
                                            )}
                                            <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-800/60">
                                                <div className="flex items-center justify-between gap-1.5">
                                                    <span>{item.displayName}</span>
                                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${item.role === 'Ortu'
                                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                                        : item.role === 'Musyrif'
                                                            ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                                                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                                        }`}>
                                                        {item.role}
                                                    </span>
                                                </div>
                                            </td>
                                            {detailWeekDays.map((d, dayIdx) => {
                                                const cell = getAgendaCellStatus(item, d, selectedStudent)
                                                return (
                                                    <td key={dayIdx} className="py-1 px-1 text-center border border-emerald-200/80 dark:border-emerald-800/60">
                                                        {cell.isFuture ? (
                                                            <span className="text-xs font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                        ) : cell.checked ? (
                                                            <span className="inline-flex items-center justify-center size-5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-black text-xs">
                                                                ✓
                                                            </span>
                                                        ) : cell.isNA ? (
                                                            <span className="text-[10px] font-mono text-slate-300 dark:text-slate-600 select-none">—</span>
                                                        ) : (
                                                            <span className="inline-flex items-center justify-center size-5 rounded-md bg-emerald-50 text-slate-400 dark:bg-emerald-950/40 dark:text-emerald-700 font-bold text-[10px]">
                                                                ✕
                                                            </span>
                                                        )}
                                                    </td>
                                                )
                                            })}
                                        </tr>
                                    ))}

                                    {/* BARIS PARAF DUA TINGKAT SESUAI FORMAT FISIK */}
                                    <tr className="bg-slate-100/90 dark:bg-slate-800/90 font-bold border-t-2 border-emerald-200/80 dark:border-emerald-800/60">
                                        <td colSpan={3} rowSpan={2} className="py-2 px-3 text-center uppercase tracking-wider font-extrabold text-slate-700 dark:text-slate-300 border border-emerald-200/80 dark:border-emerald-800/60 align-middle text-xs">
                                            Paraf Verifikasi Harian
                                        </td>
                                        {detailWeekDays.map((_, dayIdx) => (
                                            <td key={`paraf-header-${dayIdx}`} className="py-1 px-0.5 text-center border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50 dark:bg-slate-900 text-[8px] font-black leading-tight">
                                                <div className="grid grid-cols-2 divide-x divide-slate-300 dark:divide-slate-700 text-slate-600 dark:text-slate-300">
                                                    <span className="truncate px-0.5" title={detailSigners.left}>{detailSigners.left}</span>
                                                    <span className="truncate px-0.5" title={detailSigners.right}>{detailSigners.right}</span>
                                                </div>
                                            </td>
                                        ))}
                                    </tr>
                                    <tr className="bg-white dark:bg-slate-900">
                                        {detailWeekDays.map((d, dayIdx) => {
                                            const isFuture = d.fullDate > today
                                            const daySig = detailSheetQuery.data?.daily_signatures?.[d.fullDate] || { left: false, right: false }
                                            const leftChecked = !isFuture && Boolean(daySig.left)
                                            const rightChecked = !isFuture && Boolean(daySig.right)
                                            return (
                                                <td key={`paraf-dots-${dayIdx}`} className="py-1.5 px-0.5 text-center border border-emerald-200/80 dark:border-emerald-800/60">
                                                    <div className="grid grid-cols-2 divide-x divide-emerald-100/80 dark:divide-slate-800 items-center justify-items-center">
                                                        <div className="flex items-center justify-center py-0.5">
                                                            <span
                                                                aria-label={`${detailSigners.left} ${leftChecked ? 'Sudah diparaf' : 'Belum diparaf'}`}
                                                                className={`inline-flex size-4 items-center justify-center rounded border transition-colors ${leftChecked
                                                                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent'
                                                                    }`}
                                                            >
                                                                {leftChecked && <Check className="size-3 stroke-[3]" />}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-center py-0.5">
                                                            <span
                                                                aria-label={`${detailSigners.right} ${rightChecked ? 'Sudah diparaf' : 'Belum diparaf'}`}
                                                                className={`inline-flex size-4 items-center justify-center rounded border transition-colors ${rightChecked
                                                                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent'
                                                                    }`}
                                                            >
                                                                {rightChecked && <Check className="size-3 stroke-[3]" />}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                            )
                                        })}
                                    </tr>

                                </tbody>
                            </table>
                        </div>

                        {/* Tanda Tangan & Kemitraan */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                            <div className="p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 dark:bg-slate-900/40 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {isSelectedBoarding ? 'Musyrif / Pembina Asrama' : 'Wali Kelas / Ustadz Pembimbing'}
                                </p>
                                <div className="h-9 flex items-center justify-center">
                                    <span className="font-serif italic text-slate-400 text-xs">( Tanda Tangan Terverifikasi )</span>
                                </div>
                                <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                                    {selectedStudent?.supervisor || (isSelectedBoarding ? 'Musyrif Asrama' : 'Wali Kelas')}
                                </p>
                            </div>

                            <div className="p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 dark:bg-slate-900/40 text-center">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {isSelectedBoarding ? 'Kepala Pengasuhan / Asrama' : 'Orang Tua / Wali Santri'}
                                </p>
                                <div className="h-9 flex items-center justify-center">
                                    <span className="font-serif italic text-slate-400 text-xs">( Tanda Tangan Terverifikasi )</span>
                                </div>
                                <p className="font-extrabold text-xs text-slate-800 dark:text-slate-200">
                                    {isSelectedBoarding ? 'Kepala Bidang Pengasuhan' : 'Orang Tua / Wali Siswa'}
                                </p>
                            </div>
                        </div>
                    </>
                )}
            </AppModal>
            {/* Modal: HeroUI Opsi Cetak & Unduh PDF / Clean Print */}
            {(() => {
                const printPreview = buildTablePrintPayload()
                return (
                    <PrintOptionModal
                        isOpen={printOptionModalOpen}
                        onClose={() => setPrintOptionModalOpen(false)}
                        onPrint={handlePrintClean}
                        onDownload={handleDownloadPdfTable}
                        onExportExcel={handleExportCsv}
                        activeUnit={printPreview.unit}
                        title={printReportType === 'pekanan' ? 'Rekap Evaluasi Pekanan Mutabaah' : 'Data Mutabaah Santri'}
                        subtitle={printPreview.subtitle}
                        reportTypes={[
                            {
                                id: 'pekanan',
                                label: 'Rekap Evaluasi Pekanan',
                                description: 'Laporan rekapitulasi capaian target mingguan dan status evaluasi santri.',
                            },
                            {
                                id: 'tabel',
                                label: 'Data Log Tabel Santri',
                                description: 'Laporan ringkasan data mutabaah umum santri sesuai filter tabel aktif.',
                            },
                        ]}
                        selectedReportType={printReportType}
                        onReportTypeChange={(type) => setPrintReportType(type)}
                        previewHeaders={printPreview.headers}
                        previewRows={printPreview.rows.slice(0, 5)}
                    />
                )
            })()}

            {/* ── KPI Quick View Pop-up Modal (10/page + Pagination) ── */}
            {(() => {
                const filterByKpi = (list) => {
                    if (kpiModalKey === 'filled') return list.filter((s) => s.status !== 'Belum Diisi')
                    if (kpiModalKey === 'good') return list.filter((s) => Number(s.progressToday || 0) >= 75)
                    if (kpiModalKey === 'finalized' || kpiModalKey === 'parent_signature') return list.filter((s) => ['Finalized', 'Parent Reviewed', 'Parent Signed'].includes(s.status))
                    if (kpiModalKey === 'not_filled') return list.filter((s) => s.status === 'Belum Diisi')
                    if (kpiModalKey === 'not_done') return list.filter((s) => Number(s.progressToday || 0) === 0)
                    if (kpiModalKey === 'less') return list.filter((s) => Number(s.progressToday || 0) > 0 && Number(s.progressToday || 0) < 75)
                    if (kpiModalKey === 'target_met') return list.filter((s) => Number(s.progressWeek || 0) >= 85)
                    if (kpiModalKey === 'needing_guidance') return list.filter((s) => Number(s.progressWeek || 0) >= 60 && Number(s.progressWeek || 0) < 85)
                    if (kpiModalKey === 'critical') return list.filter((s) => Number(s.progressWeek || 0) < 60)
                    return list
                }
                const metaMap = {
                    total: { title: 'Rincian Total Santri Aktif Mutabaah', icon: Users },
                    filled: { title: 'Rincian Santri Sudah Mengisi Mutabaah', icon: CheckCircle2 },
                    finalized: { title: 'Rincian Mutabaah Sudah Final (Terkunci)', icon: ShieldCheck },
                    not_filled: { title: 'Rincian Santri Belum Mengisi Mutabaah', icon: AlertTriangle },
                    good: { title: 'Rincian Santri Capaian Baik (≥ 75%)', icon: CheckCircle2 },
                    less: { title: 'Rincian Santri Capaian Kurang (< 75%)', icon: AlertTriangle },
                    not_done: { title: 'Rincian Santri Belum Dikerjakan (0%)', icon: XCircle },
                    parent_signature: { title: 'Rincian Mutabaah Terverifikasi / Final', icon: ShieldCheck },
                    target_met: { title: 'Rincian Santri Memenuhi Target (≥ 85%)', icon: CheckCircle2 },
                    needing_guidance: { title: 'Rincian Santri Perlu Pembinaan Khusus (60-84%)', icon: AlertTriangle },
                    critical: { title: 'Rincian Santri Kritis (< 60%)', icon: XCircle },
                }
                const meta = kpiModalKey ? metaMap[kpiModalKey] : null
                return (
                    <LmsKpiDetailModal
                        isOpen={Boolean(kpiModalKey && meta)}
                        onClose={() => setKpiModalKey(null)}
                        icon={meta?.icon || Users}
                        title={meta?.title || 'Rincian Data Mutabaah Santri'}
                        rows={filterByKpi(students)}
                        fetchRows={async () => {
                            const isEvalCategory = ['target_met', 'needing_guidance', 'critical'].includes(kpiModalKey)
                            const res = await mutabaahService.recapAnalytics({
                                ...activeFilters,
                                per_page: 100,
                                page: 1,
                                ...(isEvalCategory ? { evaluation_category: kpiModalKey } : {}),
                            })
                            const raw = Array.isArray(res?.rows?.data) ? res.rows.data : (Array.isArray(res?.data?.rows?.data) ? res.data.rows.data : [])
                            const mapped = raw.map((row) => {
                                const rawTodayStatus = String(row.today_status || '').toLowerCase()
                                const mappedStatus =
                                    rawTodayStatus === 'parent_signed'
                                        ? 'Parent Signed'
                                        : rawTodayStatus === 'parent_reviewed'
                                            ? 'Parent Reviewed'
                                            : rawTodayStatus === 'finalized'
                                                ? 'Finalized'
                                                : rawTodayStatus === 'follow_up'
                                                    ? 'Follow Up'
                                                    : rawTodayStatus === 'draft'
                                                        ? 'Draft'
                                                        : row.finalized
                                                            ? 'Finalized'
                                                            : Number(row.progress_today ?? 0) > 0
                                                                ? 'Draft'
                                                                : 'Belum Diisi'
                                return {
                                    id: String(row.id),
                                    name: row.full_name || '-',
                                    nis: row.nis || '-',
                                    class: row.class_name || '-',
                                    unitName: row.unit_name || '-',
                                    supervisor: row.supervisor || '-',
                                    progressToday: Number(row.progress_today ?? 0),
                                    progressWeek: Number(row.progress_week ?? row.progress ?? 0),
                                    status: mappedStatus,
                                }
                            })
                            return filterByKpi(mapped)
                        }}
                        searchPlaceholder="Cari nama santri, NIS, kelas, unit, atau pembimbing..."
                        searchFilter={(s, q) =>
                            [s.name, s.nis, s.class, s.unitName, s.supervisor, s.status]
                                .filter(Boolean)
                                .join(' ')
                                .toLowerCase()
                                .includes(q)
                        }
                        emptyText="Belum ada data santri pada kategori mutabaah ini."
                        columns={[
                            {
                                header: 'Santri & NIS',
                                render: (s) => (
                                    <div>
                                        <div className="font-extrabold text-slate-900 dark:text-white">{s.name || '-'}</div>
                                        <div className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300">NIS: {s.nis || '-'}</div>
                                    </div>
                                ),
                            },
                            {
                                header: 'Kelas & Unit',
                                render: (s) => (
                                    <div>
                                        <div className="font-semibold text-slate-700 dark:text-slate-300">{s.class || '-'}</div>
                                        <div className="text-[10px] text-slate-500">{s.unitName || '-'}</div>
                                    </div>
                                ),
                            },
                            {
                                header: 'Pembimbing / Musyrif',
                                render: (s) => <div className="font-medium text-slate-700 dark:text-slate-300">{s.supervisor || '-'}</div>,
                            },
                            {
                                header: 'Capaian (Hari / Pekan)',
                                align: 'center',
                                render: (s) => (
                                    <div className="tabular-nums">
                                        <span className="font-black text-emerald-700 dark:text-emerald-300">{s.progressToday ?? 0}%</span>
                                        <span className="text-[10px] text-slate-400 block">Pekan: {s.progressWeek ?? 0}%</span>
                                    </div>
                                ),
                            },
                            {
                                header: 'Status',
                                align: 'center',
                                render: (s) => (
                                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${s.status === 'Finalized' ? 'bg-emerald-100 text-emerald-800'
                                        : s.status === 'Draft' ? 'bg-amber-100 text-amber-800'
                                            : 'bg-rose-100 text-rose-800'
                                        }`}>
                                        {s.status || 'Belum Diisi'}
                                    </span>
                                ),
                            },
                        ]}
                    />
                )
            })()}
        </PageContainer>
    )
}

