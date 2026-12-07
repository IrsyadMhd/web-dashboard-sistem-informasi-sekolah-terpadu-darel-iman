import React, { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Database,
  FileText,
  GitBranch,
  HardDrive,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  UserCheck,
  Wifi,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import PageContainer from '../components/app/PageContainer'
import AppBreadcrumb from '../components/app/AppBreadcrumb'
import { HeroUiHeader } from '../components/ui/HeroUiHeader'
import KpiStatCard from '../components/app/KpiStatCard'
import AppTabs from '../components/app/AppTabs'
import AppPagination from '../components/app/AppPagination'
import HeroUiFilterSelect from '../components/ui/HeroUiFilterSelect'
import { useDebounce } from '../hooks/useDebounce'
import systemMonitorService from '../services/systemMonitorService'

const SERVICE_ICON_MAP = {
  database: Database,
  cache: Cpu,
  queue: HardDrive,
  websocket: Wifi,
  sipdei: Radio,
  scheduler: CalendarClock,
}

const STATUS_BADGE = {
  healthy: {
    label: 'Normal',
    cls: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    dot: 'bg-emerald-500',
  },
  warning: {
    label: 'Perlu Perhatian',
    cls: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    dot: 'bg-amber-500',
  },
  error: {
    label: 'Gangguan',
    cls: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    dot: 'bg-rose-500',
  },
}

const LOG_LEVEL_STYLE = {
  ERROR: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
  WARNING: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  INFO: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
  DEBUG: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
}

function formatDateTimeId(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function SystemMonitorPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('health')
  const [autoRefresh, setAutoRefresh] = useState(false)

  // Logs tab state
  const [logFile, setLogFile] = useState('laravel.log')
  const [logLevel, setLogLevel] = useState('ALL')
  const [logSearch, setLogSearch] = useState('')
  const debouncedLogSearch = useDebounce(logSearch, 350)
  const [logPage, setLogPage] = useState(1)
  const [logPerPage, setLogPerPage] = useState(20)
  const [expandedLogId, setExpandedLogId] = useState(null)

  // Audit tab state
  const [auditSearch, setAuditSearch] = useState('')
  const debouncedAuditSearch = useDebounce(auditSearch, 350)
  const [auditStatus, setAuditStatus] = useState('all')
  const [auditPortal, setAuditPortal] = useState('all')
  const [auditPage, setAuditPage] = useState(1)
  const [auditPerPage, setAuditPerPage] = useState(10)

  const overviewQuery = useQuery({
    queryKey: ['system-monitor-overview'],
    queryFn: systemMonitorService.getOverview,
    staleTime: 15_000,
    refetchInterval: autoRefresh ? 30_000 : false,
  })

  const logsQuery = useQuery({
    queryKey: ['system-monitor-logs', logFile, logLevel, debouncedLogSearch, logPage, logPerPage],
    queryFn: () =>
      systemMonitorService.getLogs({
        file: logFile,
        level: logLevel,
        search: debouncedLogSearch || undefined,
        page: logPage,
        per_page: logPerPage,
      }),
    enabled: activeTab === 'logs',
    staleTime: 10_000,
    refetchInterval: autoRefresh && activeTab === 'logs' ? 30_000 : false,
  })

  const auditQuery = useQuery({
    queryKey: ['system-monitor-audit', debouncedAuditSearch, auditStatus, auditPortal, auditPage, auditPerPage],
    queryFn: () =>
      systemMonitorService.getAuditTrail({
        search: debouncedAuditSearch || undefined,
        status: auditStatus,
        portal_type: auditPortal === 'all' ? undefined : auditPortal,
        page: auditPage,
        per_page: auditPerPage,
      }),
    enabled: activeTab === 'audit',
    staleTime: 15_000,
    refetchInterval: autoRefresh && activeTab === 'audit' ? 30_000 : false,
  })

  const clearCacheMutation = useMutation({
    mutationFn: () => systemMonitorService.clearCache(),
    onSuccess: (res) => {
      toast.success(res?.message || 'Cache aplikasi berhasil dibersihkan.')
      queryClient.invalidateQueries({ queryKey: ['system-monitor-overview'] })
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal membersihkan cache.')
    },
  })

  const retryFailedMutation = useMutation({
    mutationFn: (jobId = 'all') => systemMonitorService.retryFailedJobs(jobId),
    onSuccess: (res) => {
      toast.success(res?.message || 'Antrean gagal berhasil dijalankan ulang.')
      queryClient.invalidateQueries({ queryKey: ['system-monitor-overview'] })
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Gagal menjalankan ulang antrean.')
    },
  })

  const overview = overviewQuery.data?.data || {}
  const kpi = overview.kpi || {}
  const services = overview.services || []
  const queueInfo = overview.queue || {}
  const scheduler = overview.scheduler || { tasks: [] }
  const systemInfo = overview.system || {}
  const gitInfo = systemInfo.git || {}
  const migrationInfo = systemInfo.migrations || {}

  const logsData = logsQuery.data?.data || {}
  const logItems = logsData.items || []
  const logMeta = logsData.meta || { current_page: 1, last_page: 1, total: 0, per_page: logPerPage }
  const logLevelCounts = logsData.level_counts || { ALL: 0, ERROR: 0, WARNING: 0, INFO: 0, DEBUG: 0 }
  const availableLogFiles = logsData.available_files || []

  const auditData = auditQuery.data?.data || {}
  const auditItems = auditData.items || []
  const auditMeta = auditData.meta || { current_page: 1, last_page: 1, total: 0, per_page: auditPerPage }
  const auditSummary = auditData.summary || {}
  const auditPortalTypes = auditData.portal_types || []

  const handleManualRefresh = () => {
    overviewQuery.refetch()
    if (activeTab === 'logs') logsQuery.refetch()
    if (activeTab === 'audit') auditQuery.refetch()
    toast.success('Memperbarui data monitoring secara langsung...')
  }

  const tabs = useMemo(
    () => [
      {
        id: 'health',
        label: 'Kesehatan Layanan',
        icon: Activity,
        badge: `${kpi.services_healthy ?? 0}/${kpi.services_total ?? 0}`,
      },
      {
        id: 'logs',
        label: 'Log Aplikasi',
        icon: FileText,
        badge: logLevelCounts.ERROR > 0 ? logLevelCounts.ERROR : undefined,
      },
      {
        id: 'scheduler',
        label: 'Jadwal Otomatis',
        icon: CalendarClock,
        badge: kpi.scheduled_tasks ?? 0,
      },
      {
        id: 'audit',
        label: 'Audit Aktivitas',
        icon: UserCheck,
      },
      {
        id: 'system',
        label: 'Versi & Migrasi',
        icon: Server,
        badge: migrationInfo.pending_count > 0 ? migrationInfo.pending_count : undefined,
      },
    ],
    [kpi.services_healthy, kpi.services_total, kpi.scheduled_tasks, logLevelCounts.ERROR, migrationInfo.pending_count]
  )

  const overallBadgeText =
    overview.overall_status === 'degraded'
      ? 'Ada Gangguan Layanan'
      : overview.overall_status === 'warning'
        ? 'Perlu Perhatian'
        : 'Semua Layanan Normal'

  return (
    <PageContainer className="space-y-6 pb-10">
      <AppBreadcrumb
        items={[
          { label: 'Pengaturan Sistem', href: '/dashboard/pengaturan' },
          { label: 'Monitoring Sistem & Log' },
        ]}
      />

      <HeroUiHeader
        title="Pusat Monitoring Sistem & Log"
        subtitle="Pantau kesehatan server, antrean background, jadwal otomatis, log error aplikasi, dan aktivitas login secara real-time tanpa membuka konsol VPS."
        icon={Activity}
        roleBadge={{ text: overallBadgeText, icon: Sparkles }}
        theme={overview.overall_status === 'degraded' ? 'rose' : overview.overall_status === 'warning' ? 'amber' : 'emerald'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-extrabold transition-all active:scale-95 cursor-pointer ${
                autoRefresh
                  ? 'bg-amber-500 text-white border-amber-600 shadow-sm hover:bg-amber-600'
                  : 'bg-slate-200 text-slate-800 border-slate-300 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 dark:hover:bg-slate-700'
              }`}
            >
              <Clock className="size-4" />
              <span>{autoRefresh ? 'Auto-Refresh: 30d' : 'Auto-Refresh: Mati'}</span>
            </button>
            <button
              type="button"
              onClick={() => clearCacheMutation.mutate()}
              disabled={clearCacheMutation.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-sky-600 bg-sky-600 px-3.5 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-sky-700 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <Trash2 className="size-4" />
              <span>{clearCacheMutation.isPending ? 'Membersihkan...' : 'Bersihkan Cache'}</span>
            </button>
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={overviewQuery.isFetching}
              className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-emerald-600 bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`size-4 ${overviewQuery.isFetching ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>
        }
      />

      {/* ── KPI Ringkasan Live ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiStatCard
          icon={ShieldCheck}
          title="Layanan Sehat"
          value={`${kpi.services_healthy ?? 0} / ${kpi.services_total ?? 0}`}
          description={`Pengecekan: ${formatDateTimeId(overview.checked_at)}`}
          badge={overview.overall_status === 'healthy' ? 'Stabil' : 'Cek Detail'}
          tone={overview.overall_status === 'degraded' ? 'rose' : overview.overall_status === 'warning' ? 'amber' : 'emerald'}
          onClick={() => setActiveTab('health')}
          ctaText="Lihat Layanan"
        />
        <KpiStatCard
          icon={HardDrive}
          title="Antrean & Job Gagal"
          value={`${kpi.queue_failed ?? 0}`}
          description={`${kpi.queue_pending ?? 0} antrean sedang menunggu diproses`}
          badge={(kpi.queue_failed ?? 0) > 0 ? 'Perlu Retry' : 'Bersih'}
          tone={(kpi.queue_failed ?? 0) > 0 ? 'rose' : 'teal'}
          onClick={() => setActiveTab('health')}
          ctaText="Kelola Antrean"
        />
        <KpiStatCard
          icon={CalendarClock}
          title="Tugas Terjadwal"
          value={`${kpi.scheduled_tasks ?? 0}`}
          description={`Zona waktu: ${scheduler.timezone || 'Asia/Jakarta'}`}
          badge="Otomatis"
          tone="sky"
          onClick={() => setActiveTab('scheduler')}
          ctaText="Lihat Jadwal"
        />
        <KpiStatCard
          icon={FileText}
          title="Ukuran Log Utama"
          value={`${kpi.log_size_mb ?? 0} MB`}
          description={`File: ${overview.logs_summary?.primary_file || 'laravel.log'}`}
          badge={`${overview.logs_summary?.total_files ?? 0} file`}
          tone="indigo"
          onClick={() => setActiveTab('logs')}
          ctaText="Buka Log"
        />
      </div>

      {/* ── Navigasi 5 Tab (Full-Width Centered Standard) ── */}
      <AppTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} fullWidth />

      {/* ── TAB 1: KESEHATAN LAYANAN ── */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.map((svc) => {
              const Icon = SERVICE_ICON_MAP[svc.key] || Server
              const badge = STATUS_BADGE[svc.status] || STATUS_BADGE.warning
              return (
                <div
                  key={svc.key}
                  className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{svc.name}</h3>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{svc.summary}</p>
                      </div>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${badge.cls}`}>
                      <span className={`size-2 rounded-full ${badge.dot}`} />
                      {badge.label}
                    </span>
                  </div>

                  {svc.details && (
                    <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-slate-900/60 p-3 text-xs space-y-1.5">
                      {Object.entries(svc.details)
                        .filter(([k]) => k !== 'recent_failed')
                        .map(([key, val]) => (
                          <div key={key} className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-500 dark:text-slate-400 capitalize">
                              {key.replace(/_/g, ' ')}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-200 text-right truncate max-w-[60%]">
                              {typeof val === 'boolean' ? (val ? 'Ya' : 'Tidak') : val ?? '—'}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Antrean Gagal (Failed Jobs) */}
          <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Antrean Gagal (Failed Jobs)
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Jika ada proses background yang gagal, Anda dapat menjalankannya ulang langsung dari sini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => retryFailedMutation.mutate('all')}
                disabled={retryFailedMutation.isPending || (queueInfo.failed_jobs ?? 0) === 0}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-black text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`size-4 ${retryFailedMutation.isPending ? 'animate-spin' : ''}`} />
                <span>Jalankan Ulang Semua ({queueInfo.failed_jobs ?? 0})</span>
              </button>
            </div>

            {(queueInfo.recent_failed || []).length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/30 p-4 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Tidak ada antrean gagal saat ini. Semua proses background berjalan bersih.</span>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
                <table className="w-full text-left text-xs">
                  <thead className="bg-emerald-50/80 dark:bg-emerald-950/40 text-slate-700 dark:text-slate-200 font-extrabold">
                    <tr>
                      <th className="px-4 py-3">Waktu Gagal</th>
                      <th className="px-4 py-3">Queue</th>
                      <th className="px-4 py-3">Ringkasan Error</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50">
                    {queueInfo.recent_failed.map((job) => (
                      <tr key={job.uuid || job.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-300">
                          {formatDateTimeId(job.failed_at)}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">{job.queue}</td>
                        <td className="px-4 py-3 font-mono text-[11px] text-rose-700 dark:text-rose-300 max-w-md truncate">
                          {job.exception_summary}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => retryFailedMutation.mutate(job.uuid)}
                            disabled={retryFailedMutation.isPending}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-amber-500 px-3 text-[11px] font-black text-white hover:bg-amber-600 active:scale-95 cursor-pointer"
                          >
                            <RotateCcw className="size-3.5" />
                            <span>Ulangi</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: LOG APLIKASI ── */}
      {activeTab === 'logs' && (
        <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/40 p-1">
              {['ALL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'].map((lvl) => {
                const active = logLevel === lvl
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setLogLevel(lvl)
                      setLogPage(1)
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-emerald-100/70 hover:text-emerald-800 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{lvl === 'ALL' ? 'Semua' : lvl}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        active
                          ? 'bg-white text-emerald-800'
                          : 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200'
                      }`}
                    >
                      {logLevelCounts[lvl] ?? 0}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {availableLogFiles.length > 0 && (
                <div className="w-full sm:w-52">
                  <HeroUiFilterSelect
                    ariaLabel="Pilih file log"
                    value={logFile}
                    onChange={(val) => {
                      setLogFile(String(val || 'laravel.log'))
                      setLogPage(1)
                    }}
                    options={availableLogFiles.map((f) => ({
                      value: f.name,
                      label: `${f.name} (${f.size_mb} MB)`,
                    }))}
                    placeholder="laravel.log"
                    icon={FileText}
                  />
                </div>
              )}

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-emerald-600" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => {
                    setLogSearch(e.target.value)
                    setLogPage(1)
                  }}
                  placeholder="Cari pesan error / endpoint..."
                  aria-label="Cari log aplikasi"
                  className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </div>

          {/* Log Entries */}
          {logsQuery.isLoading ? (
            <div className="py-10 text-center text-xs font-bold text-slate-500">Memuat log aplikasi terbaru...</div>
          ) : logItems.length === 0 ? (
            <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-slate-900/50 p-6 text-center text-xs font-bold text-slate-600 dark:text-slate-300">
              Tidak ada entri log yang cocok dengan filter saat ini.
            </div>
          ) : (
            <div className="space-y-2.5">
              {logItems.map((entry, idx) => {
                const rowKey = `${entry.id}-${idx}`
                const isExpanded = expandedLogId === rowKey
                const lvlCls = LOG_LEVEL_STYLE[entry.level_group] || LOG_LEVEL_STYLE.DEBUG
                return (
                  <div
                    key={rowKey}
                    className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 dark:bg-slate-900/60 p-3.5 transition-all"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${lvlCls}`}>
                          {entry.level}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {entry.timestamp}
                        </span>
                        <span className="rounded-md bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                          {entry.env}
                        </span>
                      </div>
                      {entry.context && (
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(isExpanded ? null : rowKey)}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                          <span>{isExpanded ? 'Tutup Detail' : 'Lihat Stack Trace'}</span>
                        </button>
                      )}
                    </div>
                    <p className="mt-2 font-mono text-xs font-semibold text-slate-800 dark:text-slate-100 break-words">
                      {entry.message}
                    </p>
                    {isExpanded && entry.context && (
                      <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-200">
                        {entry.context}
                      </pre>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <AppPagination
            currentPage={logMeta.current_page || logPage}
            totalPages={logMeta.last_page || 1}
            totalItems={logMeta.total || 0}
            itemsPerPage={logPerPage}
            onPageChange={(p) => setLogPage(p)}
            onItemsPerPageChange={(val) => {
              setLogPerPage(val === 'all' ? 100 : Number(val))
              setLogPage(1)
            }}
          />
        </div>
      )}

      {/* ── TAB 3: JADWAL OTOMATIS ── */}
      {activeTab === 'scheduler' && (
        <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
              Jadwal Tugas Otomatis Sistem (Artisan Scheduler)
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Daftar seluruh perintah otomatis yang terdaftar dan waktu eksekusi berikutnya secara dinamis (Zona waktu:{' '}
              <span className="font-bold text-emerald-700 dark:text-emerald-300">{scheduler.timezone}</span>).
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50/80 dark:bg-emerald-950/40 text-slate-700 dark:text-slate-200 font-extrabold">
                <tr>
                  <th className="px-4 py-3">Perintah Tugas</th>
                  <th className="px-4 py-3">Ekspresi Cron</th>
                  <th className="px-4 py-3">Eksekusi Berikutnya</th>
                  <th className="px-4 py-3">Hitung Mundur</th>
                  <th className="px-4 py-3">Proteksi Overlap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50">
                {(scheduler.tasks || []).map((task, idx) => (
                  <tr key={`${task.command}-${idx}`} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 font-mono font-bold text-slate-800 dark:text-slate-100">
                        <Terminal className="size-4 shrink-0 text-emerald-600" />
                        <span>{task.command}</span>
                      </div>
                      {task.description && (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{task.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {task.expression}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {formatDateTimeId(task.next_run_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-sky-100 dark:bg-sky-950/60 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-800 dark:text-sky-300">
                        {task.next_run_human || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                          task.without_overlapping
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {task.without_overlapping ? 'Aktif' : 'Standar'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 4: AUDIT AKTIVITAS PENGGUNA ── */}
      {activeTab === 'audit' && (
        <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-1.5 text-emerald-800 dark:text-emerald-300">
                24 Jam: {auditSummary.total_24h ?? 0} aktivitas
              </span>
              <span className="rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800/60 px-3 py-1.5 text-sky-800 dark:text-sky-300">
                Pengguna Unik: {auditSummary.unique_users_24h ?? 0}
              </span>
              <span className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800/60 px-3 py-1.5 text-rose-800 dark:text-rose-300">
                Gagal Login: {auditSummary.failed_24h ?? 0}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-full sm:w-40">
                <HeroUiFilterSelect
                  ariaLabel="Filter status login"
                  value={auditStatus}
                  onChange={(val) => {
                    setAuditStatus(String(val || 'all'))
                    setAuditPage(1)
                  }}
                  options={[
                    { value: 'all', label: 'Semua Status' },
                    { value: 'success', label: 'Berhasil' },
                    { value: 'failed', label: 'Gagal' },
                  ]}
                  placeholder="Semua Status"
                  icon={ShieldCheck}
                />
              </div>

              {auditPortalTypes.length > 0 && (
                <div className="w-full sm:w-44">
                  <HeroUiFilterSelect
                    ariaLabel="Filter portal"
                    value={auditPortal}
                    onChange={(val) => {
                      setAuditPortal(String(val || 'all'))
                      setAuditPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'Semua Portal' },
                      ...auditPortalTypes.map((p) => ({ value: p, label: p })),
                    ]}
                    placeholder="Semua Portal"
                    icon={Server}
                  />
                </div>
              )}

              <div className="relative w-full sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-emerald-600" />
                <input
                  type="search"
                  value={auditSearch}
                  onChange={(e) => {
                    setAuditSearch(e.target.value)
                    setAuditPage(1)
                  }}
                  placeholder="Cari nama, email, IP..."
                  aria-label="Cari audit aktivitas"
                  className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-emerald-200/80 dark:border-emerald-800/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50/80 dark:bg-emerald-950/40 text-slate-700 dark:text-slate-200 font-extrabold">
                <tr>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Pengguna</th>
                  <th className="px-4 py-3">Unit</th>
                  <th className="px-4 py-3">Portal</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50">
                {auditQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center font-bold text-slate-500">
                      Memuat riwayat aktivitas pengguna...
                    </td>
                  </tr>
                ) : auditItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center font-bold text-slate-500">
                      Belum ada riwayat aktivitas untuk filter ini.
                    </td>
                  </tr>
                ) : (
                  auditItems.map((item) => (
                    <tr key={item.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-300">
                        {formatDateTimeId(item.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{item.user_name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.user_email}</div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">{item.unit_name}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          {item.portal_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {item.ip_address || '—'}
                      </td>
                      <td className="px-4 py-3">
                        {item.status === 'success' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="size-3.5" />
                            Berhasil
                          </span>
                        ) : (
                          <span
                            title={item.failure_reason || 'Gagal login'}
                            className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950/60 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800 dark:text-rose-300"
                          >
                            <XCircle className="size-3.5" />
                            Gagal
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <AppPagination
            currentPage={auditMeta.current_page || auditPage}
            totalPages={auditMeta.last_page || 1}
            totalItems={auditMeta.total || 0}
            itemsPerPage={auditPerPage}
            onPageChange={(p) => setAuditPage(p)}
            onItemsPerPageChange={(val) => {
              setAuditPerPage(val === 'all' ? 100 : Number(val))
              setAuditPage(1)
            }}
          />
        </div>
      )}

      {/* ── TAB 5: VERSI, DEPLOY & MIGRASI ── */}
      {activeTab === 'system' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Info Runtime & Git */}
          <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <GitBranch className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Informasi Runtime & Rilis</h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Konfigurasi lingkungan aktif dan identitas kode terbaru di server.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-slate-900/60 p-4 text-xs space-y-2.5">
              {[
                ['Aplikasi', systemInfo.app_name],
                ['Environment', (systemInfo.app_env || '').toUpperCase()],
                ['Debug Mode', systemInfo.app_debug ? 'Aktif (Development)' : 'Nonaktif (Aman)'],
                ['Versi PHP', systemInfo.php_version],
                ['Versi Laravel', systemInfo.laravel_version],
                ['Waktu Server', formatDateTimeId(systemInfo.server_time)],
                ['Branch Git', gitInfo.available ? gitInfo.branch || '—' : 'Tidak terdeteksi (.git tidak ada)'],
                ['Commit Terakhir', gitInfo.commit_short ? `${gitInfo.commit_short} — ${gitInfo.commit_message || ''}` : '—'],
                ['Tanggal Commit', formatDateTimeId(gitInfo.commit_date)],
              ].map(([label, val]) => (
                <div key={label} className="flex items-start justify-between gap-3 border-b border-emerald-100/70 dark:border-emerald-900/40 pb-2 last:border-b-0 last:pb-0">
                  <span className="font-semibold text-slate-500 dark:text-slate-400 shrink-0">{label}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 text-right break-words">{val || '—'}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Status Migrasi Database */}
          <div className="rounded-[22px] border-2 border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[#1B2433] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                  <Database className="size-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Status Migrasi Database</h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {migrationInfo.executed_count ?? 0} dari {migrationInfo.total_files ?? 0} file migrasi telah dijalankan.
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                  (migrationInfo.pending_count ?? 0) > 0
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {(migrationInfo.pending_count ?? 0) > 0 ? (
                  <>
                    <AlertTriangle className="size-3.5" />
                    {migrationInfo.pending_count} Belum Dijalankan
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5" />
                    Sinkron
                  </>
                )}
              </span>
            </div>

            {(migrationInfo.pending || []).length > 0 && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs space-y-1">
                <div className="font-black text-amber-900 dark:text-amber-200">Migrasi Menunggu Eksekusi:</div>
                {migrationInfo.pending.map((name) => (
                  <div key={name} className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                    • {name}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300">10 Migrasi Terakhir Dijalankan</div>
              <div className="max-h-64 overflow-y-auto rounded-xl border border-emerald-100 dark:border-emerald-900/60 divide-y divide-emerald-100/70 dark:divide-emerald-900/40">
                {(migrationInfo.latest_executed || []).map((m) => (
                  <div key={m.migration} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                      {m.migration}
                    </span>
                    <span className="shrink-0 rounded-md bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 text-[10px] font-black text-emerald-800 dark:text-emerald-300">
                      Batch #{m.batch}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  )
}
