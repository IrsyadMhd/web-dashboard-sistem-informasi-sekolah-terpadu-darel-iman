import {
  KpiStatCard,
  AppBadge
} from '../components/app'
import { HeroUiHeader } from '../components/ui/HeroUiHeader'
import React, { useState, useEffect, useMemo } from 'react'
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Users,
  UserRoundCheck,
  Clock3,
  UserX,
  Printer,
  ShieldCheck,
  Zap,
  Eye
} from 'lucide-react'
import {
  motion
} from 'framer-motion'
import {
  useQuery
} from '@tanstack/react-query'
import {
  api
} from '../services/api'
import {
  printCleanTable
} from '../utils/printHelper'
import TeacherMonitoringPanel from '../components/attendance/TeacherMonitoringPanel'
import {
  useAuthStore
} from '../stores/authStore'
import PageContainer from '../components/app/PageContainer'
import AppBreadcrumb from '../components/app/AppBreadcrumb'

import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIndicator,
  AlertTitle
} from '@/components/ui/alert'
import {
  Button
} from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import {
  Badge
} from '@/components/ui/badge'
import {
  SquircleActionButton
} from '../components/master-data'

const cards = [
 { key: 'total_siswa', label: 'Total Siswa', icon: Users, tone: 'emerald', tag: 'Siswa', subtext: 'Siswa Terdaftar' },
 { key: 'total_guru', label: 'Total Guru', icon: UserRoundCheck, tone: 'sky', tag: 'Pendidik', subtext: 'Tenaga Pendidik' },
 { key: 'kehadiran_hari_ini', label: 'Kehadiran Hari Ini', icon: Clock3, tone: 'indigo', tag: 'Presensi', subtext: 'Presensi Terverifikasi' },
 { key: 'statistik_ketidakhadiran', label: 'Tidak Hadir', icon: UserX, tone: 'rose', tag: 'Perhatian', subtext: 'Izin / Sakit / Alpa' },
]

const itemVariants = {
 hidden: { opacity: 0, y: 12 },
 visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
}

