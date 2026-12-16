import React, { useState, useEffect, useMemo } from 'react'
import {
  useNavigate
} from 'react-router-dom'
import {
  FileText,
  ShieldCheck,
  Users,
  AlertTriangle,
  Plus,
  RefreshCw,
  Sparkles,
  Eye,
  BookOpen,
  ClipboardList,
  RotateCcw
} from 'lucide-react'

import {
  AppPageHeader,
  AppBreadcrumb,
  AppFilterBar,
  KpiStatCard,
  AppDataTable,
  AppBadge,
  AppButton,
  SectionHeader,
  PageContainer,
  HeroUiHeader,
  AppModal
} from '../components/app'
import CustomSelect from '../components/ui/CustomSelect'
import { Tooltip } from '../components/ui/tooltip'
import PageToolbarActions from '../components/app/PageToolbarActions'

import SkeletonDashboard from '../components/dashboard/SkeletonDashboard'
import ErrorState from '../components/dashboard/ErrorState'
import KpiQuickViewModal from '../components/KpiQuickViewModal'
import ModalErrorBoundary from '../components/common/ModalErrorBoundary'

import {
  managementDashboardService
} from '../services/managementDashboardService'

export default function GuruBkDashboardPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)
  const [activeModal, setActiveModal] = useState(null)
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [selectedCase, setSelectedCase] = useState(null)

  const fetchDashboard = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await managementDashboardService.getGuruBk()
      if (res && res.data) {
        setData(res.data)
      } else {
        setError('Format respon server tidak valid.')
      }
    } catch (err) {
      console.error('Failed to load Guru BK dashboard:', err)
      setError(err.response?.data?.message || 'Gagal memuat data dashboard Guru BK.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  if (loading && !data) return <SkeletonDashboard />
  if (error && !data) return <ErrorState message={error} onRetry={fetchDashboard} />

  const kpis = data?.kpis || {}
  const context = data?.context || {}
  const tables = data?.tables || {}
  const rawCases = Array.isArray(tables.cases) ? tables.cases : []

  const categoryOptions = useMemo(() => {
    const unique = [...new Set(rawCases.map((c) => c.category).filter(Boolean))]
    return unique
  }, [rawCases])

  const filteredCases = useMemo(() => {
    return rawCases.filter((row) => {
      if (priorityFilter !== 'all') {
        const p = String(row.priority || 'normal').toLowerCase()
        if (priorityFilter === 'high' && !['high', 'tinggi', 'urgent'].includes(p)) return false
        if (priorityFilter === 'medium' && !['medium', 'sedang', 'normal'].includes(p)) return false
        if (priorityFilter === 'low' && !['low', 'rendah'].includes(p)) return false
      }
      if (categoryFilter !== 'all' && String(row.category || '') !== categoryFilter) {
        return false
      }
      return true
    })
  }, [rawCases, priorityFilter, categoryFilter])

  const resetFilters = () => {
    setPriorityFilter('all')
    setCategoryFilter('all')
  }

  const formatPriorityLabel = (priority) => {
    const p = String(priority || '').toLowerCase()
    if (p === 'high' || p === 'tinggi' || p === 'urgent') return 'Tinggi'
    if (p === 'medium' || p === 'sedang') return 'Sedang'
    if (p === 'low' || p === 'rendah') return 'Rendah'
    return priority || 'Normal'
  }

  const formatNumber = (num) => (num !== undefined && num !== null ? Number(num).toLocaleString('id-ID') : '0')

  const caseColumns = [
    {
      key: 'student',
      label: 'Nama Siswa', sortable: true,
      render: (row) => <span className="font-extrabold text-slate-900 dark:text-white text-xs">{row.student?.full_name || 'Siswa'}</span>,
    },
    {
      key: 'category',
      label: 'Kategori', sortable: true,
      render: (row) => <AppBadge variant="info">{row.category || 'Konseling'}</AppBadge>,
    },
    {
      key: 'title',
      label: 'Judul Catatan', sortable: true,
      render: (row) => <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">{row.title || 'Catatan Pendampingan'}</span>,
    },
    {
      key: 'priority',
      label: 'Prioritas', sortable: true,
      render: (row) => {
        const p = String(row.priority || '').toLowerCase()
        const isHigh = p === 'tinggi' || p === 'high' || p === 'urgent'
        return (
          <AppBadge variant={isHigh ? 'danger' : 'warning'} dot>
            {formatPriorityLabel(row.priority)}
          </AppBadge>
        )
      },
    },
    {
      key: 'date',
      label: 'Tanggal', sortable: true,
      render: (row) => {
        const rawDate = row.date || row.created_at
        const formatted = rawDate
          ? new Date(rawDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
          : '-'
        return <span className="text-xs text-slate-500 font-medium">{formatted}</span>
      },
    },
    {
      key: 'aksi',
      label: 'Aksi',
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedCase(row)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-600 hover:text-white transition-all cursor-pointer"
        >
          <Eye className="h-3.5 w-3.5" /> Detail
        </button>
      ),
    },
  ]

  return (
    <PageContainer maxW="7xl">
      <div className="space-y-6 pb-12">
        {/* Breadcrumb Navigation */}
        <AppBreadcrumb items={[{ label: 'Dashboard Guru BK' }]} />

        {/* Modern Vivid Emerald HeroUI Header */}
        <HeroUiHeader
          icon={ShieldCheck}
          title="Dashboard Guru BK (Bimbingan Konseling)"
          tag={{ text: 'Konseling & Proteksi BK', icon: ShieldCheck }}
          description="Ruang pendampingan konseling dan penanganan catatan perilaku santri yang terproteksi dan rahasia."
          actions={
            <PageToolbarActions
              onRefresh={fetchDashboard}
              refreshLabel="Segarkan Data Konseling"
              refreshing={loading}
              onAdd={() => navigate('/portal-guru/workspace')}
              addLabel="Tambah Catatan Konseling Baru"
            />
          }
        />

        {/* Filter Bar */}
        <AppFilterBar label="Filter Kasus Konseling" onReset={resetFilters}>
          <div className="w-full sm:w-48">
            <CustomSelect
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              options={[
                { value: 'all', label: 'Semua Prioritas' },
                { value: 'high', label: 'Prioritas Tinggi' },
                { value: 'medium', label: 'Prioritas Sedang / Normal' },
                { value: 'low', label: 'Prioritas Rendah' },
              ]}
            />
          </div>
          <div className="w-full sm:w-52">
            <CustomSelect
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              options={[
                { value: 'all', label: 'Semua Kategori Kasus' },
                ...categoryOptions.map((cat) => ({ value: cat, label: cat })),
              ]}
            />
          </div>
          {(priorityFilter !== 'all' || categoryFilter !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border-2 border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold transition-all cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Filter
            </button>
          )}
        </AppFilterBar>

        {/* Primary KPI Grid */}
        <section className="space-y-3">
          <SectionHeader title="Kondisi Kasus & Pendampingan Konseling" subtitle="Total catatan konseling, siswa didampingi, dan kasus butuh tindak lanjut" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiStatCard
              title="Total Catatan Konseling"
              value={formatNumber(kpis.total_konseling?.total)}
              icon={FileText}
              tone="emerald"
              badge="Catatan BK"
              onClick={() => setActiveModal('total_konseling')}
            />
            <KpiStatCard
              title="Siswa Dalam Pendampingan"
              value={formatNumber(kpis.siswa_dalam_pendampingan?.total)}
              icon={Users}
              tone="blue"
              badge="Didampingi"
              onClick={() => setActiveModal('siswa_dalam_pendampingan')}
            />
            <KpiStatCard
              title="Butuh Tindak Lanjut"
              value={formatNumber(kpis.kasus_menunggu_tindak_lanjut?.total)}
              icon={AlertTriangle}
              tone="amber"
              badge="Menunggu"
              onClick={() => setActiveModal('kasus_menunggu_tindak_lanjut')}
            />
            <KpiStatCard
              title="Kasus Prioritas Tinggi"
              value={formatNumber(kpis.kasus_prioritas_tinggi?.total)}
              icon={AlertTriangle}
              tone="rose"
              badge="Prioritas"
              onClick={() => setActiveModal('kasus_prioritas_tinggi')}
            />
          </div>
        </section>

        {/* Security Banner */}
        <section className="flex items-center gap-3 p-4 rounded-xl border-2 border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="h-6 w-6 text-[#059669] dark:text-[#10B981] shrink-0" />
          <div className="text-xs">
            <span className="font-bold block text-sm">Proteksi Kerahasiaan Data BK Terjamin</span>
            Catatan konseling dan pendampingan siswa hanya dapat diakses oleh konselor / guru BK yang berwenang.
          </div>
        </section>

        {/* Quick Action Navigation */}
        <section className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent dark:from-emerald-950/50 dark:via-teal-950/20 dark:to-transparent">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs">
                <Sparkles className="size-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight">Aksi Cepat Guru BK</h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">Pintas penambahan dan penelusuran catatan konseling siswa</p>
              </div>
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/dashboard/tata-tertib')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Catat Pelanggaran / Pembinaan
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard/laporan-siswa')}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-4 py-2.5 text-xs font-bold text-emerald-800 transition-all cursor-pointer"
              >
                <Users className="h-4 w-4" /> Data & Profil Siswa
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard/mutabaah')}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-sky-200 bg-sky-50 hover:bg-sky-100 px-4 py-2.5 text-xs font-bold text-sky-800 transition-all cursor-pointer"
              >
                <BookOpen className="h-4 w-4" /> Pantau Mutaba'ah
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('total_konseling')}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-amber-200 bg-amber-50 hover:bg-amber-100 px-4 py-2.5 text-xs font-bold text-amber-800 transition-all cursor-pointer"
              >
                <ClipboardList className="h-4 w-4" /> Rekap Seluruh Kasus BK
              </button>
            </div>
          </div>
        </section>

        {/* Active Cases Table */}
        <section className="space-y-3">
          <AppDataTable
            title="Daftar Pendampingan / Catatan Konseling Terbaru"
            description="Informasi umum pendampingan siswa terdaftar"
            data={filteredCases}
            columns={caseColumns}
            keyField="id"
            searchableKeys={['student', 'category', 'title', 'priority', 'date', 'notes']}
            searchPlaceholder="Cari nama siswa, kategori, atau catatan konseling..."
          />
        </section>

        {/* Detail Kasus Konseling Modal */}
        <AppModal
          isOpen={Boolean(selectedCase)}
          onClose={() => setSelectedCase(null)}
          title="Detail Catatan Konseling Siswa"
          description="Rincian pendampingan bimbingan konseling terproteksi"
          icon={ShieldCheck}
          maxWidth="max-w-xl"
          variant="emerald"
        >
          {selectedCase && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-slate-50 p-3 dark:bg-slate-800/60 dark:border-emerald-800/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Nama Siswa</span>
                  <span className="font-extrabold text-slate-900 dark:text-white mt-0.5 block">{selectedCase.student?.full_name || 'Siswa'}</span>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-slate-50 p-3 dark:bg-slate-800/60 dark:border-emerald-800/60">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Kategori & Prioritas</span>
                  <span className="font-extrabold text-slate-900 dark:text-white mt-0.5 block">
                    {selectedCase.category || 'Konseling'} • {formatPriorityLabel(selectedCase.priority)}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-slate-50 p-3 dark:bg-slate-800/60 dark:border-emerald-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Judul Catatan</span>
                <span className="font-bold text-slate-900 dark:text-white mt-0.5 block">{selectedCase.title || '-'}</span>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-slate-50 p-3 dark:bg-slate-800/60 dark:border-emerald-800/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Isi / Tindak Lanjut</span>
                <p className="font-medium text-slate-700 dark:text-slate-200 mt-1 leading-relaxed">
                  {selectedCase.notes || selectedCase.description || selectedCase.content || 'Belum ada keterangan tambahan.'}
                </p>
              </div>
            </div>
          )}
        </AppModal>

        {/* KPI Detail Modal */}
        <ModalErrorBoundary onClose={() => setActiveModal(null)}>
          <KpiQuickViewModal
            type={activeModal}
            isOpen={Boolean(activeModal)}
            onClose={() => setActiveModal(null)}
          />
        </ModalErrorBoundary>
      </div>
    </PageContainer>
  )
}
