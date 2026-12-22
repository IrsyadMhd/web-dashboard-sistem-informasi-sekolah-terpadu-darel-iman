import React, { useState, useEffect, useMemo, useRef } from 'react'
import { HeroUiHeader } from '../components/ui/HeroUiHeader'
import {
  useNavigate
} from 'react-router-dom'
import {
  motion
} from 'framer-motion'
import {
  Users,
  UserCheck,
  Clock,
  UserX,
  FileText,
  Award,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  HeartHandshake,
  ArrowRight,
  Zap,
  ExternalLink,
  BookOpen,
} from 'lucide-react'

import {
  AppBreadcrumb,
  PageContainer,
  KpiStatCard,
  AppDataTable,
  globalToast,
} from '../components/app'
import PageToolbarActions from '../components/app/PageToolbarActions'
import { SquircleActionButton } from '../components/master-data'
import { Badge } from '../components/ui/badge'
import { SmartScrollFab } from '../components/common'
import SkeletonDashboard from '../components/dashboard/SkeletonDashboard'
import ErrorState from '../components/dashboard/ErrorState'
import {
  Button
} from '@/components/ui/button'
import {
  managementDashboardService
} from '../services/managementDashboardService'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 350, damping: 26 },
  },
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

export default function WakaKesiswaanDashboardPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [activeTab, setActiveTab] = useState('catatan_pembinaan')
  const [tableSearch, setTableSearch] = useState('')
  const tableSectionRef = useRef(null)

  const selectKesiswaanTab = (tabKey) => {
    setActiveTab(tabKey)
    setTableSearch('')
    setTimeout(() => {
      tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  const fetchDashboard = async (showNotice = false) => {
    setLoading(true)
    setError(null)
    try {
      const res = await managementDashboardService.getWakaKesiswaan()
      if (res && res.data) {
        setData(res.data)
        if (showNotice) {
          globalToast.success('Data Kesiswaan Diperbarui', 'Seluruh metrik dan catatan kesiswaan unit telah disegarkan.')
        }
      } else {
        setError('Format respon server tidak valid.')
      }
    } catch (err) {
      console.error('Failed to load Waka Kesiswaan dashboard:', err)
      setError(err.response?.data?.message || 'Gagal memuat data dashboard Waka Kesiswaan.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  const kpis = data?.kpis || {}
  const context = data?.context || {}
  const tables = data?.tables || {}

  const formatNumber = (num) => (num !== undefined && num !== null ? Number(num).toLocaleString('id-ID') : '0')

  const TAB_CONFIGS = useMemo(() => ({
    catatan_pembinaan: {
      key: 'catatan_pembinaan',
      label: 'Catatan Pembinaan & BK',
      title: 'Daftar Catatan Pembinaan & Konseling Siswa',
      subtitle: 'Catatan perkembangan akhlak, hafalan, konseling BK, dan tindak lanjut wali kelas.',
      icon: FileText,
      count: kpis.catatan_siswa?.total ?? (tables.catatan_pembinaan?.length || 0),
      route: '/dashboard/tata-tertib',
      columns: [
        { key: 'tanggal', label: 'Tanggal', sortable: true, render: (r) => <span className="font-mono text-xs font-bold">{r.tanggal}</span> },
        { key: 'siswa', label: 'Nama Siswa', sortable: true, render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.siswa}</span> },
        { key: 'kelas', label: 'Kelas', sortable: true },
        { key: 'kategori', label: 'Kategori', sortable: true, render: (r) => <Badge color="info" size="sm">{r.kategori}</Badge> },
        { key: 'judul', label: 'Judul Catatan', sortable: true, render: (r) => <span className="font-semibold text-slate-800 dark:text-slate-100">{r.judul}</span> },
        {
          key: 'prioritas',
          label: 'Prioritas',
          sortable: true,
          render: (r) => (
            <Badge color={r.prioritas === 'Tinggi' ? 'danger' : r.prioritas === 'Sedang' ? 'warning' : 'success'} size="sm">
              {r.prioritas}
            </Badge>
          ),
        },
        { key: 'guru', label: 'Dicatat Oleh', sortable: true },
      ],
    },
    pelanggaran: {
      key: 'pelanggaran',
      label: 'Tata Tertib & Pelanggaran',
      title: 'Riwayat Pelanggaran & Poin Tata Tertib',
      subtitle: 'Rekaman poin pelanggaran disiplin serta status pembinaan Surat Peringatan (SP).',
      icon: ShieldCheck,
      count: tables.pelanggaran?.length || 0,
      route: '/dashboard/tata-tertib',
      columns: [
        { key: 'tanggal', label: 'Tanggal', sortable: true },
        { key: 'siswa', label: 'Nama Siswa', sortable: true, render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.siswa}</span> },
        { key: 'kelas', label: 'Kelas', sortable: true },
        { key: 'pelanggaran', label: 'Jenis Pelanggaran', sortable: true },
        { key: 'poin', label: 'Poin', sortable: true, render: (r) => <Badge color="danger" size="sm">{r.poin} Poin</Badge> },
      ],
    },
    absensi_hari_ini: {
      key: 'absensi_hari_ini',
      label: 'Presensi Gerbang Hari Ini',
      title: 'Log Presensi & Keterlambatan Gerbang Hari Ini',
      subtitle: 'Rekap kehadiran gerbang siswa, keterlambatan, izin, sakit, dan alpa.',
      icon: Clock,
      count: tables.absensi_hari_ini?.length || 0,
      route: '/dashboard/rekap-absensi-gerbang',
      columns: [
        { key: 'siswa', label: 'Nama Siswa', sortable: true, render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.siswa}</span> },
        { key: 'nis', label: 'NIS', sortable: true },
        { key: 'kelas', label: 'Kelas', sortable: true },
        { key: 'waktu', label: 'Waktu Scan', sortable: true },
        { key: 'status', label: 'Status', sortable: true, render: (r) => <Badge color={r.status === 'Hadir' ? 'success' : r.status === 'Terlambat' ? 'warning' : 'danger'} size="sm">{r.status}</Badge> },
        { key: 'keterangan', label: 'Keterangan', sortable: true },
      ],
    },
    prestasi: {
      key: 'prestasi',
      label: 'Prestasi Siswa',
      title: 'Rekapitulasi Prestasi & Penghargaan Siswa',
      subtitle: 'Daftar capaian kejuaraan akademik, tahfizh, karakter, dan ekstrakurikuler.',
      icon: Award,
      count: kpis.prestasi_siswa?.total ?? (tables.prestasi?.length || 0),
      route: '/dashboard/yayasan/laporan/prestasi',
      columns: [
        { key: 'siswa', label: 'Nama Siswa', sortable: true, render: (r) => <span className="font-bold text-slate-900 dark:text-white">{r.siswa}</span> },
        { key: 'kelas', label: 'Kelas', sortable: true },
        { key: 'prestasi', label: 'Nama Prestasi', sortable: true },
        { key: 'kategori', label: 'Kategori', sortable: true, render: (r) => <Badge color="purple" size="sm">{r.kategori}</Badge> },
        { key: 'tingkat', label: 'Tingkat', sortable: true },
        { key: 'tanggal', label: 'Tanggal', sortable: true },
      ],
    },
  }), [kpis, tables])

  const currentTabConfig = TAB_CONFIGS[activeTab] || TAB_CONFIGS.catatan_pembinaan
  const filteredTabRows = useMemo(() => {
    const rawRows = Array.isArray(tables[activeTab]) ? tables[activeTab] : []
    const q = tableSearch.trim().toLowerCase()
    if (!q) return rawRows
    return rawRows.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q))
    )
  }, [tables, activeTab, tableSearch])

  if (loading && !data) return <SkeletonDashboard />
  if (error && !data) return <ErrorState message={error} onRetry={fetchDashboard} />

  return (
    <PageContainer maxW="7xl">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 pb-12"
      >
        {/* ── Breadcrumb ── */}
        <motion.div variants={itemVariants}>
          <AppBreadcrumb items={[{ label: 'Dashboard Waka Kesiswaan' }]} />
        </motion.div>

        {/* ── Modern Hero Card ── */}
        <HeroUiHeader
          variants={itemVariants}
          title={context?.unit?.nama ? `Dashboard Waka Kesiswaan — ${context.unit.nama}` : 'Dashboard Waka Kesiswaan'}
          description="Pantau populasi kesiswaan aktif, capaian prestasi murid/santri, rekap kehadiran harian, keterlambatan gerbang, dan log pembinaan perilaku."
          icon={Award}
          roleBadge={{ text: context?.unit?.code ? `Bidang Kesiswaan ${context.unit.code}` : 'Bidang Kesiswaan & Kedisiplinan', icon: HeartHandshake }}
          chips={[
            context?.unit?.nama || null,
            context.tahun_ajaran ? `TA ${context.tahun_ajaran.nama}` : 'TA Aktif',
            context.semester?.nama ? (/^semester\b/i.test(String(context.semester.nama)) ? context.semester.nama : `Semester ${context.semester.nama}`) : 'Semester Ganjil',
          ].filter(Boolean)}
          actions={
            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/dashboard/laporan-siswa')}
              >
                <Award className="h-4 w-4" /> Laporan &amp; Prestasi
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchDashboard(true)}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Segarkan Data
              </Button>
            </div>
          }
        />

        {/* ── Section 1: Kondisi Kesiswaan & Prestasi ── */}
        <motion.div variants={itemVariants}>
          <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20 dark:to-transparent">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Users className="size-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    Kondisi Kesiswaan &amp; Prestasi
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Total populasi murid/santri terdaftar, status keaktifan belajar, dan perolehan prestasi
                  </p>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ModernKpiCard
                  title="Total Siswa Terdaftar"
                  value={formatNumber(kpis.total_siswa?.total)}
                  subtext="Seluruh populasi siswa unit"
                  badge="Populasi"
                  icon={Users}
                  tone="emerald"
                  ctaText="Lihat Buku Induk"
                  onClick={() => navigate('/dashboard/laporan-siswa')}
                />
                <ModernKpiCard
                  title="Siswa Aktif Belajar"
                  value={formatNumber(kpis.siswa_aktif?.total)}
                  subtext="Status aktif semester berjalan"
                  badge="Aktif"
                  icon={UserCheck}
                  tone="sky"
                  ctaText="Kelola Siswa"
                  onClick={() => navigate('/dashboard/master/siswa')}
                />
                <ModernKpiCard
                  title="Prestasi Siswa"
                  value={formatNumber(kpis.prestasi_siswa?.total)}
                  subtext="Rekap kejuaraan & penghargaan"
                  badge="Prestasi"
                  icon={Award}
                  tone="purple"
                  ctaText="Lihat Rekap Prestasi"
                  onClick={() => navigate('/dashboard/yayasan/laporan/prestasi')}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Section 2: Monitoring Kedisiplinan & Presensi Harian ── */}
        <motion.div variants={itemVariants} className="pt-2">
          <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20 dark:to-transparent">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Clock className="size-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    Monitoring Kedisiplinan &amp; Presensi Harian
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                    Tingkat keterlambatan gerbang, rekap ketidakhadiran, dan log catatan pembinaan kesiswaan
                  </p>
                </div>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <ModernKpiCard
                  title="Terlambat Hari Ini"
                  value={formatNumber(kpis.siswa_terlambat?.total)}
                  subtext="Log keterlambatan gerbang hari ini"
                  badge="Gerbang"
                  icon={Clock}
                  tone="amber"
                  ctaText="Cek Rekap Gerbang"
                  onClick={() => navigate('/dashboard/rekap-absensi-gerbang')}
                />
                <ModernKpiCard
                  title="Tidak Hadir Hari Ini"
                  value={formatNumber(kpis.siswa_tidak_hadir?.total)}
                  subtext="Sakit, izin, dan alpha hari ini"
                  badge="Kehadiran"
                  icon={UserX}
                  tone="rose"
                  ctaText="Cek Presensi"
                  onClick={() => navigate('/dashboard/rekap-absensi-gerbang')}
                />
                <ModernKpiCard
                  title="Catatan Pembinaan & BK"
                  value={formatNumber(kpis.catatan_siswa?.total)}
                  subtext="Log pembinaan & konseling santri"
                  badge="Kedisiplinan"
                  icon={FileText}
                  tone="indigo"
                  ctaText="Lihat Daftar Catatan"
                  onClick={() => selectKesiswaanTab('catatan_pembinaan')}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Section 3: Aksi Cepat Bidang Kesiswaan ── */}
        <motion.div variants={itemVariants} className="pt-2">
          <section className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433] p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <Zap className="size-5 text-white" strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-emerald-950 dark:text-emerald-200 leading-tight">
                    Aksi Cepat Bidang Kesiswaan
                  </h3>
                  <p className="text-xs font-semibold text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                    Akses modul buku induk, presensi gerbang, tata tertib poin, dan rekap prestasi unit
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap shrink-0 py-1">
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => navigate('/dashboard/master/siswa')}
                  className="inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-black text-white shadow-xs cursor-pointer"
                >
                  <Users className="size-4 shrink-0 text-white" />
                  <span>Master Siswa</span>
                </Button>
                <Button
                  type="button"
                  variant="print"
                  onClick={() => navigate('/dashboard/rekap-absensi-gerbang')}
                  className="inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-black text-white shadow-xs cursor-pointer"
                >
                  <Clock className="size-4 shrink-0 text-white" />
                  <span>Presensi Gerbang</span>
                </Button>
                <Button
                  type="button"
                  variant="export"
                  onClick={() => navigate('/dashboard/tata-tertib')}
                  className="inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-black text-white shadow-xs cursor-pointer"
                >
                  <ShieldCheck className="size-4 shrink-0 text-white" />
                  <span>Tata Tertib &amp; SP</span>
                </Button>
                <Button
                  type="button"
                  variant="import"
                  onClick={() => navigate('/dashboard/yayasan/laporan/prestasi')}
                  className="inline-flex h-9.5 items-center gap-2 rounded-xl px-4 text-xs font-black text-white shadow-xs cursor-pointer"
                >
                  <Award className="size-4 shrink-0 text-white" />
                  <span>Rekap Prestasi</span>
                </Button>
              </div>
            </div>
          </section>
        </motion.div>

        {/* ── Section 4: Data Terpadu Kesiswaan (Tab & Tabel) ── */}
        <motion.div variants={itemVariants} ref={tableSectionRef} id="kesiswaan-data-table" className="pt-2 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border-2 border-[#b6f6d9] dark:border-emerald-700/80 shadow-xs">
            {Object.values(TAB_CONFIGS).map((tab) => {
              const TabIcon = tab.icon
              const isTabActive = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.key)
                    setTableSearch('')
                  }}
                  className={`h-9.5 rounded-xl px-3.5 text-xs font-black transition-all flex items-center justify-center text-center gap-1.5 min-w-0 cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
                    isTabActive
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-100/80 hover:text-emerald-800 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <TabIcon className="size-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                      isTabActive
                        ? 'bg-white/25 text-white border border-white/40'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {formatNumber(tab.count)}
                  </span>
                </button>
              )
            })}
          </div>

          <AppDataTable
            title={currentTabConfig.title}
            subtitle={currentTabConfig.subtitle}
            icon={currentTabConfig.icon}
            countLabel={`${formatNumber(filteredTabRows.length)} Ditampilkan`}
            columns={currentTabConfig.columns}
            data={filteredTabRows}
            keyField="id"
            isLoading={loading}
            clientPagination
            clientPageSize={10}
            search={tableSearch}
            onSearchChange={setTableSearch}
            searchPlaceholder={`Cari data ${currentTabConfig.label.toLowerCase()}...`}
            emptyTitle={`Belum ada data ${currentTabConfig.label}`}
            emptyMessage={`Data ${currentTabConfig.label.toLowerCase()} belum tersedia atau tidak cocok dengan pencarian.`}
            actions={
              <PageToolbarActions
                onRefresh={() => fetchDashboard(true)}
                refreshLabel="Segarkan Data Kesiswaan"
                refreshing={loading}
              >
                <SquircleActionButton
                  variant="primary"
                  icon={ExternalLink}
                  label="Buka Halaman Penuh"
                  title={`Buka modul ${currentTabConfig.label}`}
                  onClick={() => navigate(currentTabConfig.route)}
                  showLabel
                />
              </PageToolbarActions>
            }
          />
        </motion.div>
      </motion.div>
      <SmartScrollFab targetId="kesiswaan-data-table" downTooltip="Langsung ke Tabel Kesiswaan" />
    </PageContainer>
  )
}
