import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Send,
  FileText,
  RefreshCcw,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Eye,
  Pencil,
  Trash2,
  Building2,
  Sparkles,
  X,
  Save,
  Loader2,
} from 'lucide-react'
import { divisiPendidikanWorkspaceService } from '../../services/divisiPendidikanWorkspaceService'
import { useAuthStore } from '../../stores/authStore'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast, IconButton } from '../app'
import AppDataTable from '../app/AppDataTable'
import AppModal from '../app/AppModal'
import HeroUiFilterSelect from '../ui/HeroUiFilterSelect'
import { Badge } from '@/components/ui/badge'
import { IconInput, IconTextarea } from '@/components/ui/IconField'

const TARGET_OPTIONS = [
  { value: 'divisi_pendidikan', label: 'Divisi Pendidikan' },
  { value: 'pengurus_yayasan', label: 'Pengurus Yayasan' },
  { value: 'keduanya', label: 'Divisi Pendidikan & Pengurus Yayasan' },
]

const KATEGORI_OPTIONS = [
  { value: 'Laporan Bulanan Unit', label: 'Laporan Bulanan Unit' },
  { value: 'Laporan Kinerja Manajerial', label: 'Laporan Kinerja Manajerial' },
  { value: 'Eskalasi SDM & Guru', label: 'Eskalasi SDM & Guru' },
  { value: 'Eskalasi Kedisiplinan / BK', label: 'Eskalasi Kedisiplinan / BK' },
  { value: 'Pengajuan Program / Sarpras', label: 'Pengajuan Program / Sarpras' },
]

const PRIORITAS_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'penting', label: 'Penting' },
  { value: 'mendesak', label: 'Mendesak / Segera' },
]

const BULAN_OPTIONS = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },

  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },

]

function resolveStatusBadge(status) {
  const s = String(status || 'menunggu').toLowerCase()
  if (s === 'disetujui') {
    return <Badge color="success" size="sm">Disetujui</Badge>
  }
  if (s === 'revisi') {
    return <Badge color="warning" size="sm">Perlu Revisi</Badge>
  }
  if (s === 'draf') {
    return <Badge color="gray" size="sm">Draf</Badge>
  }
  return <Badge color="blue" size="sm">Menunggu Reviu</Badge>
}

function resolveTargetLabel(target) {
  const found = TARGET_OPTIONS.find((opt) => opt.value === target)
  return found?.label || 'Divisi Pendidikan'
}