export default function MonitoringDashboardPage() {
 const todayStr = new Date().toISOString().split('T')[0]
 const [filters, setFilters] = useState({
 period: 'harian',
 date: todayStr,
 start_date: '',
 end_date: '',
 month: String(new Date().getMonth() + 1),
 year: String(new Date().getFullYear()),
 semester_id: '',
 academic_year_id: '',
 unit_id: '',
 })

 const containerVariants = {
 hidden: { opacity: 0 },
 visible: {
 opacity: 1,
 transition: { staggerChildren: 0.05, delayChildren: 0.02 },
 },
 }

 // 1. Query Ringkasan Dashboard (Cached 60s)
 const {
 data: dashboardData,
 isLoading: isDashboardLoading,
 error: dashboardErrorObj,
 refetch: refetchDashboard,
 } = useQuery({
 queryKey: ['dashboard-pemantauan-ringkasan'],
 queryFn: async () => {
 const response = await api.get('/dashboard-pemantauan/ringkasan')
 return response.data?.data ?? null
 },
 staleTime: 60 * 1000,
 })

 // 2. Query Teacher Monitoring (Cached 30s, Smooth Transition, Background Revalidation)
 const cleanedParams = useMemo(() => {
 const p = {}
 Object.keys(filters).forEach((key) => {
 if (filters[key] !== '' && filters[key] !== null && filters[key] !== undefined) {
 p[key] = filters[key]
 }
 })
 return p
 }, [filters])

 const {
 data: teacherMonitoringData,
 isLoading: isTeacherLoading,
 error: teacherErrorObj,
 refetch: refetchTeacher,
 } = useQuery({
 queryKey: ['teacher-monitoring', cleanedParams],
 queryFn: async () => {
 const response = await api.get('/teacher-monitoring', { params: cleanedParams })
 return response.data?.data ?? null
 },
 placeholderData: (previousData) => previousData,
 staleTime: 30 * 1000,
 refetchInterval: filters.period === 'harian' ? 20000 : false,
 refetchOnWindowFocus: true,
 })

 const handleManualRefresh = () => {
 refetchDashboard()
 refetchTeacher()
 }

 const statistics = dashboardData?.kartu_statistik || {}
 const alerts = (dashboardData?.indikator_kinerja_utama || []).slice(0, 5)
 const error = dashboardErrorObj ? (dashboardErrorObj.response?.data?.message || 'Data dashboard tidak dapat dimuat.') : ''
 const teacherError = teacherErrorObj ? (teacherErrorObj.response?.data?.message || 'Monitoring guru belum dapat dimuat.') : ''

 return (
 <PageContainer maxW="7xl">
 <motion.div initial="hidden" animate="visible" variants={containerVariants} className="space-y-6 pb-12">
 {/* Breadcrumb Navigation */}
 <motion.div variants={itemVariants} className="print:hidden">
 <AppBreadcrumb items={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Pemantauan Sekolah' }]} />
 </motion.div>

 {/* Header Halaman Modern Hero Card */}
 <HeroUiHeader
   variants={itemVariants}
   title="Dashboard Pemantauan Sekolah"
   description="Pusat pemantauan terpadu statistik kehadiran siswa, guru, indikator kinerja operasional, dan keaktifan divisi."
   icon={Activity}
   roleBadge={{ text: 'Monitoring Terpadu', icon: ShieldCheck }}
   actions={
     <SquircleActionButton
       variant="refresh"
       icon={RefreshCw}
       label="Segarkan Data"
       showLabel
       loading={isTeacherLoading}
       onClick={handleManualRefresh}
     />
   }
 />

 {isDashboardLoading ? (
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 {cards.map(({ key }) => (
 <div key={key} className="h-28 animate-pulse rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/40" />
 ))}
 </div>
 ) : !error ? (
 <motion.div variants={itemVariants} className="space-y-6">
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 {cards.map(({ key, label, icon: Icon, tone, tag, subtext }) => (
 <KpiStatCard
 key={key}
 title={label}
 value={Number(statistics[key] || 0).toLocaleString('id-ID')}
 icon={Icon}
 tone={tone}
 badge={tag}
 description={subtext}
 />
 ))}
 </div>

 {/* Indikator Perlu Perhatian Card Container */}
 <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-sm dark:bg-card-dark">
 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-emerald-500/10 border-b border-emerald-200/80 dark:border-emerald-800/60 p-4 sm:p-5">
 <div className="flex items-center gap-3">
 <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
 <AlertTriangle className="h-5 w-5" />
 </div>
 <div>
 <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
 Indikator Perlu Perhatian
 </h3>
 <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
 Prioritas operasional yang dikirim oleh sistem pemantauan.
 </p>
 </div>
 </div>
 <div className="flex items-center gap-2">
 {alerts.length > 0 && (
 <AppBadge variant="warning">
 {alerts.length} Perhatian
 </AppBadge>
 )}
 <SquircleActionButton
 variant="print"
 icon={Printer}
 label="Cetak"
 showLabel
 onClick={() => {
 printCleanTable({
 title: 'Laporan Indikator Kinerja Perlu Perhatian',
 subtitle: 'Prioritas Operasional Pemantauan Sekolah',
 headers: ['NO', 'INDIKATOR KINERJA PERLU PERHATIAN', 'STATUS'],
 rows: alerts.map((a, i) => [i + 1, a.nama_indikator || a.nama || 'Indikator Kinerja', 'Perlu Perhatian']),
 })
 }}
 />
 </div>
 </div>
 <div className="p-4 sm:p-5">
 {alerts.length ? (
 <div className="space-y-2.5">
 {alerts.map((item) => (
 <Alert key={item.id} status="warning">
 <AlertIndicator />
 <AlertContent>
 <AlertDescription className="text-xs font-semibold text-amber-900 dark:text-amber-200">
 {item.nama_indikator || item.nama || 'Indikator kinerja'}
 </AlertDescription>
 </AlertContent>
 </Alert>
 ))}
 </div>
 ) : (
 <p className="text-xs font-medium text-slate-500">Belum ada indikator kinerja pada periode ini.</p>
 )}
 </div>
 </div>
 </motion.div>
 ) : null}

 <motion.div variants={itemVariants}>
 <TeacherMonitoringPanel
 data={teacherMonitoringData}
 loading={isTeacherLoading}
 error={teacherError}
 filters={filters}
 onFilterChange={setFilters}
 onRetry={refetchTeacher}
 />
 </motion.div>
 </motion.div>
 </PageContainer>
 )
}
