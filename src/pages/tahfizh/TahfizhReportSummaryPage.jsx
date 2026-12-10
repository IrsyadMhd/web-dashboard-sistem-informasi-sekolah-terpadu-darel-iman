import { HeroUiHeader } from "../../components/ui/HeroUiHeader"
import AppModal from "../../components/app/AppModal"
import {
  KpiStatCard,
  AppDataTable,
} from '../../components/app'
import { cn } from '../../lib/utils'
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import {
  motion,
  AnimatePresence
} from 'framer-motion'
import {
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  GraduationCap,
  Layers,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  AlertTriangle,
  FileInput,
  FileSpreadsheet,
  UserCheck,
  Users,
  Upload,
  X
} from 'lucide-react'

import {
  useAuthStore
} from '../../stores/authStore'
import {
  hasAnyRole
} from '../../auth/portalResolver'
import api from '../../services/api'
import {
  reportService
} from '../../services/reportService'
import {
  useDebounce
} from '../../hooks/useDebounce'

import PageContainer from '../../components/app/PageContainer'
import AppBreadcrumb from '../../components/app/AppBreadcrumb'
import ActionDropdown from '../../components/app/ActionDropdown'
import AppBadge from '../../components/app/AppBadge'
import AppTabs from '../../components/app/AppTabs'
import AppSkeleton from '../../components/app/AppSkeleton'
import AppEmptyState from '../../components/app/AppEmptyState'
import { PageToolbarActions } from '../../components/app/PageToolbarActions'
import { TableRoot, TableHeader, TableRow, TableHead } from '@/components/ui/table'
import TahfizhSubNav from '../../components/tahfizh/TahfizhSubNav'
import {
  MasterDataPage,
  MasterErrorState,
  PrintOptionModal,
  SquircleActionButton,
  MasterActionButton,
  MasterActionIconButton
} from '../../components/master-data'
import {
  printCleanTable,
  downloadPdfTable
} from '../../utils/printHelper'
import * as XLSX from 'xlsx'
import {
  Pagination
} from '@/components/ui/pagination'
import {
  DatePicker
} from '@/components/ui/date-picker'
import HeroUiFilterSelect from '../../components/ui/HeroUiFilterSelect'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger
} from '@/components/ui/hover-card'
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { IconTextarea } from '@/components/ui/IconField'

const MODAL_PAGE_SIZE = 6
const today = () => new Date().toISOString().slice(0, 10)
const formatAngka = (value) => new Intl.NumberFormat('id-ID').format(Number(value || 0))

