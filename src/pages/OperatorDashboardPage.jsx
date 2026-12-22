import React, { useState, useEffect } from 'react'
import {
  useNavigate
} from 'react-router-dom'
import {
  motion
} from 'framer-motion'
import {
  Database,
  Users,
  Settings,
  ShieldCheck,
  Building2,
  BookOpen,
  CheckCircle2,
  Activity,
  RefreshCw,
  SlidersHorizontal,
  BarChart3,
  FileText,
  Sparkles,
  RotateCcw
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts'

import {
  AppBreadcrumb,
  AppDataTable,
  AppBadge,
  PageContainer,
  KpiStatCard,
  HeroUiHeader,
  PersonIdentityCell
} from '../components/app'
import HeroUiFilterSelect from '../components/ui/HeroUiFilterSelect'
import { Tooltip as UiTooltip } from '../components/ui/tooltip'

import SkeletonDashboard from '../components/dashboard/SkeletonDashboard'
import ErrorState from '../components/dashboard/ErrorState'
import KpiQuickViewModal from '../components/KpiQuickViewModal'
import ModalErrorBoundary from '../components/common/ModalErrorBoundary'
import {
  managementDashboardService
} from '../services/managementDashboardService'
import { useAuthStore } from '../stores/authStore'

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

export default function OperatorDashboardPage() {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [activeModal, setActiveModal] = useState(null)
  const [periodFilter, setPeriodFilter] = useState('all')
  const [kelasFilter, setKelasFilter] = useState('all')
  const [activityStatusFilter, setActivityStatusFilter] = useState('all')

  const fetchDashboard = async (overrideFilters) => {
    setLoading(true)
    setError(null)
    try {
      const f = overrideFilters || {
        period: periodFilter !== 'all' ? periodFilter : undefined,
        kelas_id: kelasFilter !== 'all' ? kelasFilter : undefined,
        activity_status: activityStatusFilter !== 'all' ? activityStatusFilter : undefined,
      }
      const res = await managementDashboardService.getOperator(f)
      if (res && res.data) {
        setData(res.data)
      } else {
        setError('Format respon server tidak valid.')
      }
    } catch (err) {
      console.error('Failed to load Operator dashboard:', err)
      setError(err.response?.data?.message || 'Gagal memuat data dashboard Operator.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodFilter, kelasFilter, activityStatusFilter])

  const handleResetFilters = () => {
    setPeriodFilter('all')
    setKelasFilter('all')
    setActivityStatusFilter('all')
  }

  if (loading && !data) return <SkeletonDashboard />
  if (error && !data) return <ErrorState message={error} onRetry={() => fetchDashboard()} />

  const kpis = data?.kpis || {}
  const context = data?.context || {}
  const charts = data?.charts || {}
  const tables = data?.tables || {}
  const filterOptions = data?.filter_options || {}
  const kelasOptions = Array.isArray(filterOptions.kelas) ? filterOptions.kelas : []
  const unitObj = context?.unit || null
  const unitLabel = unitObj?.nama || unitObj?.name || ''
  const userRoles = Array.isArray(user?.roles) ? user.roles.map((r) => (typeof r === 'string' ? r : r?.name || '')) : []
  const userPerms = Array.isArray(user?.permissions) ? user.permissions : []
  const isSuperOrAdmin =
    Boolean(user?.is_superadmin) ||
    userRoles.some((r) => ['Super Admin', 'Superadmin', 'Admin', 'Administrator'].includes(r))
  const canManageSettings = isSuperOrAdmin || userPerms.includes('sistem.pengaturan')
  const canManageHakAkses =
    isSuperOrAdmin ||
    userPerms.some((p) => ['sistem.hak_akses', 'employee.role_access.manage', 'permission.manage', 'role.manage'].includes(p))

  const formatNumber = (num) => (num !== undefined && num !== null ? Number(num).toLocaleString('id-ID') : '0')
  const hasActiveFilter = periodFilter !== 'all' || kelasFilter !== 'all' || activityStatusFilter !== 'all'

  const auditColumns = [
    {
      key: 'user',
      label: 'Pengguna',
      sortable: true,
      render: (row) => (
        <PersonIdentityCell
          name={row.user || 'Pengguna Sistem'}
          subtitle={row.module === 'Unified' ? 'Sistem Terpadu' : (row.module || 'Portal')}
          src={row.avatar_url}
          gender={row.gender}
          size="sm"
        />
      ),
    },
    {
      key: 'action',
      label: 'Aktivitas Audit Sistem',
      render: (row) => (
        <span className="font-extrabold text-slate-900 dark:text-white text-xs">
          {String(row.action || '').replace(/\bUnified\b/gi, 'Sistem Terpadu')}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <AppBadge variant={row.status === 'Sukses' ? 'success' : 'danger'}>
          {row.status || 'Sukses'}
        </AppBadge>
      ),
    },
    {
      key: 'timestamp',
      label: 'Waktu',
      sortable: true,
      render: (row) => <span className="text-xs text-slate-500 dark:text-slate-400 font-medium font-mono">{row.timestamp}</span>,
    },
  ]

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
          <AppBreadcrumb items={[{ label: 'Dashboard Operator Sekolah' }]} />
        </motion.div>

        {/* ── Modern Hero Card HeroUI ── */}
        <motion.div variants={itemVariants} className="print:hidden">
          <HeroUiHeader
            icon={SlidersHorizontal}
            title={unitLabel ? `Dashboard Operator Unit — ${unitLabel}` : 'Dashboard Operator Sekolah'}
            tag={{ text: unitObj?.code ? `Operator ${unitObj.code}` : 'Operator Unit', icon: ShieldCheck }}
            description={
              unitLabel
                ? `Manajemen data terpadu, pemeliharaan master data unit ${unitLabel}, dan pemantauan operasional harian.`
                : 'Manajemen data terpadu, pemeliharaan master data sekolah, riwayat aktivitas operator, dan pemantauan operasional harian.'
            }
            chips={[
              unitLabel ? { label: unitLabel, color: 'emerald' } : null,
              context.tahun_ajaran?.nama ? { label: `TA ${context.tahun_ajaran.nama}`, color: 'success' } : null,
              context.semester?.nama ? { label: /^semester\b/i.test(String(context.semester.nama)) ? context.semester.nama : `Semester ${context.semester.nama}`, color: 'primary' } : null,
            ].filter(Boolean)}
            actions={
              <div className="flex items-center gap-2 flex-wrap">
                <UiTooltip content="Kelola Master Data Siswa">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/master/siswa')}
                    aria-label="Kelola Master Data Siswa"
                    className="size-9 flex items-center justify-center p-0 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <Database className="size-4 text-white" />
                  </button>
                </UiTooltip>
                <UiTooltip content="Segarkan Data Operasional">
                  <button
                    type="button"
                    onClick={() => fetchDashboard()}
                    disabled={loading}
                    aria-label="Segarkan Data Operasional"
                    className="size-9 flex items-center justify-center p-0 rounded-xl border-2 border-emerald-300 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-2xs hover:bg-emerald-500/10 dark:hover:bg-emerald-950/40 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={loading ? 'size-4 animate-spin text-emerald-700' : 'size-4 text-emerald-700 dark:text-emerald-300'} />
                  </button>
                </UiTooltip>
              </div>
            }
          />
        </motion.div>

        {/* ── Filter Bar Operasional Unit ── */}
        <motion.div variants={itemVariants} className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-card-dark p-4 shadow-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-0">
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Periode Log Aktivitas
                </label>
                <HeroUiFilterSelect
                  size="sm"
                  value={periodFilter}
                  onChange={setPeriodFilter}
                  options={[
                    { value: 'all', label: 'Semua Periode' },
                    { value: 'today', label: 'Hari Ini' },
                    { value: 'week', label: 'Minggu Ini' },
                  ]}
                  aria-label="Filter Periode"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Filter Rombel / Kelas Unit
                </label>
                <HeroUiFilterSelect
                  size="sm"
                  value={kelasFilter}
                  onChange={setKelasFilter}
                  options={[
                    { value: 'all', label: 'Semua Kelas Unit' },
                    ...kelasOptions.map((k) => ({ value: String(k.id), label: k.name })),
                  ]}
                  aria-label="Filter Kelas Unit"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Status Aktivitas
                </label>
                <HeroUiFilterSelect
                  size="sm"
                  value={activityStatusFilter}
                  onChange={setActivityStatusFilter}
                  options={[
                    { value: 'all', label: 'Semua Status' },
                    { value: 'success', label: 'Sukses' },
                    { value: 'failed', label: 'Gagal' },
                  ]}
                  aria-label="Filter Status Aktivitas"
                />
              </div>
            </div>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-10 px-4 rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 text-xs font-black inline-flex items-center gap-1.5 hover:bg-emerald-500/10 transition-all cursor-pointer shrink-0"
              >
                <RotateCcw className="size-3.5" />
                <span>Atur Ulang</span>
              </button>
            )}
          </div>
        </motion.div>

        {/* ── Section 1: KPI Summary Cards ── */}
        <motion.div variants={itemVariants}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiStatCard
              icon={Users}
              title="Total Pengguna Terdaftar"
              description="Akun pengguna dalam sistem"
              value={formatNumber(kpis.total_users?.total)}
              badge="Akun Sistem"
              tone="emerald"
              onClick={() => setActiveModal('total_users')}
            />
            <KpiStatCard
              icon={BookOpen}
              title="Data Siswa Aktif"
              description="Santri & murid terdaftar"
              value={formatNumber(kpis.total_students?.total)}
              badge="Siswa"
              tone="sky"
              onClick={() => setActiveModal('total_students')}
            />
            <KpiStatCard
              icon={Building2}
              title="Data Pegawai & Guru"
              description="Pendidik & staf kependidikan"
              value={formatNumber(kpis.total_employees?.total)}
              badge="SDM"
              tone="teal"
              onClick={() => setActiveModal('total_employees')}
            />
            <KpiStatCard
              icon={CheckCircle2}
              title="Kelas Aktif Terkelola"
              description="Rombel aktif beroperasi"
              value={formatNumber(kpis.active_classes?.total)}
              badge="Kelas"
              tone="amber"
              onClick={() => navigate('/dashboard/master/kelas')}
            />
          </div>
        </motion.div>

        {/* ── Section 2: Quick Action Bar ── */}
        <motion.div
          variants={itemVariants}
          className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 sm:p-6 shadow-sm dark:bg-card-dark"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Sparkles className="size-5 text-white" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Aksi Pintas Operator Sekolah
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Akses cepat pemeliharaan master data dan otorisasi aplikasi
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard/master/siswa')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition cursor-pointer active:scale-95"
              >
                <Database className="size-3.5 text-white" />
                <span>Master Siswa</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard/master/kelas')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition cursor-pointer active:scale-95"
              >
                <CheckCircle2 className="size-3.5 text-white" />
                <span>Master Kelas</span>
              </button>
              {canManageSettings && (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/pengaturan')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white shadow-sm transition cursor-pointer active:scale-95"
                >
                  <Settings className="size-3.5 text-white" />
                  <span>Pengaturan Sistem</span>
                </button>
              )}
              {canManageHakAkses && (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/hak-akses')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer active:scale-95"
                >
                  <ShieldCheck className="size-3.5 text-white" />
                  <span>Hak Akses &amp; Peran</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/dashboard/notifications')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition cursor-pointer active:scale-95"
              >
                <Activity className="size-3.5 text-white" />
                <span>Riwayat Notifikasi</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* ── Section 3: Data Density Chart & Audit Log Table ── */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* Visual Analytics Chart */}
            <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-card-dark flex flex-col justify-between">
              <div>
                <div className="p-4 sm:p-5 flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20 dark:to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                      <BarChart3 className="size-4 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                        Volume Master Data
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        Kepadatan data tersimpan pada sistem
                      </p>
                    </div>
                  </div>
                </div>

                <div className="h-64 w-full p-4 sm:p-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.data_density || []}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="name" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (!active || !payload?.length) return null
                          return (
                            <div className="rounded-xl border-2 border-emerald-300 bg-white px-3 py-2 shadow-lg dark:border-emerald-700 dark:bg-slate-900">
                              <p className="text-xs font-black text-slate-900 dark:text-white">{label}</p>
                              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                Jumlah Record: {Number(payload[0]?.value ?? 0).toLocaleString('id-ID')}
                              </p>
                            </div>
                          )
                        }}
                      />
                      <Bar dataKey="total" fill="#10B981" radius={[6, 6, 0, 0]} name="Jumlah Record" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Audit Log Table Container */}
            <div className="lg:col-span-2 relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-card-dark">
              <div className="p-4 sm:p-5 flex items-center justify-between border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20 dark:to-transparent">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                    <FileText className="size-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Riwayat Aktivitas Operator
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Catatan riwayat pengubahan data dan otorisasi sistem
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <AppDataTable
                  data={tables.recent_activities || []}
                  columns={auditColumns}
                  keyField="id"
                  searchPlaceholder="Cari riwayat aktivitas operator..."
                  emptyTitle="Belum Ada Aktivitas Tercatat"
                  emptyDescription="Belum ada log aktivitas pengguna unit pada periode yang dipilih."
                  hasActiveFilters={hasActiveFilter}
                  onResetFilters={handleResetFilters}
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── KPI Detail Modal ── */}
        <ModalErrorBoundary onClose={() => setActiveModal(null)}>
          <KpiQuickViewModal
            type={activeModal}
            isOpen={Boolean(activeModal)}
            onClose={() => setActiveModal(null)}
            initialUnitId={unitObj?.id || user?.unit_id || user?.education_unit_id}
          />
        </ModalErrorBoundary>
      </motion.div>
    </PageContainer>
  )
}