export default function PrincipalReportEscalationSection({ unitId = null, unitName = '' }) {
  const { user } = useAuthStore()
  const toast = useToast()

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)
  const [statusFilter, setStatusFilter] = useState('all')
  const [targetFilter, setTargetFilter] = useState('all')

  const [formOpen, setFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [saving, setSaving] = useState(false)
  const [detailItem, setDetailItem] = useState(null)

  const currentMonth = String(new Date().getMonth() + 1)
  const currentYear = String(new Date().getFullYear())

  const [form, setForm] = useState({
    judul_laporan: '',
    kategori_laporan: 'Laporan Bulanan Unit',
    target_penerima: 'divisi_pendidikan',
    prioritas: 'normal',
    bulan: currentMonth,
    tahun: currentYear,
    ringkasan_laporan: '',
    tindak_lanjut: '',
  })

  const effectiveUnitId = unitId || user?.education_unit_id || user?.employee?.education_unit_id || undefined

  const loadReports = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await divisiPendidikanWorkspaceService.getLaporanReviewList({
        unit_id: effectiveUnitId,
        status_validasi: statusFilter !== 'all' ? statusFilter : undefined,
        search: debouncedSearch || undefined,
      })
      setItems(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.response?.data?.message || 'Gagal memuat daftar laporan unit.')
    } finally {
      setLoading(false)
    }
  }, [effectiveUnitId, statusFilter, debouncedSearch])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const filteredItems = useMemo(() => {
    if (targetFilter === 'all') return items
    return items.filter((item) => (item?.data_tambahan?.target_penerima || 'divisi_pendidikan') === targetFilter)
  }, [items, targetFilter])

  const statusCounts = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const s = String(item.status_validasi || 'menunggu').toLowerCase()
        acc.all += 1
        if (s === 'disetujui') acc.disetujui += 1
        else if (s === 'revisi') acc.revisi += 1
        else acc.menunggu += 1
        return acc
      },
      { all: 0, menunggu: 0, revisi: 0, disetujui: 0 }
    )
  }, [items])

  const openCreateModal = () => {
    setEditingItem(null)
    setForm({
      judul_laporan: '',
      kategori_laporan: 'Laporan Bulanan Unit',
      target_penerima: 'divisi_pendidikan',
      prioritas: 'normal',
      bulan: currentMonth,
      tahun: currentYear,
      ringkasan_laporan: '',
      tindak_lanjut: '',
    })
    setFormOpen(true)
  }

  const openEditModal = (row) => {
    setEditingItem(row)
    setForm({
      judul_laporan: row.judul || row.judul_laporan || '',
      kategori_laporan: row.kategori_laporan || 'Laporan Bulanan Unit',
      target_penerima: row.data_tambahan?.target_penerima || 'divisi_pendidikan',
      prioritas: row.data_tambahan?.prioritas || 'normal',
      bulan: String(row.bulan || currentMonth),
      tahun: String(row.tahun || currentYear),
      ringkasan_laporan: row.ringkasan_laporan || '',
      tindak_lanjut: row.tindak_lanjut || '',
    })
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.judul_laporan.trim() || !form.ringkasan_laporan.trim()) {
      toast.warning('Data Belum Lengkap', 'Judul laporan dan ringkasan isi laporan wajib diisi.')
      return
    }

    setSaving(true)
    const bulanLabel = BULAN_OPTIONS.find((b) => b.value === String(form.bulan))?.label || form.bulan
    const payload = {
      unit_id: effectiveUnitId,
      judul_laporan: form.judul_laporan.trim(),
      kategori_laporan: form.kategori_laporan,
      periode: `${bulanLabel} ${form.tahun}`,
      bulan: Number(form.bulan),
      tahun: Number(form.tahun),
      ringkasan_laporan: form.ringkasan_laporan.trim(),
      tindak_lanjut: form.tindak_lanjut.trim() || null,
      status_validasi: 'menunggu',
      data_tambahan: {
        target_penerima: form.target_penerima,
        prioritas: form.prioritas,
        unit_name: unitName || undefined,
      },
    }

    try {
      if (editingItem?.id) {
        await divisiPendidikanWorkspaceService.resubmitLaporanUnit(editingItem.id, payload)
        toast.success('Laporan Dikirim Ulang', 'Perbaikan laporan berhasil dikirim ke Divisi Pendidikan / Pengurus Yayasan.')
      } else {
        await divisiPendidikanWorkspaceService.saveLaporanReview(payload)
        toast.success('Laporan Terkirim', 'Laporan / eskalasi berhasil dikirim dan notifikasi telah diteruskan.')
      }
      setFormOpen(false)
      loadReports()
    } catch (err) {
      toast.error('Gagal Mengirim', err?.response?.data?.message || 'Terjadi kesalahan saat menyimpan laporan.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row) => {
    try {
      await divisiPendidikanWorkspaceService.deleteLaporanReview(row.id)
      toast.success('Laporan Dihapus', `Laporan "${row.judul || row.kode_laporan}" berhasil dihapus.`)
      loadReports()
    } catch (err) {
      toast.error('Gagal Menghapus', err?.response?.data?.message || 'Tidak dapat menghapus laporan ini.')
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'judul',
        label: 'Laporan & Kode',
        render: (row) => (
          <div className="min-w-0 max-w-xs">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate" title={row.judul}>
              {row.judul}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                {row.kode_laporan}
              </span>
              <span className="text-[10px] text-slate-400">•</span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {row.periode}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: 'kategori_laporan',
        label: 'Kategori & Tujuan',
        render: (row) => {
          const target = row.data_tambahan?.target_penerima || 'divisi_pendidikan'
          const prioritas = row.data_tambahan?.prioritas || 'normal'
          return (
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{row.kategori_laporan}</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge color="cyan" size="sm">{resolveTargetLabel(target)}</Badge>
                {prioritas === 'mendesak' && <Badge color="error" size="sm">Mendesak</Badge>}
                {prioritas === 'penting' && <Badge color="warning" size="sm">Penting</Badge>}
              </div>
            </div>
          )
        },
      },
      {
        key: 'catatan_divisi',
        label: 'Tanggapan / Catatan',
        render: (row) => (
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 max-w-sm">
            {row.catatan_divisi || 'Menunggu tinjauan Divisi Pendidikan / Yayasan.'}
          </p>
        ),
      },
      {
        key: 'status_validasi',
        label: 'Status',
        render: (row) => (
          <div className="space-y-1">
            {resolveStatusBadge(row.status_validasi)}
            <p className="text-[10px] text-slate-400">{row.tanggal_kirim}</p>
          </div>
        ),
      },
    ],
    []
  )

  return (
    <section aria-labelledby="heading-laporan-divisi" className="space-y-4">
      <AppDataTable
        title="Laporan Unit & Eskalasi ke Divisi Pendidikan / Yayasan"
        description="Kirim laporan bulanan unit, catatan eskalasi SDM/kesiswaan, dan pantau status tanggapan secara real-time."
        icon={Send}
        countLabel={`${filteredItems.length} laporan`}
        actionColumnLabel=""
        columns={columns}
        data={filteredItems}
        isLoading={loading}
        isError={Boolean(error)}
        errorTitle="Gagal Memuat Laporan Unit"
        errorMessage={error}
        onRetry={loadReports}
        isEmpty={!loading && !error && filteredItems.length === 0}
        emptyTitle="Belum Ada Laporan Terkirim"
        emptyDescription="Klik tombol + di kanan atas untuk mengirim laporan bulanan unit atau eskalasi ke Divisi Pendidikan / Pengurus Yayasan."
        clientPagination
        clientPageSize={10}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Cari judul, kode laporan, atau catatan tanggapan..."
        hasActiveFilters={Boolean(search || statusFilter !== 'all' || targetFilter !== 'all')}
        onResetFilters={() => {
          setSearch('')
          setStatusFilter('all')
          setTargetFilter('all')
        }}
        onRowClick={(row) => setDetailItem(row)}
        onView={(row) => setDetailItem(row)}
        onEdit={(row) => openEditModal(row)}
        canEdit={(row) => ['revisi', 'draf', 'menunggu'].includes(String(row.status_validasi || '').toLowerCase())}
        onDelete={handleDelete}
        canDelete={(row) => ['draf', 'menunggu', 'revisi'].includes(String(row.status_validasi || '').toLowerCase())}
        actions={
          <div className="flex items-center gap-2.5 flex-nowrap shrink-0 py-1">
            <IconButton
              icon={RefreshCcw}
              variant="view"
              size="md"
              className="!bg-sky-600 hover:!bg-sky-700 !text-white !border-0 shadow-xs"
              onClick={loadReports}
              tooltip="Segarkan Status Laporan"
              aria-label="Segarkan Status Laporan"
            />
            <IconButton
              icon={Plus}
              variant="primary"
              size="md"
              onClick={openCreateModal}
              tooltip="Kirim Laporan / Eskalasi Baru"
              aria-label="Kirim Laporan / Eskalasi Baru"
            />
          </div>
        }
        filters={
          <div className="flex flex-wrap items-center gap-2.5 w-full">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs flex-wrap">
              {[
                { id: 'all', label: 'Semua', count: statusCounts.all },
                { id: 'menunggu', label: 'Menunggu', count: statusCounts.menunggu },
                { id: 'revisi', label: 'Perlu Revisi', count: statusCounts.revisi },
                { id: 'disetujui', label: 'Disetujui', count: statusCounts.disetujui },
              ].map((tab) => {
                const isActive = statusFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-xs active:scale-95'
                        : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                        isActive
                          ? 'bg-white text-emerald-800'
                          : 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            <HeroUiFilterSelect
              value={targetFilter}
              onChange={setTargetFilter}
              options={[{ value: 'all', label: 'Semua Tujuan' }, ...TARGET_OPTIONS]}
              placeholder="Semua Tujuan"
              icon={Building2}
              ariaLabel="Filter tujuan pengiriman"
              size="sm"
              className="w-full sm:w-auto min-w-[200px]"
            />
          </div>
        }
      />

      {/* Modal Form Kirim / Perbaiki Laporan Unit */}
      <AppModal
        isOpen={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editingItem ? 'Perbaiki & Kirim Ulang Laporan' : 'Kirim Laporan / Eskalasi Unit'}
        badge={editingItem ? 'Revisi Unit' : 'Kirim Resmi'}
        description="Laporan akan tercatat di database dan mengirim notifikasi ke Divisi Pendidikan / Pengurus Yayasan tujuan."
        icon={Send}
        maxWidth="max-w-2xl"
        disableBackdropClose={saving}
        hideCloseButton={saving}
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setFormOpen(false)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700 disabled:opacity-50"
            >
              <X className="size-4" />
              <span>Batal</span>
            </button>
            <button
              type="submit"
              form="principal-report-form"
              disabled={saving}
              className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              <span>{saving ? 'Mengirim...' : editingItem ? 'Kirim Ulang Laporan' : 'Kirim Laporan'}</span>
            </button>
          </>
        }
      >
        <form id="principal-report-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Judul Laporan / Eskalasi <span className="text-rose-500">*</span>
            </label>
            <IconInput
              type="text"
              required
              value={form.judul_laporan}
              onChange={(e) => setForm({ ...form, judul_laporan: e.target.value })}
              placeholder="Contoh: Laporan Kinerja Akademik & Kehadiran Guru November 2026"
              className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Tujuan Pengiriman
              </label>
              <HeroUiFilterSelect
                value={form.target_penerima}
                onChange={(val) => setForm({ ...form, target_penerima: val })}
                options={TARGET_OPTIONS}
                icon={Building2}
                ariaLabel="Tujuan pengiriman laporan"
                size="lg"
                className="w-full"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Kategori Laporan
              </label>
              <HeroUiFilterSelect
                value={form.kategori_laporan}
                onChange={(val) => setForm({ ...form, kategori_laporan: val })}
                options={KATEGORI_OPTIONS}
                icon={FileText}
                ariaLabel="Kategori laporan"
                size="lg"
                className="w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">Bulan</label>
              <HeroUiFilterSelect
                value={form.bulan}
                onChange={(val) => setForm({ ...form, bulan: val })}
                options={BULAN_OPTIONS}
                ariaLabel="Bulan laporan"
                size="lg"
                className="w-full"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">Tahun</label>
              <IconInput
                type="number"
                min={2020}
                max={2035}
                value={form.tahun}
                onChange={(e) => setForm({ ...form, tahun: e.target.value })}
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">Prioritas</label>
              <HeroUiFilterSelect
                value={form.prioritas}
                onChange={(val) => setForm({ ...form, prioritas: val })}
                options={PRIORITAS_OPTIONS}
                ariaLabel="Prioritas laporan"
                size="lg"
                className="w-full"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Ringkasan & Isi Laporan <span className="text-rose-500">*</span>
            </label>
            <IconTextarea
              required
              rows={4}
              value={form.ringkasan_laporan}
              onChange={(e) => setForm({ ...form, ringkasan_laporan: e.target.value })}
              placeholder="Tuliskan capaian unit, kondisi kehadiran guru/siswa, kendala, atau hal yang perlu perhatian Divisi Pendidikan / Yayasan..."
              className="w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Usulan Tindak Lanjut (Opsional)
            </label>
            <IconTextarea
              rows={2}
              value={form.tindak_lanjut}
              onChange={(e) => setForm({ ...form, tindak_lanjut: e.target.value })}
              placeholder="Rekomendasi atau permohonan dukungan dari Divisi Pendidikan / Yayasan..."
              className="w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 p-3.5 text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed placeholder-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            />
          </div>
        </form>
      </AppModal>

      {/* Modal Detail & Tanggapan Laporan */}
      <AppModal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.judul || 'Detail Laporan Unit'}
        badge={detailItem?.kode_laporan || 'Detail'}
        description={`Periode: ${detailItem?.periode || '-'} | Dikirim: ${detailItem?.tanggal_kirim || '-'}`}
        icon={Eye}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDetailItem(null)}
              className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700"
            >
              <span>Tutup</span>
            </button>
            {detailItem && ['revisi', 'draf', 'menunggu'].includes(String(detailItem.status_validasi || '').toLowerCase()) && (
              <button
                type="button"
                onClick={() => {
                  const targetRow = detailItem
                  setDetailItem(null)
                  openEditModal(targetRow)
                }}
                className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20"
              >
                <Pencil className="size-3.5" />
                <span>Perbaiki / Kirim Ulang</span>
              </button>
            )}
          </>
        }
      >
        {detailItem && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 p-3 bg-emerald-50/40 dark:bg-emerald-950/20">
                <p className="text-[10px] font-bold uppercase text-slate-500">Tujuan</p>
                <p className="mt-1 font-extrabold text-slate-800 dark:text-white">
                  {resolveTargetLabel(detailItem.data_tambahan?.target_penerima)}
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 p-3 bg-emerald-50/40 dark:bg-emerald-950/20">
                <p className="text-[10px] font-bold uppercase text-slate-500">Kategori</p>
                <p className="mt-1 font-extrabold text-slate-800 dark:text-white">{detailItem.kategori_laporan}</p>
              </div>
              <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 p-3 bg-emerald-50/40 dark:bg-emerald-950/20">
                <p className="text-[10px] font-bold uppercase text-slate-500">Status</p>
                <div className="mt-1">{resolveStatusBadge(detailItem.status_validasi)}</div>
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 p-4 space-y-2 bg-white dark:bg-slate-900">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Ringkasan Laporan
              </p>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {detailItem.ringkasan_laporan}
              </p>
              {detailItem.tindak_lanjut && (
                <div className="pt-2 border-t border-emerald-100 dark:border-emerald-900/50">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Usulan Tindak Lanjut</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {detailItem.tindak_lanjut}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 p-4 bg-slate-50 dark:bg-slate-900/70">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Catatan Tanggapan Divisi Pendidikan / Yayasan {detailItem.pemeriksa ? `(${detailItem.pemeriksa})` : ''}
              </p>
              <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                {detailItem.catatan_divisi || 'Belum ada catatan tanggapan.'}
              </p>
            </div>
          </div>
        )}
      </AppModal>
    </section>
  )
}