const getQuranJuz = (surahNumber, ayahNumber) => {
 if (!surahNumber) return null
 const juzStarts = [
 [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 83], [6, 111], [7, 88], [8, 41],
 [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
 [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]
 ]
 let juz = 1
 juzStarts.forEach(([surah, ayah], index) => {
 if (Number(surahNumber) > surah || (Number(surahNumber) === surah && Number(ayahNumber || 1) >= ayah)) {
 juz = index + 1
 }
 })
 return juz
}

const toIsoDate = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const getMonthWeeks = (year, month1Based) => {
  const y = Number(year) || new Date().getFullYear()
  const m = Number(month1Based) || (new Date().getMonth() + 1)
  const firstDay = new Date(y, m - 1, 1, 12, 0, 0)
  const lastDay = new Date(y, m, 0, 12, 0, 0)
  const weeks = []
  let cursor = new Date(firstDay)
  let weekIndex = 1
  const fmt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' })
  while (cursor <= lastDay) {
    const start = new Date(cursor)
    const dayOfWeek = start.getDay() || 7
    const end = new Date(start)
    end.setDate(start.getDate() + (7 - dayOfWeek))
    if (end > lastDay) end.setTime(lastDay.getTime())
    weeks.push({
      weekNumber: weekIndex,
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      label: `Minggu ke-${weekIndex} (${fmt.format(start)} – ${fmt.format(end)})`,
    })
    cursor = new Date(end)
    cursor.setDate(cursor.getDate() + 1)
    weekIndex += 1
  }
  return weeks
}

const clampMonthlyRange = (startStr, endStr, changedSide = 'end') => {
  if (!startStr || !endStr) return { start: startStr, end: endStr }
  const s = new Date(`${startStr}T12:00:00`)
  const e = new Date(`${endStr}T12:00:00`)
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return { start: startStr, end: endStr }
  const diffDays = Math.floor((e - s) / 86400000) + 1
  if (diffDays < 7) {
    if (changedSide === 'start') {
      const nextEnd = new Date(s)
      nextEnd.setDate(s.getDate() + 6)
      return { start: startStr, end: toIsoDate(nextEnd) }
    }
    const nextStart = new Date(e)
    nextStart.setDate(e.getDate() - 6)
    return { start: toIsoDate(nextStart), end: endStr }
  }
  if (diffDays > 30) {
    if (changedSide === 'start') {
      const nextEnd = new Date(s)
      nextEnd.setDate(s.getDate() + 29)
      return { start: startStr, end: toIsoDate(nextEnd) }
    }
    const nextStart = new Date(e)
    nextStart.setDate(e.getDate() - 29)
    return { start: toIsoDate(nextStart), end: endStr }
  }
  return { start: startStr, end: endStr }
}

const isLogPendingApproval = (item) => {
  if (!item) return false
  const st = String(item.status || '').toLowerCase()
  const mSt = String(item.murajaah_status || '').toLowerCase()
  return st === 'pending_approval' || mSt === 'submitted_by_parent'
}

const findPendingApprovalLog = (row) => {
  if (!row) return null
  if (isLogPendingApproval(row)) return row
  if (Array.isArray(row.groupedLogs)) {
    return row.groupedLogs.find(isLogPendingApproval) || null
  }
  return null
}

const resolveParentFollowUpStatus = (row) => {
  if (!row) return null
  const st = String(row.status || '').toLowerCase()
  const mSt = String(row.murajaah_status || '').toLowerCase()
  const type = String(row.type || row.metadata?.type || '').toLowerCase()
  const hasParentSign = Boolean(row.signature_parent)
  const submittedByParent = Boolean(row.metadata?.submitted_by_parent) || mSt === 'submitted_by_parent'
  const isVerifiedByTeacher = st === 'verified' || st === 'approved' || mSt === 'approved'
  const isPendingReview = st === 'pending_approval' || mSt === 'submitted_by_parent'

  if (isPendingReview || (submittedByParent && !isVerifiedByTeacher)) {
    return {
      label: 'Diverifikasi Ortu · Menunggu Persetujuan Guru',
      shortLabel: 'Diverifikasi Ortu',
      badgeClass: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/60',
    }
  }
  if (hasParentSign && isVerifiedByTeacher) {
    return {
      label: 'Sudah Dievaluasi & TTD Ortu',
      shortLabel: 'Sudah Dievaluasi',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60',
    }
  }
  if (hasParentSign) {
    return {
      label: `TTD Ortu (${row.signature_parent})`,
      shortLabel: 'TTD Ortu ✓',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/60',
    }
  }
  if (type === 'murajaah' || mSt === 'pending_home' || Boolean(row.murajaah_required)) {
    return {
      label: 'Perlu Murajaah di Rumah',
      shortLabel: 'Perlu Murajaah Ortu',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/60',
    }
  }
  return {
    label: 'Menunggu TTD Ortu',
    shortLabel: 'Belum TTD Ortu',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  }
}

const itemVariants = {
 hidden: { opacity: 0, y: 15 },
 visible: {
 opacity: 1,
 y: 0,
 transition: { duration: 0.35, ease: 'easeOut' },
 },
}

const toneStyles = {
  emerald: {
    card: '!bg-emerald-100/90 hover:!bg-emerald-200/70 dark:!bg-emerald-950/50 dark:hover:!bg-emerald-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-emerald-400/20 group-hover:bg-emerald-400/30',
    iconBox: '!bg-emerald-600 !text-white shadow-sm dark:!bg-emerald-600 dark:!text-white',
    iconBg: '!bg-emerald-600 !text-white shadow-sm dark:!bg-emerald-600 dark:!text-white',
    tag: 'bg-white/90 text-emerald-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-emerald-900/80 dark:text-emerald-200',
    badge: 'bg-white/90 text-emerald-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-emerald-900/80 dark:text-emerald-200',
    title: 'text-emerald-800 dark:text-emerald-300',
    val: 'text-emerald-800 dark:text-emerald-200',
    sub: 'text-emerald-700/90 dark:text-emerald-300/80',
    cta: 'text-emerald-700 dark:text-emerald-400',
  },
  violet: {
    card: '!bg-purple-100/90 hover:!bg-purple-200/70 dark:!bg-purple-950/50 dark:hover:!bg-purple-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-purple-400/20 group-hover:bg-purple-400/30',
    iconBox: '!bg-purple-600 !text-white shadow-sm dark:!bg-purple-600 dark:!text-white',
    iconBg: '!bg-purple-600 !text-white shadow-sm dark:!bg-purple-600 dark:!text-white',
    tag: 'bg-white/90 text-purple-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-purple-900/80 dark:text-purple-200',
    badge: 'bg-white/90 text-purple-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-purple-900/80 dark:text-purple-200',
    title: 'text-purple-800 dark:text-purple-300',
    val: 'text-purple-800 dark:text-purple-200',
    sub: 'text-purple-700/90 dark:text-purple-300/80',
    cta: 'text-purple-700 dark:text-purple-400',
  },
  purple: {
    card: '!bg-purple-100/90 hover:!bg-purple-200/70 dark:!bg-purple-950/50 dark:hover:!bg-purple-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-purple-400/20 group-hover:bg-purple-400/30',
    iconBox: '!bg-purple-600 !text-white shadow-sm dark:!bg-purple-600 dark:!text-white',
    iconBg: '!bg-purple-600 !text-white shadow-sm dark:!bg-purple-600 dark:!text-white',
    tag: 'bg-white/90 text-purple-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-purple-900/80 dark:text-purple-200',
    badge: 'bg-white/90 text-purple-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-purple-900/80 dark:text-purple-200',
    title: 'text-purple-800 dark:text-purple-300',
    val: 'text-purple-800 dark:text-purple-200',
    sub: 'text-purple-700/90 dark:text-purple-300/80',
    cta: 'text-purple-700 dark:text-purple-400',
  },
  sky: {
    card: '!bg-sky-100/90 hover:!bg-sky-200/70 dark:!bg-sky-950/50 dark:hover:!bg-sky-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-sky-400/20 group-hover:bg-sky-400/30',
    iconBox: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    iconBg: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    tag: 'bg-white/90 text-sky-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-sky-900/80 dark:text-sky-200',
    badge: 'bg-white/90 text-sky-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-sky-900/80 dark:text-sky-200',
    title: 'text-sky-800 dark:text-sky-300',
    val: 'text-sky-800 dark:text-sky-200',
    sub: 'text-sky-700/90 dark:text-sky-300/80',
    cta: 'text-sky-700 dark:text-sky-400',
  },
  blue: {
    card: '!bg-sky-100/90 hover:!bg-sky-200/70 dark:!bg-sky-950/50 dark:hover:!bg-sky-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-sky-400/20 group-hover:bg-sky-400/30',
    iconBox: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    iconBg: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 rounded-2xl',
    tag: 'bg-white/90 text-sky-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-sky-900/80 dark:text-sky-200',
    badge: 'bg-white/90 text-sky-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-sky-900/80 dark:text-sky-200',
    title: 'text-sky-800 dark:text-sky-300',
    val: 'text-sky-800 dark:text-sky-200',
    sub: 'text-sky-700/90 dark:text-sky-300/80',
    cta: 'text-sky-700 dark:text-sky-400',
  },
  rose: {
    card: '!bg-rose-100/90 hover:!bg-rose-200/70 dark:!bg-rose-950/50 dark:hover:!bg-rose-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-rose-400/20 group-hover:bg-rose-400/30',
    iconBox: '!bg-rose-600 !text-white shadow-sm dark:!bg-rose-600 dark:!text-white',
    iconBg: '!bg-rose-600 !text-white shadow-sm dark:!bg-rose-600 dark:!text-white',
    tag: 'bg-white/90 text-rose-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-rose-900/80 dark:text-rose-200',
    badge: 'bg-white/90 text-rose-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-rose-900/80 dark:text-rose-200',
    title: 'text-rose-800 dark:text-rose-300',
    val: 'text-rose-800 dark:text-rose-200',
    sub: 'text-rose-700/90 dark:text-rose-300/80',
    cta: 'text-rose-700 dark:text-rose-400',
  },
  amber: {
    card: '!bg-amber-100/90 hover:!bg-amber-200/70 dark:!bg-amber-950/50 dark:hover:!bg-amber-950/70 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-300 dark:hover:border-emerald-700/80',
    glow: 'bg-amber-400/20 group-hover:bg-amber-400/30',
    iconBox: '!bg-amber-600 !text-white shadow-sm dark:!bg-amber-600 dark:!text-white',
    iconBg: '!bg-amber-600 !text-white shadow-sm dark:!bg-amber-600 dark:!text-white',
    tag: 'bg-white/90 text-amber-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-amber-900/80 dark:text-amber-200',
    badge: 'bg-white/90 text-amber-800 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs dark:bg-amber-900/80 dark:text-amber-200',
    title: 'text-amber-800 dark:text-amber-300',
    val: 'text-amber-800 dark:text-amber-200',
    sub: 'text-amber-700/90 dark:text-amber-300/80',
    cta: 'text-amber-700 dark:text-amber-400',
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

function EmbeddedWrapper({ children, className = '' }) {
 return <div className={className}>{children}</div>
}

export default function TahfizhReportSummaryPage({ embedded = false, defaultClassId = null, showHero = false, initialRecords = null }) {
 const user = useAuthStore((state) => state.user)

 // Determine user roles
 const userRoles = useMemo(() => {
 if (!user) return []
 if (Array.isArray(user.roles)) return user.roles.map((r) => (typeof r === 'string' ? r : r?.name || ''))
 if (user.role) return [typeof user.role === 'string' ? user.role : user.role?.name || '']
 return []
 }, [user])

 // 1. Yayasan, Super Admin, Admin (Global Scope se-Yayasan)
 const isGlobalScope = useMemo(() => {
 return hasAnyRole(userRoles, [
 'Pengurus Yayasan', 'Yayasan', 'Ketua Yayasan', 'sekretaris_yayasan', 'bendahara_yayasan', 'pengurus_yayasan',
 'Super Admin', 'SuperAdmin', 'super_admin', 'superadmin',
 'Admin', 'admin', 'administrator'
 ])
 }, [userRoles])

 // 2. Musyrif / Musyrifah (Hanya Asrama Ponpes)
 const isMusyrifRole = useMemo(() => {
 if (isGlobalScope) return false
 return hasAnyRole(userRoles, [
 'Musyrif', 'musyrif', 'Musyrifah', 'musyrifah', 'Pengasuh', 'Wali Asrama', 'Pembimbing Asrama'
 ])
 }, [userRoles, isGlobalScope])

 // 3. Kepala Sekolah, Waka, & Divisi Pendidikan (Seluruh kelas di unit pendidikannya)
 const isUnitLeader = useMemo(() => {
 if (isGlobalScope || isMusyrifRole) return false
 return hasAnyRole(userRoles, [
 'Kepala Sekolah', 'kepala_sekolah', 'KepalaSekolah', 'kepsek',
 'Wakil Kepala Sekolah', 'Waka Kurikulum', 'Wakil Kurikulum', 'Waka Kesiswaan', 'Wakil Kesiswaan',
 'Divisi Pendidikan', 'divisi_pendidikan', 'DivisiPendidikan', 'Kepala Bidang Pendidikan',
 'Divisi Kurikulum', 'Divisi Kesiswaan', 'Divisi Bahasa', 'Divisi Program Khusus'
 ])
 }, [userRoles, isGlobalScope, isMusyrifRole])

 // 4. Guru Tahfizh, Guru BK, Wali Kelas (Seluruh kelas binaan tahfizh di unitnya)
 const isTahfizhOrCounselorRole = useMemo(() => {
 if (isGlobalScope || isMusyrifRole || isUnitLeader) return false
 return hasAnyRole(userRoles, [
 'Guru Tahfizh', 'guru_tahfizh', 'Guru BK', 'guru_bk', 'Wali Kelas', 'wali_kelas', 'walas'
 ])
 }, [userRoles, isGlobalScope, isMusyrifRole, isUnitLeader])

 // 5. Guru / Guru Mapel Murni (Hanya kelas & rombel yang diajarnya saja)
 const isSubjectTeacherOnly = useMemo(() => {
 if (isGlobalScope || isMusyrifRole || isUnitLeader || isTahfizhOrCounselorRole) return false
 return hasAnyRole(userRoles, [
 'Guru', 'guru', 'Guru Mata Pelajaran', 'guru_mata_pelajaran', 'Guru Mapel', 'Guru PAI', 'Pembimbing'
 ])
 }, [userRoles, isGlobalScope, isMusyrifRole, isUnitLeader, isTahfizhOrCounselorRole])

 const userAssignedUnitName = useMemo(() => {
 return user?.education_unit?.name ||
 user?.education_unit_name ||
 user?.unit_name ||
 user?.employee?.unit?.name ||
 (typeof user?.unit === 'string' ? user.unit : user?.unit?.name || '') ||
 (typeof user?.education_unit === 'string' ? user.education_unit : '') ||
 ''
 }, [user])

 const userAssignedUnitId = useMemo(() => {
 return String(
 user?.education_unit_id ||
 user?.education_unit?.id ||
 user?.unit_id ||
 user?.metadata?.education_unit_id ||
 user?.employee?.unit?.id ||
 user?.employee?.unit_id ||
 ''
 )
 }, [user])

 // Filter States (Default: 1 pekan / mingguan, bisa di-custom tanggal)
 const [periodType, setPeriodType] = useState('mingguan')
 const [selectedDate, setSelectedDate] = useState(today())
 const [startDate, setStartDate] = useState(() => new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0])
 const [endDate, setEndDate] = useState(today())
 const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
 const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
 const [selectedWeekNumber, setSelectedWeekNumber] = useState(() => {
   const todayStr = today()
   const weeks = getMonthWeeks(new Date().getFullYear(), new Date().getMonth() + 1)
   const found = weeks.find((w) => todayStr >= w.startDate && todayStr <= w.endDate)
   return found?.weekNumber || 1
 })

 const monthOptions = useMemo(() => {
   const fmt = new Intl.DateTimeFormat('id-ID', { month: 'long' })
   return Array.from({ length: 12 }, (_, idx) => ({
     value: String(idx + 1),
     label: `${fmt.format(new Date(selectedYear, idx, 1))} ${selectedYear}`,
   }))
 }, [selectedYear])

 const monthWeekOptions = useMemo(() => (
   getMonthWeeks(selectedYear, selectedMonth)
 ), [selectedYear, selectedMonth])

 const [units, setUnits] = useState([])
 const [classes, setClasses] = useState([])
 const [teacherClasses, setTeacherClasses] = useState([])
 const [selectedUnit, setSelectedUnit] = useState('')
 const [selectedClass, setSelectedClass] = useState(
 defaultClassId && defaultClassId !== 'all' && defaultClassId !== 'semua' ? String(defaultClassId) : ''
 )
 const [selectedStudent, setSelectedStudent] = useState('')

 const initialRecordsRef = useRef(initialRecords)
 useEffect(() => {
 initialRecordsRef.current = initialRecords
 }, [initialRecords])

 useEffect(() => {
 const target = defaultClassId && defaultClassId !== 'all' && defaultClassId !== 'semua' ? String(defaultClassId) : ''
 setSelectedClass((prev) => (prev !== target ? target : prev))
 }, [defaultClassId])

 const [typeFilter, setTypeFilter] = useState('semua')
 const [searchQuery, setSearchQuery] = useState('')
 const debouncedSearch = useDebounce(searchQuery, 350)
  const [perPage, setPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [tableSort, setTableSort] = useState({ key: null, dir: 'desc' })

 const [loading, setLoading] = useState(false)
 const [records, setRecords] = useState([])
 const [error, setError] = useState('')

 // Modals
 const [isPrintModalOpen, setIsPrintModalOpen] = useState(false)
 const [selectedRecordModal, setSelectedRecordModal] = useState(null)
 const [detailWeekOffset, setDetailWeekOffset] = useState(0)
 const [detailFilterMode, setDetailFilterMode] = useState('filtered')
 const [detailStartDate, setDetailStartDate] = useState('')
 const [detailEndDate, setDetailEndDate] = useState('')

 useEffect(() => {
 if (!selectedRecordModal) return
 const anchor = selectedRecordModal.date ? new Date(selectedRecordModal.date) : new Date()
 if (!isNaN(anchor.getTime())) {
 const day = anchor.getDay() || 7
 const mon = new Date(anchor)
 mon.setDate(anchor.getDate() - day + 1)
 const sun = new Date(mon)
 sun.setDate(mon.getDate() + 6)
 const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
 setDetailStartDate(toIso(mon))
 setDetailEndDate(toIso(sun))
 }
 }, [selectedRecordModal])
 const [printTargetRecord, setPrintTargetRecord] = useState(null)
 const [importNotice, setImportNotice] = useState(null)
 const [showImportModal, setShowImportModal] = useState(false)
 const [showExportModal, setShowExportModal] = useState(false)
 const [importFile, setImportFile] = useState(null)
 const [parsedRows, setParsedRows] = useState([])
 const [parseError, setParseError] = useState('')
 const [isDragging, setIsDragging] = useState(false)
 const [isImporting, setIsImporting] = useState(false)
 const importInputRef = useRef(null)

 const handleOpenDetailModal = (record) => {
 setDetailWeekOffset(0)
 setDetailFilterMode('filtered')
 setDetailStartDate(startDate || (periodType === 'harian' ? selectedDate : ''))
 setDetailEndDate(endDate || (periodType === 'harian' ? selectedDate : ''))
 setSelectedRecordModal(record)
 }

 const [reviewingLogId, setReviewingLogId] = useState(null)
 const [murajaahReviewDialog, setMurajaahReviewDialog] = useState(null)

 const handleApproveMurajaah = (logItem) => {
 if (!logItem?.id || reviewingLogId) return
 setMurajaahReviewDialog({
 mode: 'approve',
 log: logItem,
 note: logItem.notes_teacher || '',
 })
 }

 const handleRejectMurajaah = (logItem) => {
 if (!logItem?.id || reviewingLogId) return
 setMurajaahReviewDialog({
 mode: 'reject',
 log: logItem,
 note: 'Mohon diulang kembali murajaahnya di rumah bersama orang tua.',
 })
 }

 const handleConfirmMurajaahReview = async () => {
 if (!murajaahReviewDialog?.log?.id || reviewingLogId) return
 const { mode, log: logItem, note } = murajaahReviewDialog
 setReviewingLogId(logItem.id)
 try {
 if (mode === 'approve') {
 await api.post(`/tahfizh/approve-murajaah/${logItem.id}`, {
 notes_teacher: note?.trim() || undefined,
 })
 } else {
 await api.post(`/tahfizh/reject-murajaah/${logItem.id}`, {
 notes_teacher: note?.trim() || 'Mohon diulang kembali murajaahnya di rumah bersama orang tua.',
 })
 }
 setMurajaahReviewDialog(null)
 await fetchTahfizhReport()
 } catch (err) {
 console.error(`Gagal memproses murajaah (${mode}):`, err)
 } finally {
 setReviewingLogId(null)
 }
 }

 // Card Modal State for Summary Cards click
 const [cardModal, setCardModal] = useState({
 isOpen: false,
 statusKey: 'semua',
 title: '',
 tone: 'emerald',
 searchQuery: '',
 page: 1,
 })

 // Normalize API data structure strictly from database without hardcoded fallbacks
 const normalizeTahfizhRecord = (item) => {
 const rawClassId = String(
 item.school_class?.id ||
 item.student?.kelas_id ||
 item.student?.class_id ||
 item.class_id ||
 item.kelas_id ||
 ''
 )
 const rawClassName =
 item.school_class?.nama_kelas ||
 item.schoolClass?.nama_kelas ||
 item.student?.kelas?.nama_kelas ||
 item.student?.class?.name ||
 item.class_name ||
 item.kelas_name ||
 '-'
 const rawUnitName =
 item.school_class?.unit_pendidikan?.name ||
 item.schoolClass?.unit_pendidikan?.name ||
 item.student?.education_unit?.name ||
 item.student?.educationUnit?.name ||
 item.student?.unit?.name ||
 item.student?.kelas?.unit_pendidikan?.name ||
 item.unit_name ||
 item.education_unit_name ||
 '-'

 const studentName =
 item.student?.nama_lengkap ||
 item.student?.full_name ||
 item.student?.name ||
 item.student_name ||
 '-'

 const studentNis =
 item.student?.nis ||
 item.student?.nisn ||
 item.nis ||
 '-'

 const teacherName =
 item.teacher_name ||
 item.teacher?.user?.name ||
 item.teacher?.full_name ||
 item.teacher?.nama ||
 item.employee?.nama_lengkap ||
 item.teacher_user?.name ||
 item.teacherUser?.name ||
 item.signature_teacher ||
 '-'

 const surahNum =
 item.hafalan_surah_number ??
 item.surah_number ??
 item.metadata?.surah_number ??
 item.surah?.nomor ??
 null

 const surahName =
 item.hafalan_surah_name ||
 item.surah_name ||
 item.metadata?.surah_name ||
 item.surah?.nama_latin ||
 item.surah?.name ||
 (surahNum ? `Surah ke-${surahNum}` : null)

 const ayahStart =
 item.hafalan_ayah_start ??
 item.ayah_start ??
 item.metadata?.ayat_start ??
 item.metadata?.ayah_start ??
 item.ayat_awal ??
 null

 const ayahEnd =
 item.hafalan_ayah_end ??
 item.ayah_end ??
 item.metadata?.ayat_end ??
 item.metadata?.ayah_end ??
 item.ayat_akhir ??
 null

 const calculatedJuz =
 item.calculated_juz ??
 item.metadata?.juz ??
 item.juz ??
 item.hafalan_juz ??
 (surahNum ? getQuranJuz(surahNum, ayahStart || 1) : null)

 const rawType =
 item.setoran_type ||
 item.metadata?.type ||
 item.type ||
 item.jenis_setoran ||
 item.category ||
 (surahNum ? 'Ziyadah' : (Number(item.murajaah_lembar || 0) > 0 || item.murajaah_text ? 'Murajaah' : (item.tilawah_text ? 'Tilawah' : 'Setoran')))
 const type = String(rawType || '').toLowerCase() === 'murojaah' ? 'Murajaah' : (rawType || 'Ziyadah')

 const kelancaran =
 item.kelancaran_label ||
 item.metadata?.kelancaran ||
 item.kelancaran ||
 (item.status ? (item.status === 'lancar' ? 'Lancar' : item.status === 'sangat_lancar' ? 'Sangat Lancar' : item.status === 'belum_lancar' ? 'Belum Lancar' : item.status) : '-')

 const tajwid =
 item.tajwid_label ||
 item.metadata?.tajwid ||
 item.tajwid ||
 '-'

 const makhraj =
 item.makhraj_label ||
 item.metadata?.makhraj ||
 item.makhraj ||
 '-'

 return {
 id: item.id || item.log_id || Math.random(),
 date: item.record_date || item.date || item.created_at?.slice(0, 10) || today(),
 student_id: item.student_id || item.student?.id,
 student_name: studentName,
 nis: studentNis,
 class_id: rawClassId,
 class_name: rawClassName,
 unit_name: rawUnitName,
 unit_id: String(item.student?.unit_id || item.student?.education_unit_id || item.school_class?.unit_pendidikan_id || item.unit_id || ''),
 type,
 juz: calculatedJuz,
 surah_number: surahNum,
 surah_name: surahName,
 ayah_start: ayahStart,
 ayah_end: ayahEnd,
 hafalan_baris: item.hafalan_baris || 0,
 murajaah_text: item.murajaah_text || null,
 murajaah_lembar: item.murajaah_lembar || 0,
 tilawah_text: item.tilawah_text || null,
 tilawah_baris: item.tilawah_baris || 0,
 notes_teacher: item.notes_teacher || null,
 notes_parent: item.notes_parent || null,
 signature_teacher: item.signature_teacher || item.teacher_signature || null,
 signature_parent: item.signature_parent || item.parent_signature || null,
 status: item.status || null,
 murajaah_status: item.murajaah_status || 'none',
 murajaah_required: Boolean(item.murajaah_required),
 metadata: item.metadata || null,
 kelancaran,
 tajwid,
 makhraj,
 teacher_name: teacherName,
 }
 }

 // Fetch Master / Teacher Classes & Units according to 5-tier role hierarchy
 useEffect(() => {
 const fetchMaster = async () => {
 try {
 const [unitRes, kelasRes, classRes] = await Promise.all([
 api.get('/education-units', { params: { per_page: 200 } }).catch(() => ({ data: { data: [] } })),
 api.get('/kelas', { params: { per_page: 500 } }).catch(() => null),
 api.get('/classes', { params: { per_page: 500 } }).catch(() => ({ data: { data: [] } })),
 ])
 const allUnits = unitRes?.data?.data || []
 const kelasList = kelasRes?.data?.data?.data || kelasRes?.data?.data || []
 const classesList = classRes?.data?.data?.data || classRes?.data?.data || []
 const allClasses = Array.isArray(kelasList) && kelasList.length > 0 ? kelasList : (Array.isArray(classesList) ? classesList : [])

 if (isGlobalScope) {
 // 1. Yayasan & Super Admin / Admin: Semua unit dan seluruh kelas
 setUnits(allUnits)
 setClasses(allClasses)
 } else if (isMusyrifRole) {
 // 2. Musyrif / Musyrifah: Hanya unit Ponpes / Pesantren
 const ponpesUnits = allUnits.filter((u) =>
 /ponpes|pesantren|mahad|ma'had/i.test(u.name || '') || /PONPES|MAHAD/i.test(u.code || '')
 )
 const finalUnits = ponpesUnits.length > 0 ? ponpesUnits : allUnits
 setUnits(finalUnits)
 const finalUnitIds = finalUnits.map((u) => String(u.id))
 const ponpesClasses = allClasses.filter((c) => finalUnitIds.includes(String(c.unit_pendidikan_id || c.unit_id || '')))
 setClasses(ponpesClasses.length > 0 ? ponpesClasses : allClasses)
 if (finalUnits.length === 1) {
 setSelectedUnit(String(finalUnits[0].id))
 }
 } else if (isUnitLeader || isTahfizhOrCounselorRole) {
 // 3 & 4. Pimpinan Unit (Kepsek/Waka/Divisi) & Guru Tahfizh / BK / Walas: Seluruh kelas di unit tempat bertugas
 let scopedUnits = allUnits
 if (userAssignedUnitId || userAssignedUnitName) {
 scopedUnits = allUnits.filter((u) =>
 (userAssignedUnitId && String(u.id) === userAssignedUnitId) ||
 (userAssignedUnitName && (
 u.name?.toLowerCase().includes(userAssignedUnitName.toLowerCase()) ||
 userAssignedUnitName.toLowerCase().includes(u.name?.toLowerCase())
 ))
 )
 }
 const finalUnits = scopedUnits.length > 0 ? scopedUnits : allUnits
 setUnits(finalUnits)
 const finalUnitIds = finalUnits.map((u) => String(u.id))
 const scopedClasses = allClasses.filter((c) =>
 finalUnitIds.includes(String(c.unit_pendidikan_id || c.unit_id || c.unit?.id || c.education_unit_id || ''))
 )
 const validClasses = scopedClasses.length > 0 ? scopedClasses : allClasses
 setClasses(validClasses)
 if (defaultClassId && defaultClassId !== 'all' && defaultClassId !== 'semua') {
 setSelectedClass((prev) => (prev !== String(defaultClassId) ? String(defaultClassId) : prev))
 } else if (defaultClassId === 'all' || defaultClassId === 'semua') {
 setSelectedClass((prev) => (prev !== '' ? '' : prev))
 } else if (finalUnits.length === 1 && validClasses.length > 0) {
 setSelectedClass((prev) => (prev !== String(validClasses[0].id) ? String(validClasses[0].id) : prev))
 }
 } else {
 // 5. Guru / Guru Mapel Murni: Hanya kelas & rombel yang diajarnya saja
 const classResTeacher = await api.get('/teacher/classes').catch(() => ({ data: { data: [] } }))
 const tClasses = classResTeacher?.data?.data || []
 setTeacherClasses(tClasses)
 setClasses(tClasses)
 if (defaultClassId && defaultClassId !== 'all' && defaultClassId !== 'semua') {
 setSelectedClass((prev) => (prev !== String(defaultClassId) ? String(defaultClassId) : prev))
 } else {
 setSelectedClass((prev) => (prev !== '' ? '' : prev))
 }
 setUnits(allUnits)
 }
 } catch (err) {
 console.error('Error loading master data:', err)
 }
 }
 fetchMaster()
 }, [isGlobalScope, isMusyrifRole, isUnitLeader, isTahfizhOrCounselorRole, isSubjectTeacherOnly, userAssignedUnitId, userAssignedUnitName])

 // Fetch Data Tahfizh Summary Records strictly from database
 // NOTE: selectedUnit, selectedClass, typeFilter, searchQuery are NOT in API params
 // because filtering is done client-side via filteredRecords useMemo.
 // Only period/date/scope changes trigger a new API call.
 const fetchTahfizhReport = useCallback(async () => {
 setLoading(true)
 setError('')
 try {
 const isAllPeriod = periodType === 'semua' || periodType === 'all'
 const params = {
 period_type: isAllPeriod ? undefined : periodType,
 date: periodType === 'harian' ? selectedDate : undefined,
 start_date: isAllPeriod || periodType === 'harian' ? undefined : (startDate || undefined),
 end_date: isAllPeriod || periodType === 'harian' ? undefined : (endDate || undefined),
 month: undefined,
 year: isAllPeriod ? undefined : undefined,
 unit_id: (!isGlobalScope && userAssignedUnitId) ? userAssignedUnitId : undefined,
 per_page: 500,
 }

 let resReport = await reportService?.tahfizhReport(params).catch(() => null)
 let rawData = resReport?.data || (Array.isArray(resReport) ? resReport : [])

 if ((!rawData || (Array.isArray(rawData) && rawData.length === 0)) && isSubjectTeacherOnly) {
 const teacherRes = await api.get('/teacher/tahfizh', { params: { per_page: 500 } }).catch(() => null)
 if (teacherRes?.data?.data) {
 rawData = Array.isArray(teacherRes.data.data) ? teacherRes.data.data : teacherRes.data.data.data || []
 }
 }

 if ((!rawData || (Array.isArray(rawData) && rawData.length === 0)) && isAllPeriod && Array.isArray(initialRecordsRef.current) && initialRecordsRef.current.length > 0) {
 rawData = initialRecordsRef.current
 }

 const normalizedList = (Array.isArray(rawData) ? rawData : rawData?.data || []).map(normalizeTahfizhRecord)
 setRecords(normalizedList)
 } catch (err) {
 console.error('Error fetching tahfizh report:', err)
 setError('Gagal memuat data rekapan tahfizh dari database.')
 setRecords([])
 } finally {
 setLoading(false)
 }
 }, [periodType, selectedDate, startDate, endDate, selectedMonth, selectedYear, isGlobalScope, userAssignedUnitId, isSubjectTeacherOnly])

 useEffect(() => {
 fetchTahfizhReport()
 }, [fetchTahfizhReport])


 // Turunan Rombel berdasarkan Unit Pendidikan yang dipilih
 const baseClassPool = useMemo(() => (
 isSubjectTeacherOnly ? teacherClasses : classes
 ), [isSubjectTeacherOnly, teacherClasses, classes])

 const filteredClassOptions = useMemo(() => {
 if (!selectedUnit) return baseClassPool
 const unitObj = units.find((u) => String(u.id) === String(selectedUnit))
 const unitNameLower = String(unitObj?.name || '').toLowerCase().trim()
 const matched = baseClassPool.filter((cls) => {
 const clsUnitId = String(cls.unit_pendidikan_id || cls.unit_id || cls.education_unit_id || cls.unit?.id || cls.unit_pendidikan?.id || cls.unitPendidikan?.id || '')
 const clsUnitName = String(cls.unit_name || cls.unit?.name || cls.unit_pendidikan?.name || cls.unitPendidikan?.name || '').toLowerCase().trim()
 if (clsUnitId && clsUnitId === String(selectedUnit)) return true
 if (unitNameLower && clsUnitName && (clsUnitName.includes(unitNameLower) || unitNameLower.includes(clsUnitName))) return true
 return false
 })
 if (matched.length > 0) return matched
 const recordClassIds = new Set(
 records
 .filter((r) => String(r.unit_id || '') === String(selectedUnit) || (unitNameLower && String(r.unit_name || '').toLowerCase().includes(unitNameLower)))
 .map((r) => String(r.class_id || ''))
 .filter(Boolean)
 )
 if (recordClassIds.size > 0) {
 const viaRecords = baseClassPool.filter((cls) => recordClassIds.has(String(cls.id)))
 if (viaRecords.length > 0) return viaRecords
 }
 return []
 }, [baseClassPool, selectedUnit, units, records])

 useEffect(() => {
 if (selectedClass && selectedClass !== 'all' && selectedClass !== 'semua' && filteredClassOptions.length > 0) {
 if (!filteredClassOptions.some((c) => String(c.id) === String(selectedClass))) {
 setSelectedClass('')
 }
 }
 }, [filteredClassOptions, selectedClass])

 // Opsi Santri turunan dari Unit & Rombel terpilih
 const studentFilterOptions = useMemo(() => {
 const selectedClassObj = selectedClass ? baseClassPool.find((c) => String(c.id) === String(selectedClass)) : null
 const selectedClassNameLower = String(selectedClassObj?.name || selectedClassObj?.nama_kelas || '').toLowerCase().trim()
 const unitObj = selectedUnit ? units.find((u) => String(u.id) === String(selectedUnit)) : null
 const unitNameLower = String(unitObj?.name || '').toLowerCase().trim()

 const map = new Map()
 records.forEach((rec) => {
 if (!rec.student_id) return
 if (selectedUnit && isGlobalScope) {
 const matchUnitId = rec.unit_id && String(rec.unit_id) === String(selectedUnit)
 const matchUnitName = unitNameLower && rec.unit_name && rec.unit_name.toLowerCase().includes(unitNameLower)
 if (!matchUnitId && !matchUnitName) return
 }
 if (selectedClass && selectedClass !== 'all' && selectedClass !== 'semua') {
 const matchClassId = rec.class_id && String(rec.class_id) === String(selectedClass)
 const recClassNameLower = String(rec.class_name || '').toLowerCase().trim()
 const matchClassName = selectedClassNameLower && recClassNameLower && (recClassNameLower === selectedClassNameLower || recClassNameLower.includes(selectedClassNameLower))
 if (!matchClassId && !matchClassName) return
 }
 const key = String(rec.student_id)
 if (!map.has(key)) {
 map.set(key, {
 id: key,
 name: rec.student_name || 'Siswa',
 nis: rec.nis || '',
 className: rec.class_name || '',
 })
 }
 })
 return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'id'))
 }, [records, selectedUnit, selectedClass, baseClassPool, units, isGlobalScope])

 useEffect(() => {
 if (selectedStudent && !studentFilterOptions.some((s) => String(s.id) === String(selectedStudent))) {
 setSelectedStudent('')
 }
 }, [studentFilterOptions, selectedStudent])

 // Filtered & Paginated records with STRICT role scoping
 const filteredRecords = useMemo(() => {
 const selectedClassObj = selectedClass ? baseClassPool.find((c) => String(c.id) === String(selectedClass)) : null
 const selectedClassNameLower = String(selectedClassObj?.name || selectedClassObj?.nama_kelas || '').toLowerCase().trim()

 return records.filter((rec) => {
 // 1. Guru Mapel: Hanya kelas & rombel yang diajarnya saja
 if (isSubjectTeacherOnly && teacherClasses.length > 0) {
 const teacherClassIds = teacherClasses.map((c) => String(c.id))
 const teacherClassNames = teacherClasses.map((c) => String(c.name || c.nama_kelas || '').toLowerCase())

 const recordClassId = String(rec.class_id || '')
 const recordClassName = String(rec.class_name || '').toLowerCase()

 const matchId = recordClassId && teacherClassIds.includes(recordClassId)
 const matchName = recordClassName && teacherClassNames.some((n) => n && (recordClassName.includes(n) || n.includes(recordClassName)))

 if (selectedClass && selectedClass !== 'all' && selectedClass !== 'semua') {
 const matchSelectedId = recordClassId && recordClassId === String(selectedClass)
 const matchSelectedName = selectedClassNameLower && recordClassName && (recordClassName.includes(selectedClassNameLower) || selectedClassNameLower.includes(recordClassName))
 if (!matchSelectedId && !matchSelectedName) return false
 } else if (!matchId && !matchName && !embedded) {
 return false
 }
 }

 // 2. Musyrif / Musyrifah: Hanya santri pada unit Ponpes / Pesantren
 if (isMusyrifRole) {
 const unitName = String(rec.unit_name || '').toLowerCase()
 const isPonpesRecord = /ponpes|pesantren|mahad|ma'had/i.test(unitName)
 if (!isPonpesRecord && unitName && unitName !== '-') return false
 }

 // 3 & 4. Pimpinan Unit & Guru Tahfizh / BK / Walas: Seluruh kelas tempat unit pendidikannya
 if (isUnitLeader || isTahfizhOrCounselorRole) {
 const targetUnitId = selectedUnit || userAssignedUnitId
 const unitObj = units.find((u) => String(u.id) === String(targetUnitId))
 const targetUnitName = String(unitObj?.name || userAssignedUnitName || '').toLowerCase().trim()
 const recordUnitId = String(rec.unit_id || '')
 const recordUnitName = String(rec.unit_name || '').toLowerCase().trim()

 const idMatches = targetUnitId && recordUnitId && String(targetUnitId) === recordUnitId
 const nameMatches = targetUnitName && recordUnitName && recordUnitName !== '-' && (recordUnitName.includes(targetUnitName) || targetUnitName.includes(recordUnitName))
 if ((targetUnitId || targetUnitName) && (recordUnitId || (recordUnitName && recordUnitName !== '-'))) {
 if (!idMatches && !nameMatches) return false
 }
 }

 // Filter rombel spesifik jika dipilih
 if (selectedClass && selectedClass !== 'all' && selectedClass !== 'semua') {
 const matchClassId = rec.class_id && String(rec.class_id) === String(selectedClass)
 const recClassNameLower = String(rec.class_name || '').toLowerCase().trim()
 const matchClassName = selectedClassNameLower && recClassNameLower && (recClassNameLower === selectedClassNameLower || recClassNameLower.includes(selectedClassNameLower))
 if (!matchClassId && !matchClassName) return false
 }

 // Filter unit spesifik jika dipilih
 if (selectedUnit && isGlobalScope) {
 const matchId = rec.unit_id && String(rec.unit_id) === String(selectedUnit)
 const unitObj = units.find((u) => String(u.id) === String(selectedUnit))
 const matchName = unitObj && rec.unit_name && rec.unit_name.toLowerCase().includes(unitObj.name.toLowerCase())
 if (!matchId && !matchName) return false
 }

 // Filter periode/tanggal di sisi client agar data di luar rentang tidak pernah bocor
 if (periodType === 'harian' && selectedDate) {
 if (rec.date !== selectedDate) return false
 } else if (periodType !== 'semua' && periodType !== 'all') {
 if (startDate && rec.date && rec.date < startDate) return false
 if (endDate && rec.date && rec.date > endDate) return false
 }

 // Filter santri spesifik (turunan rombel) jika dipilih
 if (selectedStudent && String(rec.student_id) !== String(selectedStudent)) {
 return false
 }

 if (debouncedSearch.trim()) {
 const q = debouncedSearch.toLowerCase()
 const matchName = rec.student_name?.toLowerCase().includes(q)
 const matchNis = String(rec.nis || '').includes(q)
 const matchSurah = rec.surah_name?.toLowerCase().includes(q)
 const matchTeacher = rec.teacher_name?.toLowerCase().includes(q)
 if (!matchName && !matchNis && !matchSurah && !matchTeacher) return false
 }

 if (typeFilter !== 'semua' && rec.type !== typeFilter) {
 return false
 }

 return true
 })
 }, [records, debouncedSearch, typeFilter, periodType, selectedDate, startDate, endDate, isSubjectTeacherOnly, teacherClasses, baseClassPool, isMusyrifRole, isUnitLeader, isTahfizhOrCounselorRole, userAssignedUnitId, userAssignedUnitName, selectedClass, selectedUnit, selectedStudent, isGlobalScope, units, embedded])

 // Gabungkan data per 1 santri jika hanya filter sampai Unit/Rombel (Semua Santri);
 // Jika memilih 1 santri spesifik, tampilkan rincian seluruh setorannya.
 const displayRecords = useMemo(() => {
 if (selectedStudent) return filteredRecords
 const groupedMap = new Map()
 filteredRecords.forEach((rec) => {
 const key = String(rec.student_id || rec.nis || rec.student_name || rec.id)
 if (!groupedMap.has(key)) {
 groupedMap.set(key, {
 ...rec,
 isGroupedStudent: true,
 groupedCount: 1,
 groupedTypes: { [rec.type || 'Ziyadah']: 1 },
 groupedLogs: [rec],
 })
 } else {
 const existing = groupedMap.get(key)
 existing.groupedCount += 1
 const t = rec.type || 'Ziyadah'
 existing.groupedTypes[t] = (existing.groupedTypes[t] || 0) + 1
 existing.groupedLogs.push(rec)
 // Pastikan baris utama memakai log tanggal paling baru
 if (String(rec.date || '') > String(existing.date || '')) {
 const { groupedCount, groupedTypes, groupedLogs } = existing
 groupedMap.set(key, {
 ...rec,
 isGroupedStudent: true,
 groupedCount,
 groupedTypes,
 groupedLogs,
 })
 }
 }
 })
 return Array.from(groupedMap.values())
 }, [filteredRecords, selectedStudent])

 const sortedRecords = useMemo(() => {
 if (!tableSort?.key) return displayRecords
 const dir = tableSort.dir === 'asc' ? 1 : -1
 return [...displayRecords].sort((a, b) => {
 if (tableSort.key === 'date') {
 return String(a.date || '').localeCompare(String(b.date || '')) * dir
 }
 if (tableSort.key === 'student_name') {
 return String(a.student_name || '').localeCompare(String(b.student_name || ''), 'id') * dir
 }
 if (tableSort.key === 'class_name') {
 const uCmp = String(a.unit_name || '').localeCompare(String(b.unit_name || ''), 'id')
 if (uCmp !== 0) return uCmp * dir
 return String(a.class_name || '').localeCompare(String(b.class_name || ''), 'id') * dir
 }
 if (tableSort.key === 'type') {
 return String(a.type || '').localeCompare(String(b.type || ''), 'id') * dir
 }
 if (tableSort.key === 'kelancaran') {
 return String(a.kelancaran || '').localeCompare(String(b.kelancaran || ''), 'id') * dir
 }
 return 0
 })
 }, [displayRecords, tableSort])

 const totalPages = Math.max(1, Math.ceil(sortedRecords.length / perPage))
 const paginatedRecords = useMemo(() => {
 const start = (currentPage - 1) * perPage
 return sortedRecords.slice(start, start + perPage)
 }, [sortedRecords, currentPage, perPage])

 // KPI Metrics Calculation
 const metrics = useMemo(() => {
 const totalCount = filteredRecords.length
 const ziyadahCount = filteredRecords.filter((r) => r.type === 'Ziyadah').length
 const murajaahCount = filteredRecords.filter((r) => r.type === 'Murajaah').length
 const tasmiCount = filteredRecords.filter((r) => r.type === 'Tasmi').length
 const ujianCount = filteredRecords.filter((r) => r.type === 'Ujian').length
 const baseTotal = totalCount > 0 ? totalCount : 1

 return { totalCount, ziyadahCount, murajaahCount, tasmiCount, ujianCount, baseTotal }
 }, [filteredRecords])



 const handlePeriodChange = (type) => {
 setPeriodType(type)
 const todayStr = today()
 if (type === 'semua') {
 setStartDate('')
 setEndDate('')
 } else if (type === 'harian') {
 const targetDate = selectedDate || todayStr
 setSelectedDate(targetDate)
 setStartDate(targetDate)
 setEndDate(targetDate)
 } else if (type === 'mingguan') {
 const weeks = getMonthWeeks(selectedYear, selectedMonth)
 const targetWeek = weeks.find((w) => w.weekNumber === selectedWeekNumber) || weeks.find((w) => todayStr >= w.startDate && todayStr <= w.endDate) || weeks[0]
 if (targetWeek) {
 setSelectedWeekNumber(targetWeek.weekNumber)
 setStartDate(targetWeek.startDate)
 setEndDate(targetWeek.endDate)
 } else {
 const pastWeek = new Date(Date.now() - 6 * 86400000).toISOString().split('T')[0]
 setStartDate(pastWeek)
 setEndDate(todayStr)
 }
 } else if (type === 'bulanan') {
 const pastMonth = new Date(Date.now() - 29 * 86400000).toISOString().split('T')[0]
 setStartDate(pastMonth)
 setEndDate(todayStr)
 }
 setCurrentPage(1)
 }

 const resetFilters = () => {
 handlePeriodChange('mingguan')
 setSelectedDate(today())
 setSelectedMonth(new Date().getMonth() + 1)
 setSelectedYear(new Date().getFullYear())
 setSelectedUnit('')
 setSelectedClass('')
 setSelectedStudent('')
 setTypeFilter('semua')
 setSearchQuery('')
 setCurrentPage(1)
 }

 // Card Modal Handlers
 const openCardModal = (statusKey, label, tone) => {
 setCardModal({
 isOpen: true,
 statusKey,
 title: `Data Setoran Status ${label}`,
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
 let list = filteredRecords
 if (cardModal.statusKey && cardModal.statusKey !== 'semua') {
 list = list.filter((r) => r.type === cardModal.statusKey)
 }
 if (cardModal.searchQuery.trim()) {
 const q = cardModal.searchQuery.toLowerCase().trim()
 list = list.filter((r) => {
 const name = (r.student_name || '').toLowerCase()
 const nis = (r.nis || '').toLowerCase()
 const surah = (r.surah_name || '').toLowerCase()
 return name.includes(q) || nis.includes(q) || surah.includes(q)
 })
 }
 return list
 }, [filteredRecords, cardModal.isOpen, cardModal.statusKey, cardModal.searchQuery])

 const modalTotalPages = Math.max(1, Math.ceil(modalRows.length / MODAL_PAGE_SIZE))
 const paginatedModalRows = useMemo(() => {
 return modalRows.slice((cardModal.page - 1) * MODAL_PAGE_SIZE, cardModal.page * MODAL_PAGE_SIZE)
 }, [modalRows, cardModal.page])

 // Detail Modal Weekly Sheet Calculation matching tab=tahfizh style
 const detailWeekStart = useMemo(() => {
 if (!selectedRecordModal) return new Date()
 const anchorDate = selectedRecordModal.date ? new Date(selectedRecordModal.date) : new Date()
 if (isNaN(anchorDate.getTime())) return new Date()
 const day = anchorDate.getDay() || 7 // 1 (Senin) - 7 (Ahad)
 anchorDate.setHours(12, 0, 0, 0)
 anchorDate.setDate(anchorDate.getDate() - day + 1 + (detailWeekOffset * 7))
 return anchorDate
 }, [selectedRecordModal, detailWeekOffset])

 const detailWeekRows = useMemo(() => {
 if (!selectedRecordModal) return []
 const matchStudentLog = (item) => (
 (selectedRecordModal.student_id && String(item.student_id) === String(selectedRecordModal.student_id)) ||
 (item.student_name && selectedRecordModal.student_name && item.student_name.toLowerCase() === selectedRecordModal.student_name.toLowerCase())
 )
 const studentLogs = records.filter((item) => {
 if (!matchStudentLog(item)) return false
 if (typeFilter !== 'semua' && item.type !== typeFilter) return false
 return true
 })

 const buildRowsForDate = (date) => {
 const dateKey = toIsoDate(date)
 const dayLogs = studentLogs.filter((item) => item.date === dateKey)
 if (dayLogs.length > 0) {
 return dayLogs.map((log) => ({ date, dateKey, log }))
 }
 if (selectedRecordModal.date === dateKey && (typeFilter === 'semua' || selectedRecordModal.type === typeFilter)) {
 return [{ date, dateKey, log: selectedRecordModal }]
 }
 return [{ date, dateKey, log: null }]
 }

 if (detailFilterMode === 'filtered') {
 const matched = filteredRecords
 .filter((item) => matchStudentLog(item))
 .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
 if (matched.length === 0 && selectedRecordModal) {
 const d = selectedRecordModal.date ? new Date(`${selectedRecordModal.date}T12:00:00`) : new Date()
 return [{ date: isNaN(d.getTime()) ? new Date() : d, dateKey: selectedRecordModal.date || today(), log: selectedRecordModal }]
 }
 return matched.map((log) => {
 const d = log.date ? new Date(`${log.date}T12:00:00`) : new Date()
 return { date: isNaN(d.getTime()) ? new Date() : d, dateKey: log.date || today(), log }
 })
 }

 if (detailFilterMode === 'all') {
 const sortedStudentLogs = [...studentLogs].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
 if (sortedStudentLogs.length === 0 && selectedRecordModal) {
 const d = selectedRecordModal.date ? new Date(`${selectedRecordModal.date}T12:00:00`) : new Date()
 return [{ date: isNaN(d.getTime()) ? new Date() : d, dateKey: selectedRecordModal.date || today(), log: selectedRecordModal }]
 }
 return sortedStudentLogs.map((log) => {
 const d = log.date ? new Date(`${log.date}T12:00:00`) : new Date()
 return { date: isNaN(d.getTime()) ? new Date() : d, dateKey: log.date || today(), log }
 })
 }

 if (detailFilterMode === 'range' && detailStartDate && detailEndDate) {
 const start = new Date(`${detailStartDate}T12:00:00`)
 const end = new Date(`${detailEndDate}T12:00:00`)
 if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && start <= end) {
 const diffDays = Math.min(62, Math.floor((end - start) / 86400000) + 1)
 const rows = []
 for (let index = 0; index < diffDays; index += 1) {
 const d = new Date(start)
 d.setDate(d.getDate() + index)
 rows.push(...buildRowsForDate(d))
 }
 return rows
 }
 }

 const weeklyRows = []
 for (let index = 0; index < 7; index += 1) {
 const date = new Date(detailWeekStart)
 date.setDate(date.getDate() + index)
 weeklyRows.push(...buildRowsForDate(date))
 }
 return weeklyRows
 }, [detailWeekStart, selectedRecordModal, records, filteredRecords, detailFilterMode, detailStartDate, detailEndDate, typeFilter])

 // Export & Print Handlers
 const handleExportCSV = () => {
 const filename = `Rekapan_Tahfizh_${periodType}_${today()}.csv`
 const csvHeader = ['#', 'Tanggal', 'Nama Siswa', 'NIS', 'Unit / Rombel', 'Jenis Setoran', 'Capaian Hafalan', 'Kelancaran', 'Tajwid', 'Makhraj', 'Pengajar']
 const csvRows = filteredRecords.map((r, i) => {
 let capaian = '-'
 if (r.surah_name && r.ayah_start) {
 capaian = `${r.juz ? `Juz ${r.juz} • ` : ''}${r.surah_name} (${r.ayah_start}-${r.ayah_end || r.ayah_start})`
 } else if (r.murajaah_text) {
 capaian = `${r.murajaah_text}${r.murajaah_lembar > 0 ? ` (${r.murajaah_lembar} Lembar)` : ''}`
 } else if (r.tilawah_text) {
 capaian = `${r.tilawah_text}${r.tilawah_baris > 0 ? ` (${r.tilawah_baris} Baris)` : ''}`
 }

 return [
 i + 1,
 r.date,
 r.student_name,
 r.nis || '-',
 `${r.class_name || '-'} (${r.unit_name || '-'})`,
 r.type,
 capaian,
 r.kelancaran || '-',
 r.tajwid || '-',
 r.makhraj || '-',
 r.teacher_name || '-',
 ]
 })

 const csvContent = [csvHeader, ...csvRows]
 .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
 .join('\n')

 const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
 const link = document.createElement('a')
 link.href = URL.createObjectURL(blob)
 link.download = filename
 link.click()
 URL.revokeObjectURL(link.href)
 }

 // ── Import Modal Helpers (§6) ────────────────────────────────────────────
 const IMPORT_COLUMNS = ['Tanggal', 'Nama Siswa', 'NIS', 'Jenis Setoran', 'Surah', 'Ayat Awal', 'Ayat Akhir', 'Kelancaran']

 const handleDownloadTemplate = () => {
 const sample = ['2026-09-21', 'Ahmad Fauzi', '12345', 'Ziyadah', 'An-Naba', '1', '10', 'Mumtaz']
 const csv = [IMPORT_COLUMNS.join(','), sample.map((v) => `"${v}"`).join(',')].join('\n')
 const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8;' })
 const a = document.createElement('a')
 a.href = URL.createObjectURL(blob)
 a.download = 'Template_Import_Tahfizh.csv'
 a.click()
 URL.revokeObjectURL(a.href)
 }

 const parseImportFile = (file) => {
 if (!file) return
 setImportFile(file)
 setParseError('')
 setParsedRows([])
 const name = file.name.toLowerCase()
 try {
 if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
 const reader = new FileReader()
 reader.onload = (e) => {
 try {
 const wb = XLSX.read(e.target.result, { type: 'array' })
 const ws = wb.Sheets[wb.SheetNames[0]]
 const json = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
 const body = json.slice(1).filter((r) => r.some((c) => String(c).trim() !== ''))
 setParsedRows(body.map((r) => ({
 tanggal: r[0] || '-', nama: r[1] || '-', nis: r[2] || '-',
 jenis: r[3] || '-', surah: r[4] || '-', status: r[1] ? 'Valid' : 'Tidak valid',
 })))
 if (!body.length) setParseError('Berkas tidak berisi baris data.')
 } catch {
 setParseError('Gagal membaca berkas Excel.')
 }
 }
 reader.readAsArrayBuffer(file)
 return
 }
 const reader = new FileReader()
 reader.onload = (e) => {
 const lines = String(e.target.result || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
 if (lines.length <= 1) {
 setParseError('Berkas CSV tidak berisi baris data.')
 return
 }
 setParsedRows(lines.slice(1).map((line) => {
 const cols = line.split(/[,;]/).map((c) => c.replace(/^"|"$/g, '').trim())
 return {
 tanggal: cols[0] || '-', nama: cols[1] || '-', nis: cols[2] || '-',
 jenis: cols[3] || '-', surah: cols[4] || '-', status: cols[1] ? 'Valid' : 'Tidak valid',
 }
 }))
 }
 reader.readAsText(file)
 } catch {
 setParseError('Gagal membaca berkas.')
 }
 }

 const closeImportModal = () => {
 setShowImportModal(false)
 setImportFile(null)
 setParsedRows([])
 setParseError('')
 setIsDragging(false)
 }

 const handleSubmitImport = () => {
 if (!importFile || parsedRows.length === 0) return
 setIsImporting(true)
 setTimeout(() => {
 setIsImporting(false)
 setImportNotice({
 filename: importFile.name,
 size: `${(importFile.size / 1024).toFixed(1)} KB`,
 time: new Date().toLocaleTimeString('id-ID'),
 rows: parsedRows.length,
 })
 closeImportModal()
 }, 600)
 }

 // ── Export Helpers (§F) ───────────────────────────────────────────────────
 const buildExportRows = () =>
 filteredRecords.map((r, i) => {
 let capaian = '-'
 if (r.surah_name && r.ayah_start) {
 capaian = `${r.juz ? `Juz ${r.juz} • ` : ''}${r.surah_name} (${r.ayah_start}-${r.ayah_end || r.ayah_start})`
 } else if (r.murajaah_text) {
 capaian = `${r.murajaah_text}${r.murajaah_lembar > 0 ? ` (${r.murajaah_lembar} Lembar)` : ''}`
 } else if (r.tilawah_text) {
 capaian = `${r.tilawah_text}${r.tilawah_baris > 0 ? ` (${r.tilawah_baris} Baris)` : ''}`
 }
 return [
 i + 1, r.date, r.student_name, r.nis || '-',
 `${r.class_name || '-'} (${r.unit_name || '-'})`, r.type, capaian,
 r.kelancaran || '-', r.teacher_name || '-',
 ]
 })

 const handleExportExcel = () => {
 const headers = ['#', 'Tanggal', 'Nama Siswa', 'NIS', 'Kelas/Unit', 'Jenis', 'Capaian', 'Kelancaran', 'Pengajar']
 const ws = XLSX.utils.aoa_to_sheet([headers, ...buildExportRows()])
 const wb = XLSX.utils.book_new()
 XLSX.utils.book_append_sheet(wb, ws, 'Rekapan Tahfizh')
 XLSX.writeFile(wb, `Rekapan_Tahfizh_${today()}.xlsx`)
 setShowExportModal(false)
 }

 const handleImportData = () => {
 closeImportModal()
 setShowImportModal(true)
 }

 const handlePrintClean = () => {
 setIsPrintModalOpen(false)
 const listToPrint = printTargetRecord ? [printTargetRecord] : filteredRecords
 printCleanTable({
 title: 'Laporan Rekapan Setoran Tahfizh Al-Qur\'an',
 subtitle: `Periode: ${periodType.toUpperCase()} — Total Data: ${listToPrint.length} Rekaman`,
 headers: ['#', 'Tanggal', 'Siswa', 'NIS', 'Rombel/Unit', 'Jenis', 'Capaian Hafalan', 'Kelancaran', 'Pengajar'],
 rows: listToPrint.map((r, i) => {
 let capaian = '-'
 if (r.surah_name && r.ayah_start) {
 capaian = `${r.juz ? `Juz ${r.juz} • ` : ''}${r.surah_name} (${r.ayah_start}-${r.ayah_end || r.ayah_start})`
 } else if (r.murajaah_text) {
 capaian = `${r.murajaah_text}${r.murajaah_lembar > 0 ? ` (${r.murajaah_lembar} Lembar)` : ''}`
 } else if (r.tilawah_text) {
 capaian = `${r.tilawah_text}${r.tilawah_baris > 0 ? ` (${r.tilawah_baris} Baris)` : ''}`
 }

 return [
 i + 1,
 r.date,
 r.student_name,
 r.nis || '-',
 `${r.class_name || '-'} (${r.unit_name || '-'})`,
 r.type,
 capaian,
 r.kelancaran || '-',
 r.teacher_name || '-',
 ]
 }),
 })
 }

 const handleDownloadPDF = () => {
 setIsPrintModalOpen(false)
 const listToPrint = printTargetRecord ? [printTargetRecord] : filteredRecords
 downloadPdfTable({
 title: 'Laporan Rekapan Setoran Tahfizh Al-Qur\'an',
 subtitle: `Periode: ${periodType.toUpperCase()}`,
 headers: ['#', 'Tanggal', 'Siswa', 'NIS', 'Rombel/Unit', 'Jenis', 'Capaian Hafalan', 'Kelancaran', 'Pengajar'],
 rows: listToPrint.map((r, i) => {
 let capaian = '-'
 if (r.surah_name && r.ayah_start) {
 capaian = `${r.juz ? `Juz ${r.juz} • ` : ''}${r.surah_name} (${r.ayah_start}-${r.ayah_end || r.ayah_start})`
 } else if (r.murajaah_text) {
 capaian = `${r.murajaah_text}${r.murajaah_lembar > 0 ? ` (${r.murajaah_lembar} Lembar)` : ''}`
 } else if (r.tilawah_text) {
 capaian = `${r.tilawah_text}${r.tilawah_baris > 0 ? ` (${r.tilawah_baris} Baris)` : ''}`
 }

 return [
 i + 1,
 r.date,
 r.student_name,
 r.nis || '-',
 `${r.class_name || '-'} (${r.unit_name || '-'})`,
 r.type,
 capaian,
 r.kelancaran || '-',
 r.teacher_name || '-',
 ]
 }),
 filename: `Rekapan_Tahfizh_${today()}.pdf`,
 })
 }

 const activeScopeBadge = useMemo(() => {
 const resolvedUnitName = units.find((u) => String(u.id) === String(selectedUnit))?.name || userAssignedUnitName
 if (isGlobalScope) {
 return {
 label: 'Scope Yayasan & Super Admin: Seluruh Unit Pendidikan',
 color: 'border-emerald-200/80 dark:border-emerald-800/60 bg-purple-50 text-purple-900 dark:border-emerald-800/60 dark:bg-purple-950/40 dark:text-purple-300',
 icon: Sparkles,
 }
 }
 if (isMusyrifRole) {
 return {
 label: `Scope Musyrif Asrama: Unit Ponpes / Pesantren ${resolvedUnitName ? `(${resolvedUnitName})` : ''}`,
 color: 'border-emerald-200/80 dark:border-emerald-800/60 bg-amber-50 text-amber-900 dark:border-emerald-800/60 dark:bg-amber-950/40 dark:text-amber-300',
 icon: UserCheck,
 }
 }
 if (isUnitLeader) {
 return {
 label: `Scope Pimpinan Unit: Seluruh Kelas di ${resolvedUnitName || 'Unit Pimpinan'}`,
 color: 'border-emerald-200/80 dark:border-emerald-800/60 bg-sky-50 text-sky-900 dark:border-emerald-800/60 dark:bg-sky-950/40 dark:text-sky-300',
 icon: UserCheck,
 }
 }
 if (isTahfizhOrCounselorRole) {
 return {
 label: `Scope Guru Tahfizh / BK / Walas: Seluruh Kelas Tahfizh di ${resolvedUnitName || 'Unit Binaan'}`,
 color: 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
 icon: UserCheck,
 }
 }
 return {
 label: `Scope Guru Mapel: Rombel Binaan (${teacherClasses.map((c) => c.name || c.nama_kelas).join(', ') || 'Kelas Mengajar'})`,
 color: 'border-emerald-200/80 dark:border-emerald-800/60 bg-teal-50 text-teal-800 dark:border-emerald-800/60 dark:bg-teal-950/40 dark:text-teal-300',
 icon: UserCheck,
 }
 }, [isGlobalScope, isMusyrifRole, isUnitLeader, isTahfizhOrCounselorRole, selectedUnit, userAssignedUnitName, teacherClasses, units])

 if (loading && !embedded) {
 return (
 <PageContainer className="space-y-6 pb-12">
 <AppSkeleton rows={8} />
 </PageContainer>
 )
 }

 if (error && !embedded) {
 return (
 <PageContainer className="space-y-6 pb-12">
 <MasterErrorState message={error} onRetry={fetchTahfizhReport} />
 </PageContainer>
 )
 }

 const ContainerComponent = embedded ? EmbeddedWrapper : MasterDataPage

 return (
 <ContainerComponent className="tahfizh-recap-page space-y-6" hideBreadcrumb>
 {/* 🧭 SCOPE BADGE & BREADCRUMB HEADER */}
 {!embedded && (
 <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
 <AppBreadcrumb
 items={[
 { label: 'Dashboard', href: '/dashboard' },
 { label: 'Tahfizh & Murajaah', href: '/dashboard/tahfizh' },
 { label: 'Laporan Rekapan Tahfizh' },
 ]}
 />

 <div className={`flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-bold self-start sm:self-auto ${activeScopeBadge.color}`}>
 <activeScopeBadge.icon className="h-4 w-4 shrink-0" />
 <span>{activeScopeBadge.label}</span>
 </div>
 </div>
 )}

 {/* MODERN HERO CARD HEADER (§B — tampil di halaman mandiri, sembunyi di embed kecuali diminta) */}
        {(!embedded || showHero) && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mb-5 print:hidden">
            <HeroUiHeader
              title="Laporan Rekapan Setoran Tahfizh Al-Qur'an"
              subtitle="Pusat rekapitulasi capaian hafalan santri: Ziyadah, Murajaah, Tasmi' sekali duduk, dan Ujian kelulusan per Juz."
              badge="Laporan Rekapan Tahfizh"
              icon={BookOpenCheck}
              actions={
                <button
                  type="button"
                  onClick={fetchTahfizhReport}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-200 hover:bg-slate-300 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 ${loading ? "animate-spin" : ""}`} />
                  <span>{loading ? "Memuat..." : "Segarkan Data"}</span>
                </button>
              }
            />
          </motion.div>
        )}

        {/* 🧭 CARD TAHFIZH SUB-NAV (Positioned directly above Data Rekapan Tahfizh Santri Card) */}
 {!embedded && <TahfizhSubNav />}

 {/* 📊 MASTER KPI STATS GRID — 5 Cards (Total + 4 Jenis Setoran) */}
 <motion.div variants={itemVariants} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
 <ModernKpiCard
 icon={BookOpen}
 label="Total Setoran"
 value={metrics.totalCount}
 subtext="Sesuai data log rekapan"
 tag="Log"
 tone="blue"
 />
 <ModernKpiCard
 icon={BookMarked}
 label="Setoran Ziyadah"
 value={metrics.ziyadahCount}
 subtext={metrics.totalCount > 0 ? `${metrics.ziyadahCount} dari ${metrics.totalCount} setoran` : 'Belum ada setoran'}
 tag={metrics.totalCount > 0 ? `${((metrics.ziyadahCount / metrics.totalCount) * 100).toFixed(1)}%` : '—'}
 tone="emerald"
 onClick={() => openCardModal('Ziyadah', 'Setoran Ziyadah', 'emerald')}
 />
 <ModernKpiCard
 icon={CheckCircle2}
 label="Setoran Murajaah"
 value={metrics.murajaahCount}
 subtext={metrics.totalCount > 0 ? `${metrics.murajaahCount} dari ${metrics.totalCount} setoran` : 'Belum ada setoran'}
 tag={metrics.totalCount > 0 ? `${((metrics.murajaahCount / metrics.totalCount) * 100).toFixed(1)}%` : '—'}
 tone="violet"
 onClick={() => openCardModal('Murajaah', 'Setoran Murajaah', 'violet')}
 />
 <ModernKpiCard
 icon={Sparkles}
 label="Tasmi' (Ujian Duduk)"
 value={metrics.tasmiCount}
 subtext={metrics.totalCount > 0 ? `${metrics.tasmiCount} dari ${metrics.totalCount} setoran` : 'Belum ada setoran'}
 tag={metrics.totalCount > 0 ? `${((metrics.tasmiCount / metrics.totalCount) * 100).toFixed(1)}%` : '—'}
 tone="sky"
 onClick={() => openCardModal('Tasmi', "Tasmi' (Ujian Duduk)", 'sky')}
 />
 <ModernKpiCard
 icon={GraduationCap}
 label="Ujian Capaian Juz"
 value={metrics.ujianCount}
 subtext={metrics.totalCount > 0 ? `${metrics.ujianCount} dari ${metrics.totalCount} setoran` : 'Belum ada setoran'}
 tag={metrics.totalCount > 0 ? `${((metrics.ujianCount / metrics.totalCount) * 100).toFixed(1)}%` : '—'}
 tone="rose"
 onClick={() => openCardModal('Ujian', 'Ujian Capaian Juz', 'rose')}
 />
 </motion.div>


 {/* 🟢 APP DATA TABLE (Data Rekapan Tahfizh Santri) */}
 <motion.div variants={itemVariants} initial="hidden" animate="visible" className="relative z-10 space-y-3">
 {importNotice && (
 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-sky-50/90 p-4 dark:bg-sky-950/40 flex items-start justify-between gap-3 animate-in fade-in duration-200">
 <div className="flex items-start gap-3">
 <div className="p-2 rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200 shrink-0">
 <Upload className="h-5 w-5" />
 </div>
 <div>
 <h4 className="text-xs font-bold text-sky-950 dark:text-sky-200">Berkas Terpilih: {importNotice.filename} ({importNotice.size})</h4>
 <p className="text-xs text-sky-800 dark:text-sky-300 mt-0.5">
 Format dokumen tervalidasi. Seluruh baris data setoran disinkronkan langsung ke tabel database SIM Terpadu berdasarkan NISN/NIS santri.
 </p>
 </div>
 </div>
 <button
 type="button"
 onClick={() => setImportNotice(null)}
 className="text-xs font-bold text-sky-600 hover:text-sky-800 dark:text-sky-400 p-1"
 >
 ✕
 </button>
 </div>
 )}

 <AppDataTable
 id="tahfizh-recap-table"
 title="Data Rekapan Tahfizh Santri"
 countLabel={`${sortedRecords.length} ${selectedStudent ? 'Setoran' : 'Santri'}`}
 description="Daftar rekapitulasi setoran hafalan Ziyadah, Murajaah, Tasmi', dan Ujian Tahfizh per periode"
 icon={BookOpenCheck}
 actions={
 <PageToolbarActions
 onPrint={() => {
 setPrintTargetRecord(null)
 setIsPrintModalOpen(true)
 }}
 printLabel="Cetak Data"
 onImport={handleImportData}
 importLabel="Import Data (Excel/CSV)"
 onExport={handleExportCSV}
 exportLabel="Export Data CSV"
 />
 }
 search={searchQuery}
 onSearchChange={(val) => {
 setSearchQuery(val)
 setCurrentPage(1)
 }}
 searchPlaceholder="Cari santri, NIS, surah, atau pengajar..."
 hasActiveFilters={Boolean(
 searchQuery ||
 startDate ||
 endDate ||
 selectedUnit ||
 selectedClass ||
 selectedStudent ||
 typeFilter !== 'semua' ||
 tableSort?.key ||
 perPage !== 10
 )}
 onResetFilters={() => {
 resetFilters()
 setTableSort({ key: null, dir: 'desc' })
 }}
 emptyTitle="Tidak ada data Rekapan Tahfizh"
 emptyDescription="Belum ada data setoran Tahfizh yang tercatat pada periode ini."
 filteredEmptyTitle="Tidak ada data Rekapan Tahfizh yang sesuai filter"
 filteredEmptyDescription="Coba ubah periode, unit pendidikan, rombel, jenis setoran, atau kata kunci pencarian."
 filters={
 <div className="space-y-3 w-full">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
 <div className="flex items-center gap-1.5">
 <Filter className="h-3.5 w-3.5 text-[#059669] dark:text-emerald-400" />
 <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
 Periode &amp; Filter Data Tahfizh
 </span>
 </div>
 <AppTabs
 size="sm"
 tabs={[
 { id: 'semua', label: 'Semua' },
 { id: 'harian', label: 'Harian' },
 { id: 'mingguan', label: 'Mingguan' },
 { id: 'bulanan', label: 'Bulanan' },
 { id: 'kustom', label: 'Kustom' },
 ]}
 activeTab={periodType === 'all' ? 'semua' : periodType}
 onChange={(val) => {
 if (val === 'kustom') setPeriodType('kustom')
 else handlePeriodChange(val)
 }}
 ariaLabel="Periode laporan"
 />
 </div>

 {/* Baris 1: Kontrol Periode Dinamis (Semua / Harian / Mingguan / Bulanan / Kustom), Unit Pendidikan, Rombel */}
 <div className={cn(
 'grid grid-cols-1 sm:grid-cols-2 gap-3 items-end w-full',
 periodType === 'semua' || periodType === 'all'
 ? 'lg:grid-cols-2'
 : periodType === 'harian'
 ? 'lg:grid-cols-3'
 : 'lg:grid-cols-4'
 )}>
 {periodType === 'harian' && (
 <div>
 <label htmlFor="rekapan-harian" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Pilih Tanggal
 </label>
 <DatePicker
 id="rekapan-harian"
 value={selectedDate}
 onChange={(e) => {
 const val = e?.target?.value ?? e ?? ''
 setSelectedDate(val)
 setStartDate(val)
 setEndDate(val)
 setCurrentPage(1)
 }}
 className="w-full"
 inputClassName="h-10 text-xs font-bold"
 placeholder="Pilih tanggal..."
 />
 </div>
 )}

 {periodType === 'mingguan' && (
 <>
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Bulan
 </label>
 <HeroUiFilterSelect
 value={String(selectedMonth)}
 onChange={(val) => {
 const nextMonth = Number(val)
 setSelectedMonth(nextMonth)
 const weeks = getMonthWeeks(selectedYear, nextMonth)
 const targetWeek = weeks.find((w) => w.weekNumber === selectedWeekNumber) || weeks[0]
 if (targetWeek) {
 setSelectedWeekNumber(targetWeek.weekNumber)
 setStartDate(targetWeek.startDate)
 setEndDate(targetWeek.endDate)
 }
 setCurrentPage(1)
 }}
 options={monthOptions}
 placeholder="Pilih Bulan"
 icon={CalendarDays}
 ariaLabel="Pilih bulan mingguan"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[180px]"
 />
 </div>
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Minggu Ke-
 </label>
 <HeroUiFilterSelect
 value={String(selectedWeekNumber)}
 onChange={(val) => {
 const wkNum = Number(val)
 setSelectedWeekNumber(wkNum)
 const targetWeek = monthWeekOptions.find((w) => w.weekNumber === wkNum)
 if (targetWeek) {
 setStartDate(targetWeek.startDate)
 setEndDate(targetWeek.endDate)
 }
 setCurrentPage(1)
 }}
 options={monthWeekOptions.map((w) => ({
 value: String(w.weekNumber),
 label: w.label,
 }))}
 placeholder="Pilih Minggu"
 icon={CalendarDays}
 ariaLabel="Pilih minggu ke"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[230px]"
 />
 </div>
 </>
 )}

 {(periodType === 'bulanan' || periodType === 'kustom') && (
 <>
 <div>
 <label htmlFor="rekapan-dari" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Dari Tanggal {periodType === 'bulanan' ? '(Min 7 – Maks 30 Hari)' : ''}
 </label>
 <DatePicker
 id="rekapan-dari"
 value={startDate}
 onChange={(e) => {
 const val = e?.target?.value ?? e ?? ''
 if (periodType === 'bulanan') {
 const { start, end } = clampMonthlyRange(val, endDate || val, 'start')
 setStartDate(start)
 setEndDate(end)
 } else {
 setStartDate(val)
 setPeriodType('kustom')
 }
 setCurrentPage(1)
 }}
 className="w-full"
 inputClassName="h-10 text-xs font-bold"
 placeholder="Dari tanggal..."
 />
 </div>
 <div>
 <label htmlFor="rekapan-sampai" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Sampai Tanggal
 </label>
 <DatePicker
 id="rekapan-sampai"
 value={endDate}
 onChange={(e) => {
 const val = e?.target?.value ?? e ?? ''
 if (periodType === 'bulanan') {
 const { start, end } = clampMonthlyRange(startDate || val, val, 'end')
 setStartDate(start)
 setEndDate(end)
 } else {
 setEndDate(val)
 setPeriodType('kustom')
 }
 setCurrentPage(1)
 }}
 className="w-full"
 inputClassName="h-10 text-xs font-bold"
 placeholder="Sampai tanggal..."
 />
 </div>
 </>
 )}
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Unit Pendidikan
 </label>
 <HeroUiFilterSelect
 value={selectedUnit}
 disabled={!isGlobalScope && units.length <= 1}
 onChange={(val) => {
 setSelectedUnit(val)
 setSelectedClass('')
 setSelectedStudent('')
 setCurrentPage(1)
 }}
 options={[
 ...((isGlobalScope || units.length > 1) ? [{ value: '', label: `Semua Unit ${isMusyrifRole ? 'Ponpes' : ''}`.trim() }] : []),
 ...units.map((unit) => ({ value: String(unit.id), label: unit.name })),
 ]}
 placeholder={`Semua Unit ${isMusyrifRole ? 'Ponpes' : ''}`.trim()}
 icon={Building2}
 searchable={units.length > 5}
 ariaLabel="Unit pendidikan"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[200px]"
 />
 </div>
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Rombel {selectedUnit ? `(${filteredClassOptions.length})` : ''}
 </label>
 <HeroUiFilterSelect
 value={selectedClass}
 onChange={(val) => {
 setSelectedClass(val)
 setSelectedStudent('')
 setCurrentPage(1)
 }}
 options={[
 { value: '', label: isSubjectTeacherOnly ? 'Semua Rombel Binaan' : 'Semua Rombel' },
 ...filteredClassOptions.map((cls) => ({
 value: String(cls.id),
 label: cls.name || cls.nama_kelas,
 })),
 ]}
 placeholder={isSubjectTeacherOnly ? 'Semua Rombel Binaan' : 'Semua Rombel'}
 icon={Users}
 searchable={filteredClassOptions.length > 5}
 ariaLabel="Rombel kelas"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[200px]"
 />
 </div>
 </div>

 {/* Baris 2: Santri (Turunan Rombel), Jenis Setoran, Data Per Halaman, Reset */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end w-full">
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Santri {studentFilterOptions.length > 0 ? `(${studentFilterOptions.length})` : ''}
 </label>
 <HeroUiFilterSelect
 value={selectedStudent}
 onChange={(val) => {
 setSelectedStudent(val)
 setCurrentPage(1)
 }}
 options={[
 { value: '', label: 'Semua Santri (Gabung/Anak)' },
 ...studentFilterOptions.map((s) => ({
 value: String(s.id),
 label: `${s.name}${s.nis ? ` · ${s.nis}` : ''}`,
 })),
 ]}
 placeholder="Semua Santri (Gabung/Anak)"
 icon={Users}
 searchable={studentFilterOptions.length > 5}
 ariaLabel="Filter santri"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[220px]"
 />
 </div>
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Jenis Setoran
 </label>
 <HeroUiFilterSelect
 value={typeFilter}
 onChange={(val) => {
 setTypeFilter(val)
 setCurrentPage(1)
 }}
 options={[
 { value: 'semua', label: 'Semua Jenis' },
 { value: 'Ziyadah', label: 'Ziyadah' },
 { value: 'Murajaah', label: 'Murajaah' },
 { value: 'Tasmi', label: "Tasmi'" },
 { value: 'Ujian', label: 'Ujian' },
 ]}
 placeholder="Semua Jenis"
 icon={BookOpen}
 ariaLabel="Jenis setoran"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[160px]"
 />
 </div>
 <div>
 <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
 Data Per Halaman
 </label>
 <HeroUiFilterSelect
 value={perPage}
 onChange={(val) => {
 setPerPage(Number(val))
 setCurrentPage(1)
 }}
 options={[
 { value: 10, label: '10 data per halaman' },
 { value: 20, label: '20 data per halaman' },
 { value: 50, label: '50 data per halaman' },
 { value: 100, label: '100 data per halaman' },
 ]}
 placeholder="10 data per halaman"
 icon={Layers}
 ariaLabel="Tampilkan per halaman"
 size="lg"
 className="!w-full !block"
 popoverWidth="min-w-[160px]"
 />
 </div>
 <div>
 <button
 type="button"
 onClick={() => {
 resetFilters()
 setTableSort({ key: null, dir: 'desc' })
 }}
 title="Reset Semua Filter"
 className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl border-2 border-emerald-300 bg-emerald-100 hover:bg-emerald-200 px-3.5 text-xs font-extrabold text-emerald-900 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/80 dark:text-emerald-200 transition-all active:scale-95 cursor-pointer shadow-xs"
 >
 <RotateCcw className="h-3.5 w-3.5 shrink-0" />
 <span>Atur Ulang Filter</span>
 </button>
 </div>
 </div>
 </div>
 }
 data={paginatedRecords}
 keyField="id"
 isLoading={loading}
 serverControlled
 sortKey={tableSort.key}
 sortDir={tableSort.dir}
 onSortChange={(key, dir) => {
 setTableSort({ key, dir })
 setCurrentPage(1)
 }}
 onView={(row) => handleOpenDetailModal(row)}
 extraItems={(row) => {
 const pendingTarget = findPendingApprovalLog(row)
 const items = [
 {
 label: 'Cetak Rincian',
 icon: Printer,
 onClick: () => {
 setPrintTargetRecord(row)
 setIsPrintModalOpen(true)
 },
 },
 ]
 if (pendingTarget?.id) {
 items.unshift(
 {
 label: reviewingLogId === pendingTarget.id ? 'Memproses...' : 'Setujui Murajaah',
 icon: CheckCircle2,
 disabled: reviewingLogId === pendingTarget.id,
 onClick: () => handleApproveMurajaah(pendingTarget),
 },
 {
 label: 'Minta Ulang Murajaah',
 icon: RotateCcw,
 disabled: reviewingLogId === pendingTarget.id,
 onClick: () => handleRejectMurajaah(pendingTarget),
 }
 )
 }
 return items
 }}
 page={currentPage}
 totalPages={totalPages}
 totalItems={sortedRecords.length}
 itemsPerPage={perPage}
 onPageChange={(p) => setCurrentPage(p)}
 showPagination={sortedRecords.length > 0}
 columns={[
 {
 key: 'date',
 label: 'Tanggal',
 sortable: true,
 className: 'whitespace-nowrap font-mono font-semibold text-slate-600 dark:text-slate-300',
 render: (row) => row.date || '-',
 },
 {
 key: 'student_name',
 label: 'Santri',
 sortable: true,
 render: (row) => {
 const studentName = row.student_name || 'Siswa'
 const studentNis = row.nis || '-'
 return (
 <HoverCard>
 <HoverCardTrigger
 onClick={(e) => {
 e.preventDefault()
 e.stopPropagation()
 handleOpenDetailModal(row)
 }}
 className="cursor-pointer inline-block max-w-full"
 title={studentName}
 >
 <div className="flex items-center gap-2.5">
 <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
 {studentName.split(' ').map((part) => part[0]).slice(0, 2).join('')}
 </span>
 <div className="min-w-0">
 <p className="font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-2">
 {studentName}
 </p>
 <p className="text-[10px] text-slate-400 font-mono line-clamp-1 mt-0.5">NIS: {studentNis}</p>
 </div>
 </div>
 </HoverCardTrigger>
 <HoverCardContent className="w-72 p-0 overflow-hidden border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] shadow-xl rounded-2xl z-50">
 <div className="relative h-20 w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-3.5 flex items-center justify-between">
 <div>
 <span className="text-[9px] font-bold uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full">
 {row.class_name || 'Rombel'}
 </span>
 <h4 className="text-sm font-extrabold mt-1 text-white leading-snug break-words">
 {studentName}
 </h4>
 </div>
 <div className="size-10 rounded-full bg-white/10 backdrop-blur-xs flex items-center justify-center font-black text-xs border border-emerald-200/20 shrink-0">
 {studentName.slice(0, 2).toUpperCase()}
 </div>
 </div>
 <div className="p-3.5 space-y-2.5">
 <div className="grid grid-cols-2 gap-2 text-xs">
 <div>
 <span className="text-slate-400 block text-[10px] font-semibold">NIS</span>
 <span className="font-bold text-slate-800 dark:text-slate-200 font-mono truncate block">{studentNis}</span>
 </div>
 <div>
 <span className="text-slate-400 block text-[10px] font-semibold">Unit</span>
 <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">{row.unit_name}</span>
 </div>
 </div>
 <button
 type="button"
 onClick={() => handleOpenDetailModal(row)}
 className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-5 bg-emerald-50 border border-emerald-200/80 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800/60 dark:text-emerald-300 text-xs font-extrabold rounded-xl transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
 >
 Lihat Rincian Data
 </button>
 </div>
 </HoverCardContent>
 </HoverCard>
 )
 },
 },
 {
 key: 'class_name',
 label: 'Unit & Rombel',
 sortable: true,
 render: (row) => (
 <div>
 <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">{row.class_name || '-'}</p>
 <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">{row.unit_name || '-'}</p>
 </div>
 ),
 },
 {
 key: 'type',
 label: 'Jenis & Capaian',
 sortable: true,
 render: (row) => {
 const type = row.type || 'Ziyadah'
 const badgeVariant = type === 'Ziyadah' ? 'success' : type === 'Murajaah' ? 'info' : type === 'Tasmi' ? 'purple' : 'warning'
 const typeSummary = row.isGroupedStudent && row.groupedTypes
 ? Object.entries(row.groupedTypes).map(([k, v]) => `${v} ${k}`).join(' · ')
 : null
 return (
 <div className="space-y-1">
 <div className="flex flex-wrap items-center gap-1.5">
 <AppBadge variant={badgeVariant}>{type}</AppBadge>
 {row.isGroupedStudent && row.groupedCount > 1 && (
 <span
 title={typeSummary || ''}
 className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 px-2 py-0.5 text-[10px] font-extrabold"
 >
 {row.groupedCount} Setoran
 </span>
 )}
 </div>
 {typeSummary && row.isGroupedStudent && row.groupedCount > 1 && (
 <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
 {typeSummary}
 </p>
 )}
 {row.surah_name && row.ayah_start ? (
 <div>
 <p className="font-extrabold text-slate-900 dark:text-white text-xs">
 {row.juz ? `Juz ${row.juz} • ` : ''}{row.surah_name}
 </p>
 <p className="text-[11px] text-slate-500 font-mono">
 Ayat {row.ayah_start}{row.ayah_end ? `–${row.ayah_end}` : ''}{row.hafalan_baris ? ` (${row.hafalan_baris} baris)` : ''}
 </p>
 </div>
 ) : row.murajaah_text ? (
 <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
 {row.murajaah_text}{row.murajaah_lembar > 0 ? ` (${row.murajaah_lembar} Lbr)` : ''}
 </p>
 ) : row.tilawah_text ? (
 <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
 {row.tilawah_text}{row.tilawah_baris > 0 ? ` (${row.tilawah_baris} Baris)` : ''}
 </p>
 ) : null}
 </div>
 )
 },
 },
 {
 key: 'kelancaran',
 label: 'Evaluasi & Pengajar',
 sortable: true,
 render: (row) => {
 const parentStatus = resolveParentFollowUpStatus(findPendingApprovalLog(row) || row)
 return (
 <div className="space-y-1">
 <div className="flex flex-wrap items-center gap-1">
 <span
 className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
 row.kelancaran === '-'
 ? 'bg-slate-100 text-slate-500 dark:bg-sky-950/60 dark:text-sky-300'
 : /sangat|mumtaz/i.test(row.kelancaran)
 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
 : /lancar|jayyid/i.test(row.kelancaran)
 ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300'
 : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
 }`}
 >
 {row.kelancaran}
 </span>
 {parentStatus && (
 <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${parentStatus.badgeClass}`}>
 {parentStatus.shortLabel}
 </span>
 )}
 {row.tajwid && row.tajwid !== '-' && (
 <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-emerald-950/60 dark:text-emerald-300">
 T: {row.tajwid}
 </span>
 )}
 {row.makhraj && row.makhraj !== '-' && (
 <span className="inline-block px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
 M: {row.makhraj}
 </span>
 )}
 </div>
 <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
 {row.teacher_name || '-'}
 </p>
 </div>
 )
 },
 },
 ]}
 renderMobileCard={({ row }) => {
 if (!row) return null
 const type = row.type || 'Ziyadah'
 const badgeVariant = type === 'Ziyadah' ? 'success' : type === 'Murajaah' ? 'info' : type === 'Tasmi' ? 'purple' : 'warning'
 return (
 <article
 key={row.id}
 onClick={() => handleOpenDetailModal(row)}
 className="space-y-2.5 p-4 border-b border-emerald-100/80 dark:border-emerald-900/40 last:border-b-0 cursor-pointer hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20"
 >
 <div className="flex items-start justify-between gap-2">
 <div className="min-w-0">
 <h4 className="text-sm font-black text-slate-900 dark:text-white">{row.student_name || 'Siswa'}</h4>
 <p className="text-[10px] text-slate-500">NIS: {row.nis || '-'} · {row.class_name || '-'} ({row.unit_name || '-'})</p>
 </div>
 <AppBadge variant={badgeVariant}>
 {row.isGroupedStudent && row.groupedCount > 1 ? `${row.groupedCount} Setoran` : type}
 </AppBadge>
 </div>
 <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-emerald-200/60 dark:border-emerald-800/50 p-2.5 text-xs">
 {row.surah_name && row.ayah_start ? (
 <p className="font-bold text-slate-800 dark:text-slate-100">
 {row.juz ? `Juz ${row.juz} • ` : ''}{row.surah_name} · Ayat {row.ayah_start}{row.ayah_end ? `–${row.ayah_end}` : ''}
 </p>
 ) : (
 <p className="font-bold text-slate-800 dark:text-slate-100">{row.murajaah_text || row.tilawah_text || '-'}</p>
 )}
 <p className="mt-1 text-[10px] text-slate-500">
 {row.date} · Kelancaran: <b>{row.kelancaran}</b> · Pengajar: {row.teacher_name || '-'}
 </p>
 {(() => {
 const ps = resolveParentFollowUpStatus(row)
 return ps ? (
 <span className={`mt-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${ps.badgeClass}`}>
 {ps.label}
 </span>
 ) : null
 })()}
 </div>
 </article>
 )
 }}
 
          onItemsPerPageChange={(val) => { setPerPage(val === 'all' ? 100 : Number(val)); setCurrentPage(1); }}
        />
 </motion.div>

 {/* Summary Card Interactive Datatable Modal (§P visual) */}
 {cardModal.isOpen && (
 <AppModal
 isOpen={cardModal.isOpen}
 onOpenChange={(open) => !open && closeCardModal()}
 showCloseButton={false}
 className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#1B2433] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-2xl shadow-emerald-950/20 overflow-hidden p-0"
 >
 <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600 shrink-0" />
 <DialogHeader className="flex flex-row items-center justify-between px-6 py-4.5 border-b border-emerald-500/20 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shrink-0">
 <div className="flex items-center gap-3">
 <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-sm">
 <BookOpenCheck className="size-5 text-white" strokeWidth={2.25} />
 </div>
 <div>
 <div className="flex items-center gap-2 flex-wrap">
 <DialogTitle className="text-sm sm:text-base font-black text-white">
 {cardModal.title}
 </DialogTitle>
 <span className="inline-flex items-center rounded-full bg-white/20 border border-white/30 px-2.5 py-0.5 text-[10px] font-black text-white">
 {modalRows.length} Data Setoran
 </span>
 </div>
 <DialogDescription className="text-xs text-emerald-100 mt-0.5">
 Daftar rincian log setoran tahfizh siswa dengan status {cardModal.title}
 </DialogDescription>
 </div>
 </div>
 <button
 type="button"
 onClick={closeCardModal}
 aria-label="Tutup modal"
 className="size-9 flex items-center justify-center rounded-xl bg-white/20 hover:bg-rose-500 text-white border border-white/25 shadow-xs active:scale-95 transition-all duration-200 cursor-pointer shrink-0"
 >
 <X className="size-4" strokeWidth={2.25} />
 </button>
 </DialogHeader>

 <DialogBody className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
 {/* Modal Search Toolbar */}
 <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50 dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/80 p-3 rounded-xl">
 <div className="relative w-full sm:w-80 flex items-center">
 <div className="pointer-events-none absolute left-3.5 flex items-center text-emerald-600/70 dark:text-emerald-400">
 <Search className="size-4" />
 </div>
 <input
 type="text"
 placeholder="Cari nama siswa, NIS, atau surah..."
 value={cardModal.searchQuery}
 onChange={(e) => setCardModal((prev) => ({ ...prev, searchQuery: e.target.value, page: 1 }))}
 aria-label="Cari dalam modal"
 className="w-full rounded-lg border-2 border-[#b6f6d9] dark:border-emerald-800/60 bg-white pl-10 pr-8 py-2 appearance-none text-xs font-semibold text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#059669] focus:ring-4 focus:ring-[#059669]/12 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-100"
 />
 {cardModal.searchQuery && (
 <button
 type="button"
 onClick={() => setCardModal((prev) => ({ ...prev, searchQuery: '', page: 1 }))}
 aria-label="Bersihkan pencarian"
 className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
 >
 <X className="h-3.5 w-3.5" />
 </button>
 )}
 </div>
 </div>

 {/* Modal Datatable */}
 <div className="overflow-x-auto rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 shadow-md shadow-emerald-500/10">
 <table className="w-full text-left text-xs">
 <thead className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-xs font-bold uppercase tracking-wider text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/80 dark:text-emerald-300">
 <tr>
 
 <th className="py-2.5 px-4">Tanggal</th>
 <th className="py-2.5 px-4">Siswa</th>
 <th className="py-2.5 px-4">Jenis</th>
 <th className="py-2.5 px-4">Hafalan</th>
 <th className="py-2.5 px-4">Kelancaran</th>
 <th className="py-2.5 px-4">Pengajar</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
 {paginatedModalRows.length > 0 ? (
 paginatedModalRows.map((row, idx) => {
 const studentName = row.student_name || 'Siswa'
 const type = row.type || 'Ziyadah'

 return (
 <tr key={row.id || idx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors">
 <td className="py-3 px-4 font-medium text-slate-500">
 {(cardModal.page - 1) * MODAL_PAGE_SIZE + idx + 1}
 </td>
 <td className="py-3 px-4 font-mono font-medium text-slate-600">
 {row.date}
 </td>
 <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
 {studentName}
 </td>
 <td className="py-3 px-4">
 <AppBadge variant={type === 'Ziyadah' ? 'success' : type === 'Murajaah' ? 'info' : 'warning'}>
 {type}
 </AppBadge>
 </td>
 <td className="py-3 px-4 font-bold text-emerald-700 dark:text-emerald-400">
 {row.surah_name && row.ayah_start
 ? `${row.juz ? `Juz ${row.juz} • ` : ''}${row.surah_name} (${row.ayah_start}-${row.ayah_end || row.ayah_start})`
 : row.murajaah_text
 ? `${row.murajaah_text}${row.murajaah_lembar > 0 ? ` (${row.murajaah_lembar} Lembar)` : ''}`
 : row.tilawah_text
 ? `${row.tilawah_text}${row.tilawah_baris > 0 ? ` (${row.tilawah_baris} Baris)` : ''}`
 : '-'}
 </td>
 <td className="py-3 px-4 font-medium text-slate-600">
 {row.kelancaran}
 </td>
 <td className="py-3 px-4 text-slate-500 font-medium">
 {row.teacher_name}
 </td>
 </tr>
 )
 })
 ) : (
 <tr>
 <td colSpan="7" className="py-8 text-center text-slate-400 font-medium">
 {cardModal.searchQuery ? 'Tidak ada data setoran yang cocok dengan pencarian.' : 'Belum ada data pada kategori ini.'}
 </td>
 </tr>
 )}
 </tbody>
 </table>
 </div>
 </DialogBody>

 <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-emerald-200/80 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-emerald-50/50 px-6 py-4 dark:border-emerald-800/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900">
 <span className="text-xs text-slate-500 font-medium">
 Menampilkan {modalRows.length ? (cardModal.page - 1) * MODAL_PAGE_SIZE + 1 : 0}–{Math.min(cardModal.page * MODAL_PAGE_SIZE, modalRows.length)} dari {modalRows.length} data
 </span>
 <div className="flex items-center gap-2.5">
 <div className="flex items-center gap-1.5 mr-2">
 <button
 type="button"
 disabled={cardModal.page === 1}
 onClick={() => setCardModal((prev) => ({ ...prev, page: prev.page - 1 }))}
 aria-label="Halaman sebelumnya"
 className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all duration-150 active:scale-95 disabled:bg-emerald-600/30 disabled:text-white/40 disabled:pointer-events-none dark:disabled:bg-emerald-950/40 dark:disabled:text-white/30 cursor-pointer"
 >
 <ChevronLeft className="size-5 shrink-0" />
 </button>
 <span className="text-xs font-semibold px-2 text-slate-700 dark:text-slate-300 tabular-nums">
 {cardModal.page} / {modalTotalPages}
 </span>
 <button
 type="button"
 disabled={cardModal.page === modalTotalPages}
 onClick={() => setCardModal((prev) => ({ ...prev, page: prev.page + 1 }))}
 aria-label="Halaman berikutnya"
 className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all duration-150 active:scale-95 disabled:bg-emerald-600/30 disabled:text-white/40 disabled:pointer-events-none dark:disabled:bg-emerald-950/40 dark:disabled:text-white/30 cursor-pointer"
 >
 <ChevronRight className="size-5 shrink-0" />
 </button>
 </div>
 <button
 type="button"
 onClick={closeCardModal}
 className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-emerald-200/80 dark:border-emerald-800/60 text-rose-600 dark:bg-rose-950/60 dark:border-emerald-800/60 dark:text-rose-400 px-4 py-2 text-xs font-extrabold border border-emerald-200/80 dark:border-emerald-800/60 transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer"
 >
 <X className="size-4 text-rose-600" strokeWidth={2.2} />
 <span>Tutup</span>
 </button>
 </div>
 </DialogFooter>
 </AppModal>
 )}

 {/* Modal Detail Lembar Kegiatan Tahfizh Siswa (Style matching tab=tahfizh) */}
 {/* 📤 IMPORT MODAL — Harmonized Standard */}
 <AppModal
 isOpen={showImportModal}
 onClose={closeImportModal}
 disableBackdropClose={isImporting}
 hideCloseButton={isImporting}
 icon={Upload}
 title="Import Data Tahfizh"
 badge="Data Baru"
 description="Unggah file Excel (.xlsx) atau CSV untuk impor setoran tahfizh"
 maxWidth="max-w-xl"
 zIndex={60}
 footer={
 <div className="flex items-center justify-between gap-3 w-full">
 <button
 type="button"
 disabled={isImporting}
 onClick={closeImportModal}
 className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 h-9.5 px-4 text-xs font-black text-slate-700 dark:text-slate-200 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
 >
 Batal
 </button>
 <button
 type="button"
 onClick={handleSubmitImport}
 disabled={!importFile || parsedRows.length === 0 || isImporting}
 className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9.5 px-5 text-xs font-black border-2 border-emerald-600 transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer shadow-md shadow-emerald-600/20"
 >
 {isImporting ? (
 <>
 <RefreshCw className="size-3.5 animate-spin" />
 Mengimpor...
 </>
 ) : (
 <>
 <Upload className="size-3.5" />
 Import {parsedRows.length > 0 ? `${parsedRows.length} Data` : 'Data'}
 </>
 )}
 </button>
 </div>
 }
 >
 {/* Download Template Card */}
 <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] p-3.5">
 <div className="flex items-center gap-3 min-w-0">
 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 shadow-xs dark:bg-emerald-950/40 dark:border-emerald-700/80 dark:text-emerald-300">
 <FileSpreadsheet className="size-4.5" />
 </div>
 <div className="min-w-0">
 <p className="text-xs font-extrabold text-slate-900 dark:text-white">Template Import Tahfizh.csv</p>
 <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Tanggal, Nama Siswa, NIS, Jenis Setoran, Surah, Ayat Awal, Ayat Akhir, Kelancaran</p>
 </div>
 </div>
 <button
 type="button"
 onClick={handleDownloadTemplate}
 className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-200 hover:bg-slate-300 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 px-3 py-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-200 transition-colors cursor-pointer"
 >
 <Download className="size-3.5 text-emerald-600 dark:text-emerald-400" />
 Unduh
 </button>
 </div>

 {/* Dropzone */}
 <div
 onDrop={(e) => {
 e.preventDefault()
 setIsDragging(false)
 const file = e.dataTransfer.files[0]
 if (file) parseImportFile(file)
 }}
 onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
 onDragLeave={() => setIsDragging(false)}
 onClick={() => importInputRef.current?.click()}
 className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 transition-all cursor-pointer ${
 isDragging
 ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 scale-[1.01]'
 : 'border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-[#1B2433] hover:border-emerald-300 dark:hover:border-emerald-700/80 hover:bg-emerald-50/60'
 }`}
 >
 <input
 ref={importInputRef}
 type="file"
 accept=".xlsx,.xls,.csv"
 className="hidden"
 onChange={(e) => { if (e.target.files[0]) parseImportFile(e.target.files[0]) }}
 />
 <div className="flex h-12 w-12 sm:size-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md border border-emerald-500/40 dark:border-emerald-600/50">
 <FileInput className="size-7 text-white" />
 </div>
 {importFile ? (
 <div className="text-center">
 <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">{importFile.name}</p>
 <p className="text-xs text-slate-500 mt-0.5">{(importFile.size / 1024).toFixed(1)} KB · Klik untuk ganti berkas</p>
 </div>
 ) : (
 <div className="text-center">
 <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">Seret & lepas berkas di sini</p>
 <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">atau klik untuk memilih berkas Excel/CSV</p>
 </div>
 )}
 </div>

 {/* Parse Error */}
 {parseError && (
 <div className="flex items-start gap-2.5 rounded-xl border border-rose-200/80 dark:border-rose-800/60 bg-rose-50 p-3.5 dark:bg-rose-950/30">
 <AlertTriangle className="size-4 text-rose-500 shrink-0 mt-0.5" />
 <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{parseError}</p>
 </div>
 )}

 {/* Preview Datatable */}
 {parsedRows.length > 0 && (
 <div className="overflow-hidden rounded-xl border border-emerald-200/80 dark:border-emerald-800/80">
 <div className="bg-slate-50/50 dark:bg-slate-900/50 px-4 py-2.5 border-b border-emerald-200/80 dark:border-emerald-800/80 flex items-center gap-2">
 <CheckCircle2 className="size-4 text-emerald-600" />
 <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">{parsedRows.length} baris data terdeteksi — Pratinjau</span>
 </div>
 <div className="overflow-x-auto max-h-52">
 <table className="w-full text-xs text-left">
 <thead className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-xs font-bold uppercase tracking-wider text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/80 dark:text-emerald-300">
 <tr>
 <th className="px-3 py-2">Tanggal</th>
 <th className="px-3 py-2">Nama Siswa</th>
 <th className="px-3 py-2">NIS</th>
 <th className="px-3 py-2">Jenis</th>
 <th className="px-3 py-2">Surah</th>
 <th className="px-3 py-2">Status</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40">
 {parsedRows.slice(0, 10).map((row, idx) => (
 <tr key={idx} className="hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-colors">
 <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400">{row.tanggal}</td>
 <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-200">{row.nama}</td>
 <td className="px-3 py-2 font-mono text-slate-500">{row.nis}</td>
 <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.jenis}</td>
 <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.surah}</td>
 <td className="px-3 py-2">
 <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
 row.status === 'Valid'
 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
 : 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300'
 }`}>{row.status}</span>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 {parsedRows.length > 10 && (
 <div className="px-4 py-2 text-xs text-slate-400 border-t border-emerald-200/80 dark:border-emerald-800/80">
 ... dan {parsedRows.length - 10} baris lainnya
 </div>
 )}
 </div>
 )}
 </AppModal>

 <AppModal
 isOpen={Boolean(selectedRecordModal)}
 onClose={() => setSelectedRecordModal(null)}
 icon={BookOpen}
 badge="Lembar Kegiatan Tahfizh"
 title={selectedRecordModal?.student_name || selectedRecordModal?.nama_lengkap || 'Santri'}
 description={
 selectedRecordModal
 ? `${selectedRecordModal.nis || selectedRecordModal.nisn || 'NIS belum tersedia'} · ${selectedRecordModal.class_name || 'Rombel'} ${selectedRecordModal.unit_name ? `(${selectedRecordModal.unit_name})` : ''}`
 : ''
 }
 maxWidth="max-w-5xl"
 zIndex={70}
 bodyClassName="p-4 sm:p-5"
 headerActions={
 detailFilterMode === 'weekly' ? (
 <div className="flex items-center gap-1.5">
 <button
 type="button"
 onClick={() => setDetailWeekOffset((value) => value - 1)}
 aria-label="Minggu sebelumnya"
 className="flex size-9 items-center justify-center rounded-xl bg-white/20 hover:bg-white/30 text-white border border-white/25 shadow-xs transition-all duration-150 active:scale-95 cursor-pointer"
 >
 <ChevronLeft className="size-5 shrink-0" />
 </button>
 <button
 type="button"
 onClick={() => setDetailWeekOffset((value) => value + 1)}
 aria-label="Minggu berikutnya"
 className="flex size-9 items-center justify-center rounded-xl bg-white/20 hover:bg-white/30 text-white border border-white/25 shadow-xs transition-all duration-150 active:scale-95 cursor-pointer"
 >
 <ChevronRight className="size-5 shrink-0" />
 </button>
 </div>
 ) : null
 }
 footer={
 selectedRecordModal && (
 <div className="flex flex-col gap-3 w-full sm:flex-row sm:items-center sm:justify-between">
 <div className="flex items-center gap-2 flex-wrap">
 <span className="text-xs text-slate-500 dark:text-slate-400">
 Jenis Setoran Terpilih: <strong className="text-emerald-700 dark:text-emerald-400">{selectedRecordModal.type || 'Tahfizh'}</strong>
 </span>
 {selectedRecordModal.kelancaran && selectedRecordModal.kelancaran !== '-' && (
 <span className="text-xs text-slate-500 dark:text-slate-400">
 · Kelancaran: <strong className="text-slate-800 dark:text-slate-200">{selectedRecordModal.kelancaran}</strong>
 </span>
 )}
 {selectedRecordModal.tajwid && selectedRecordModal.tajwid !== '-' && (
 <span className="text-xs text-slate-500 dark:text-slate-400">
 · Tajwid: <strong className="text-slate-800 dark:text-slate-200">{selectedRecordModal.tajwid}</strong>
 </span>
 )}
 {selectedRecordModal.makhraj && selectedRecordModal.makhraj !== '-' && (
 <span className="text-xs text-slate-500 dark:text-slate-400">
 · Makhraj: <strong className="text-slate-800 dark:text-slate-200">{selectedRecordModal.makhraj}</strong>
 </span>
 )}
 </div>
 <div className="flex items-center justify-end gap-2.5">
 <MasterActionButton
 variant="primary"
 icon={Printer}
 onClick={() => {
 setPrintTargetRecord(selectedRecordModal)
 setIsPrintModalOpen(true)
 }}
 >
 <span>Cetak Lembar Tahfizh</span>
 </MasterActionButton>
 <button
 type="button"
 onClick={() => setSelectedRecordModal(null)}
 className="inline-flex items-center gap-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 h-9.5 px-4 text-xs font-black transition-all duration-200 active:scale-95 cursor-pointer"
 >
 <X className="size-3.5" strokeWidth={2.2} />
 <span>Tutup Detail</span>
 </button>
 </div>
 </div>
 )
 }
 >
 {selectedRecordModal && (
 <>
 {/* Filter Bar Modal: Per Minggu vs Range Tanggal */}
 <div className="mb-4 flex flex-col gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-3 sm:flex-row sm:items-center sm:justify-between">
 <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-700/80 self-start">
 <button
 type="button"
 onClick={() => setDetailFilterMode('filtered')}
 className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
 detailFilterMode === 'filtered'
 ? 'bg-emerald-600 text-white shadow-xs'
 : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300'
 }`}
 >
 Sesuai Filter
 </button>
 <button
 type="button"
 onClick={() => setDetailFilterMode('weekly')}
 className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
 detailFilterMode === 'weekly'
 ? 'bg-emerald-600 text-white shadow-xs'
 : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300'
 }`}
 >
 Per Minggu
 </button>
 <button
 type="button"
 onClick={() => setDetailFilterMode('range')}
 className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
 detailFilterMode === 'range'
 ? 'bg-emerald-600 text-white shadow-xs'
 : 'text-slate-600 hover:text-emerald-700 dark:text-slate-300'
 }`}
 >
 Range Tanggal
 </button>
 </div>

 {detailFilterMode === 'filtered' || detailFilterMode === 'all' ? (
 <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 px-2">
 Tab {String(periodType || 'semua').toUpperCase()} · {detailWeekRows.filter((r) => Boolean(r.log)).length} setoran
 </span>
 ) : detailFilterMode === 'weekly' ? (
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => setDetailWeekOffset((v) => v - 1)}
 className="flex size-8 items-center justify-center rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 dark:bg-slate-900 dark:border-emerald-700 dark:text-emerald-300 cursor-pointer"
 title="Minggu Sebelumnya"
 >
 <ChevronLeft className="size-4" />
 </button>
 <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200 px-2">
 {detailWeekRows.length > 0
 ? `${new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(detailWeekRows[0].date)} – ${new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(detailWeekRows[detailWeekRows.length - 1].date)}`
 : 'Minggu Ini'}
 </span>
 <button
 type="button"
 onClick={() => setDetailWeekOffset((v) => v + 1)}
 className="flex size-8 items-center justify-center rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 dark:bg-slate-900 dark:border-emerald-700 dark:text-emerald-300 cursor-pointer"
 title="Minggu Berikutnya"
 >
 <ChevronRight className="size-4" />
 </button>
 </div>
 ) : (
 <div className="flex flex-nowrap items-center gap-2 shrink-0">
 <DatePicker
 value={detailStartDate}
 onChange={(e) => setDetailStartDate(e.target.value)}
 className="w-36 sm:w-44 shrink-0"
 inputClassName="py-1.5 text-xs font-semibold"
 placeholder="Dari tanggal..."
 />
 <span className="text-xs font-bold text-slate-500 shrink-0">s/d</span>
 <DatePicker
 value={detailEndDate}
 onChange={(e) => setDetailEndDate(e.target.value)}
 className="w-36 sm:w-44 shrink-0"
 inputClassName="py-1.5 text-xs font-semibold"
 placeholder="Sampai tanggal..."
 />
 </div>
 )}
 </div>

 {/* Mobile View: Cards */}
 <div className="space-y-3 lg:hidden">
 {detailWeekRows.map(({ date, dateKey, log }, index) => {
 const isTargetDate = selectedRecordModal?.date === dateKey
 const surahName = log?.surah_name || log?.hafalan_surah_name
 const ayahStart = log?.ayah_start || log?.hafalan_ayah_start
 const ayahEnd = log?.ayah_end || log?.hafalan_ayah_end || ayahStart
 const juzNum = log?.juz || log?.metadata?.juz || '-'
 const barisAyat = log?.hafalan_baris || (ayahStart && ayahEnd ? `${Number(ayahEnd) - Number(ayahStart) + 1} ayat` : '—')

 return (
 <article
 key={`${dateKey}-${log?.id || index}`}
 className={`overflow-hidden rounded-xl border ${
 isTargetDate
 ? 'border-emerald-200/80 dark:border-emerald-800/60 shadow-md ring-1 ring-emerald-500/30 dark:border-emerald-800/60'
 : 'border-emerald-200/80 dark:border-emerald-700/80'
 }`}
 >
 <header
 className={`flex items-center justify-between px-4 py-3 ${
 isTargetDate ? 'bg-emerald-100/70 dark:bg-emerald-950/60' : 'bg-emerald-50 dark:bg-emerald-950/30'
 }`}
 >
 <div>
 <p className="text-sm font-black text-slate-900 dark:text-white">
 {index + 1}. {new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date)}
 </p>
 <p className="text-[10px] text-slate-500">
 {new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(date)}
 </p>
 </div>
 {log ? (
 <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white">
 {isTargetDate ? 'Terpilih' : 'Terisi'}
 </span>
 ) : (
 <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:bg-emerald-950/40 dark:text-emerald-300">
 Kosong
 </span>
 )}
 </header>
 <div className="grid grid-cols-2 gap-px bg-slate-200 text-xs dark:bg-slate-700">
 {[
 ['Tilawah', log?.tilawah_text || '—'],
 ['Baris Tilawah', log?.tilawah_baris || '—'],
 ['Hafalan Baru', surahName ? `${surahName}, ayat ${ayahStart}–${ayahEnd}` : '—'],
 ['Juz / Jumlah', log ? `Juz ${juzNum} · ${barisAyat}` : '—'],
 ['Murajaah', log?.murajaah_text || '—'],
 ['Lembar', log?.murajaah_lembar || '—'],
 ['Catatan', log?.notes_teacher || (log?.kelancaran ? `Kelancaran: ${log.kelancaran}` : '—')],
 ['Tanda tangan', log?.signature_teacher || log?.kelancaran ? 'Sudah diverifikasi' : '—'],
 ].map(([label, value]) => (
 <div key={label} className="min-w-0 bg-white p-3 dark:bg-[#1B2433]">
 <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
 <p className="mt-1 break-words font-semibold text-slate-800 dark:text-slate-100">{value}</p>
 </div>
 ))}
 </div>
 </article>
 )
 })}
 </div>

 {/* Desktop View: Table */}
 <table className="hidden w-full table-fixed border-collapse text-[10px] xl:text-xs lg:table [&_td]:!p-2 [&_td]:break-words [&_th]:!p-2">
 <colgroup>
 <col className="w-[4%]" />
 <col className="w-[12%]" />
 <col className="w-[10%]" />
 <col className="w-[6%]" />
 <col className="w-[14.5%]" />
 <col className="w-[8.5%]" />
 <col className="w-[11%]" />
 <col className="w-[6.5%]" />
 <col className="w-[15.5%]" />
 <col className="w-[12%]" />
 </colgroup>
 <thead className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 border-b-2 border-emerald-200/90 text-[10px] font-bold uppercase tracking-wider text-emerald-950 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 dark:border-emerald-800/80 dark:text-emerald-300">
 <tr className="bg-emerald-100/80 text-slate-900 dark:bg-emerald-950/60 dark:text-emerald-100">
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">No</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-left">Hari/Tanggal</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Tilawah</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Baris</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Hafalan Baru</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Baris/Ayat</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Murajaah</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Lembar</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Catatan</th>
 <th className="border border-emerald-200/80 dark:border-emerald-800/60 p-2 text-center">Ttd</th>
 </tr>
 </thead>
 <tbody>
 {detailWeekRows.map(({ date, dateKey, log }, index) => {
 const isTargetDate = selectedRecordModal?.date === dateKey
 const surahName = log?.surah_name || log?.hafalan_surah_name
 const ayahStart = log?.ayah_start || log?.hafalan_ayah_start
 const ayahEnd = log?.ayah_end || log?.hafalan_ayah_end || ayahStart
 const juzNum = log?.juz || log?.metadata?.juz || '-'
 const barisAyat = log?.hafalan_baris || (ayahStart && ayahEnd ? `${Number(ayahEnd) - Number(ayahStart) + 1} ayat` : '—')

 return (
 <tr
 key={`${dateKey}-${log?.id || index}`}
 className={`h-24 align-top transition-colors ${
 isTargetDate
 ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
 : 'hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30'
 }`}
 >
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-center font-bold">
 {index + 1}
 </td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 <p className="font-bold text-slate-900 dark:text-white">
 {new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date)}
 </p>
 <p className="mt-1 text-[10px] text-slate-500">
 {new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)}
 </p>
 {isTargetDate && (
 <span className="mt-1.5 inline-block rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
 Dipilih
 </span>
 )}
 </td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">{log?.tilawah_text || '—'}</td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-center">{log?.tilawah_baris || '—'}</td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 {surahName ? (
 <>
 <p className="font-bold text-slate-900 dark:text-white">{surahName}</p>
 <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
 Ayat {ayahStart}–{ayahEnd} · Juz {juzNum}
 </p>
 </>
 ) : (
 '—'
 )}
 </td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-center">
 {barisAyat}
 </td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">{log?.murajaah_text || '—'}</td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-center">{log?.murajaah_lembar || '—'}</td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 {log?.notes_teacher ? (
 <span className="text-slate-700 dark:text-slate-200">{log.notes_teacher}</span>
 ) : log?.kelancaran ? (
 <div className="space-y-0.5">
 <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-300">Evaluasi: {log.kelancaran}</p>
 {log.tajwid && log.tajwid !== '-' && <p className="text-[9px] text-slate-500">Tajwid: {log.tajwid}</p>}
 </div>
 ) : (
 '—'
 )}
 </td>
 <td className="border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-center">
 {(() => {
 if (!log) return '—'
 const isMurajaahRow =
 String(log?.type || log?.metadata?.type || '').toLowerCase() === 'murajaah' ||
 (log?.murajaah_status && String(log.murajaah_status).toLowerCase() !== 'none') ||
 Boolean(log?.murajaah_required)
 const hasTeacherSign = Boolean(log?.signature_teacher)
 const isPendingApproval =
 String(log?.status || '').toLowerCase() === 'pending_approval' ||
 String(log?.murajaah_status || '').toLowerCase() === 'submitted_by_parent'
 const ps = resolveParentFollowUpStatus(log)

 if (!isMurajaahRow) {
 return hasTeacherSign ? (
 <span
 title={`TTD Guru: ${log?.signature_teacher}${log?.signature_parent ? ` · TTD Ortu: ${log.signature_parent}` : ''}`}
 className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 text-[10px] font-extrabold"
 >
 <CheckCircle2 className="h-3 w-3 shrink-0" />
 Guru
 </span>
 ) : (
 '—'
 )
 }

 return (
 <div className="flex flex-col items-center gap-1.5">
 {hasTeacherSign ? (
 <span
 title={`TTD Guru: ${log?.signature_teacher}`}
 className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 text-[9.5px] font-extrabold"
 >
 <CheckCircle2 className="h-3 w-3 shrink-0" />
 Guru
 </span>
 ) : (
 <span className="text-[10px] font-semibold text-slate-400">Guru: —</span>
 )}
 {ps && (
 <span className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-extrabold ${ps.badgeClass}`}>
 {ps.shortLabel}
 </span>
 )}
 {isPendingApproval && log?.id && (
 <div className="flex flex-wrap items-center justify-center gap-1 mt-0.5">
 <button
 type="button"
 disabled={reviewingLogId === log.id}
 onClick={() => handleApproveMurajaah(log)}
 className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 text-[9px] font-black shadow-2xs cursor-pointer disabled:opacity-50"
 >
 {reviewingLogId === log.id ? '...' : 'Setujui'}
 </button>
 <button
 type="button"
 disabled={reviewingLogId === log.id}
 onClick={() => handleRejectMurajaah(log)}
 className="rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 px-1.5 py-1 text-[9px] font-bold cursor-pointer disabled:opacity-50"
 >
 Ulang
 </button>
 </div>
 )}
 </div>
 )
 })()}
 </td>
 </tr>
 )
 })}
 </tbody>
 <tfoot>
 <tr className="bg-emerald-50/40 align-top dark:bg-emerald-950/20">
 <td colSpan="8" className="h-20 border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 <strong className="text-slate-800 dark:text-slate-200">Catatan Guru:</strong>
 <p className="mt-1 font-normal text-slate-600 dark:text-slate-300">
 {detailWeekRows.map(({ log }) => log?.notes_teacher).filter(Boolean).at(-1) || 'Belum ada catatan guru pada minggu ini.'}
 </p>
 </td>
 <td colSpan="2" className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 <strong className="text-slate-800 dark:text-slate-200">Guru:</strong>
 <p className="mt-2 font-normal text-slate-700 dark:text-slate-300">{selectedRecordModal.teacher_name || 'Guru Tahfizh'}</p>
 </td>
 </tr>
 <tr className="bg-emerald-50/40 align-top dark:bg-emerald-950/20">
 <td colSpan="8" className="h-20 border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 <strong className="text-slate-800 dark:text-slate-200">Catatan Orang Tua:</strong>
 <p className="mt-1 font-normal text-slate-600 dark:text-slate-300">
 {detailWeekRows.map(({ log }) => log?.notes_parent).filter(Boolean).at(-1) || 'Belum ada catatan orang tua pada minggu ini.'}
 </p>
 </td>
 <td colSpan="2" className="border border-emerald-200/80 dark:border-emerald-800/60 p-3">
 <strong className="text-slate-800 dark:text-slate-200">Ttd Orang Tua:</strong>
 <p className="mt-2 font-normal text-slate-700 dark:text-slate-300">
 {detailWeekRows.some(({ log }) => log?.signature_parent) ? 'Sudah ditandatangani' : 'Belum ditandatangani'}
 </p>
 </td>
 </tr>
 </tfoot>
 </table>
 </>
 )}
 </AppModal>

 {/* Modal Konfirmasi Setujui / Minta Ulang Murajaah Orang Tua */}
 <AppModal
 isOpen={Boolean(murajaahReviewDialog)}
 onClose={() => {
 if (!reviewingLogId) setMurajaahReviewDialog(null)
 }}
 icon={murajaahReviewDialog?.mode === 'approve' ? CheckCircle2 : RotateCcw}
 badge={murajaahReviewDialog?.mode === 'approve' ? 'Konfirmasi Setujui' : 'Konfirmasi Minta Ulang'}
 title={murajaahReviewDialog?.mode === 'approve' ? 'Setujui Murajaah Orang Tua?' : 'Minta Ulang Murajaah di Rumah?'}
 description={
 murajaahReviewDialog?.log
 ? `${murajaahReviewDialog.log.student_name || selectedRecordModal?.student_name || 'Santri'} · ${murajaahReviewDialog.log.murajaah_text || murajaahReviewDialog.log.surah_name || 'Murajaah'} (${murajaahReviewDialog.log.date || '-'})`
 : ''
 }
 maxWidth="max-w-lg"
 zIndex={80}
 bodyClassName="p-4 sm:p-5 space-y-4"
 footer={
 <div className="flex items-center justify-end gap-2.5 w-full">
 <button
 type="button"
 disabled={Boolean(reviewingLogId)}
 onClick={() => setMurajaahReviewDialog(null)}
 className="rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 h-9.5 px-4 text-xs font-black border border-slate-300 dark:border-slate-700 transition-all cursor-pointer disabled:opacity-50"
 >
 Batal
 </button>
 <button
 type="button"
 disabled={Boolean(reviewingLogId)}
 onClick={handleConfirmMurajaahReview}
 className={`rounded-xl h-9.5 px-5 text-xs font-black text-white border-2 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
 murajaahReviewDialog?.mode === 'approve'
 ? 'bg-emerald-600 hover:bg-emerald-700 border-emerald-600 shadow-emerald-600/20'
 : 'bg-amber-600 hover:bg-amber-700 border-amber-600 shadow-amber-600/20'
 }`}
 >
 {reviewingLogId
 ? 'Memproses...'
 : murajaahReviewDialog?.mode === 'approve'
 ? 'Ya, Setujui'
 : 'Ya, Minta Ulang'}
 </button>
 </div>
 }
 >
 {murajaahReviewDialog?.log && (
 <>
 <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5 space-y-1.5 text-xs">
 <div className="flex items-center justify-between gap-2">
 <span className="font-black text-slate-800 dark:text-slate-100">
 {murajaahReviewDialog.log.murajaah_text || murajaahReviewDialog.log.surah_name || 'Murajaah Rumah'}
 </span>
 <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
 {murajaahReviewDialog.log.date || '-'}
 </span>
 </div>
 {murajaahReviewDialog.log.signature_parent && (
 <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">
 TTD Ortu: {murajaahReviewDialog.log.signature_parent}
 </p>
 )}
 {murajaahReviewDialog.log.notes_parent && (
 <p className="text-[11px] text-slate-600 dark:text-slate-300">
 Catatan Ortu: {murajaahReviewDialog.log.notes_parent}
 </p>
 )}
 </div>

 <div className="space-y-1.5">
 <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">
 {murajaahReviewDialog.mode === 'approve' ? 'Catatan Guru (Opsional)' : 'Catatan / Alasan Minta Ulang'}
 </label>
 <IconTextarea
 rows={3}
 value={murajaahReviewDialog.note}
 onChange={(e) => setMurajaahReviewDialog((prev) => (prev ? { ...prev, note: e.target.value } : prev))}
 placeholder={
 murajaahReviewDialog.mode === 'approve'
 ? 'Tambahkan catatan evaluasi guru jika perlu...'
 : 'Tuliskan arahan pengulangan untuk orang tua...'
 }
 className="w-full p-3.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 leading-relaxed outline-none transition-all"
 />
 </div>
 </>
 )}
 </AppModal>

 {/* Modal Opsi Cetak & Unduh PDF */}
 <PrintOptionModal
 isOpen={isPrintModalOpen}
 onClose={() => {
 setIsPrintModalOpen(false)
 setPrintTargetRecord(null)
 }}
 onPrint={handlePrintClean}
 onDownloadPdf={handleDownloadPDF}
 title={
 printTargetRecord
 ? `Cetak Detail Setoran: ${printTargetRecord.student_name}`
 : 'Rekapan Setoran Tahfizh Al-Qur\'an'
 }
 />
 </ContainerComponent>
 )
}
