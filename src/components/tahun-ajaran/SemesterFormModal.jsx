import React, { useState, useEffect, useMemo } from 'react'
import {
  CalendarDays,
  Calendar,
  FileText,
  X,
  Sparkles,
  Pencil,
  ShieldCheck,
  Power,
  Save,
  Loader2,
  Layers,
  AlertTriangle,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { AppInput, AppDatePicker, AppTextarea } from '../app'
import AppModal from '../app/AppModal'
import HeroUiFilterSelect from '../ui/HeroUiFilterSelect'

export default function SemesterFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  academicYears = [],
  defaultAcademicYearId = '',
  isSubmitting = false,
}) {
  const isEdit = Boolean(initialData?.id)

  const [formData, setFormData] = useState({
    academic_year_id: '',
    sequence: '1',
    name: '',
    start_date: '',
    end_date: '',
    is_active: false,
    keterangan: '',
  })

  const [errors, setErrors] = useState({})

  const selectedYear = useMemo(
    () => academicYears.find((y) => String(y.id) === String(formData.academic_year_id)) || null,
    [academicYears, formData.academic_year_id]
  )

  const toYmd = (val) => {
    if (!val) return ''
    const str = String(val).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str
    const d = new Date(str)
    if (Number.isNaN(d.getTime())) return str.slice(0, 10)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const computeSuggestedDates = (yearObj, seq) => {
    const ayStart = toYmd(yearObj?.start_date)
    const ayEnd = toYmd(yearObj?.end_date)
    if (!ayStart || !ayEnd) {
      return { start_date: '', end_date: '' }
    }
    const startYear = Number(ayStart.slice(0, 4))
    const endYear = Number(ayEnd.slice(0, 4))
    if (String(seq) === '1') {
      const midEnd = `${startYear}-12-31`
      return {
        start_date: ayStart,
        end_date: midEnd <= ayEnd ? midEnd : ayEnd,
      }
    }
    const midStart = `${endYear}-01-01`
    return {
      start_date: midStart >= ayStart ? midStart : ayStart,
      end_date: ayEnd,
    }
  }

  useEffect(() => {
    if (!isOpen) return
    if (initialData) {
      setFormData({
        academic_year_id: initialData.academic_year_id || '',
        sequence: String(initialData.sequence || 1),
        name: initialData.name || '',
        start_date: initialData.start_date || '',
        end_date: initialData.end_date || '',
        is_active: Boolean(initialData.is_active),
        keterangan: initialData.keterangan || initialData.metadata?.keterangan || '',
      })
    } else {
      const targetYear =
        academicYears.find((y) => String(y.id) === String(defaultAcademicYearId)) ||
        academicYears.find((y) => y.is_active) ||
        academicYears[0] ||
        null
      const seq = '1'
      const suggested = computeSuggestedDates(targetYear, seq)
      setFormData({
        academic_year_id: targetYear?.id || '',
        sequence: seq,
        name: targetYear?.name ? `Semester Ganjil ${targetYear.name}` : 'Semester Ganjil',
        start_date: suggested.start_date,
        end_date: suggested.end_date,
        is_active: false,
        keterangan: '',
      })
    }
    setErrors({})
  }, [initialData, isOpen, academicYears, defaultAcademicYearId])

  const handleYearOrSequenceChange = (nextYearId, nextSeq) => {
    const yearObj = academicYears.find((y) => String(y.id) === String(nextYearId)) || null
    const label = String(nextSeq) === '2' ? 'Genap' : 'Ganjil'
    const nextPatch = {
      academic_year_id: nextYearId,
      sequence: String(nextSeq),
    }

    if (!isEdit) {
      const suggested = computeSuggestedDates(yearObj, nextSeq)
      nextPatch.name = yearObj?.name ? `Semester ${label} ${yearObj.name}` : `Semester ${label}`
      nextPatch.start_date = suggested.start_date
      nextPatch.end_date = suggested.end_date
    }

    if (!yearObj?.is_active) {
      nextPatch.is_active = false
    }

    setFormData((prev) => ({ ...prev, ...nextPatch }))
    setErrors({})
  }

  const validate = () => {
    const errs = {}
    if (!formData.academic_year_id) {
      errs.academic_year_id = 'Tahun ajaran wajib dipilih.'
    }
    if (!formData.name || !formData.name.trim()) {
      errs.name = 'Nama semester wajib diisi.'
    }
    if (!formData.start_date) {
      errs.start_date = 'Tanggal mulai wajib diisi.'
    }
    if (!formData.end_date) {
      errs.end_date = 'Tanggal selesai wajib diisi.'
    }
    if (formData.start_date && formData.end_date && formData.start_date >= formData.end_date) {
      errs.end_date = 'Tanggal selesai harus setelah tanggal mulai.'
    }
    const ayStart = toYmd(selectedYear?.start_date)
    const ayEnd = toYmd(selectedYear?.end_date)
    if (ayStart && formData.start_date && formData.start_date < ayStart) {
      errs.start_date = `Tanggal mulai tidak boleh sebelum ${ayStart}.`
    }
    if (ayEnd && formData.end_date && formData.end_date > ayEnd) {
      errs.end_date = `Tanggal selesai tidak boleh melewati ${ayEnd}.`
    }
    if (formData.is_active && selectedYear && !selectedYear.is_active) {
      errs.is_active = 'Tidak dapat mengaktifkan semester pada Tahun Ajaran yang tidak aktif.'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    onSubmit({
      academic_year_id: formData.academic_year_id,
      sequence: Number(formData.sequence),
      name: formData.name.trim(),
      start_date: formData.start_date,
      end_date: formData.end_date,
      is_active: Boolean(formData.is_active),
      keterangan: formData.keterangan?.trim() || null,
    })
  }

  const canActivate = Boolean(selectedYear?.is_active)

  return (
    <AppModal
      isOpen={isOpen}
      onClose={() => !isSubmitting && onClose()}
      title={isEdit ? 'Ubah Data Semester' : 'Tambah Semester Baru'}
      badge={isEdit ? 'Update Data' : 'Periode Resmi'}
      description="Atur semester Ganjil atau Genap dalam rentang Tahun Ajaran resmi."
      icon={isEdit ? Pencil : Layers}
      variant={isEdit ? 'warning' : 'emerald'}
      maxWidth="max-w-2xl"
      disableBackdropClose={isSubmitting}
      hideCloseButton={isSubmitting}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer border border-slate-300 dark:border-slate-700 disabled:opacity-50"
          >
            <X className="size-4" strokeWidth={2} />
            <span>Batal</span>
          </button>
          <button
            type="submit"
            form="semester-form"
            disabled={isSubmitting}
            className="h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-2 transition-all active:scale-95 cursor-pointer border-2 border-emerald-600 shadow-md shadow-emerald-600/20 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" strokeWidth={2.2} />}
            <span>{isSubmitting ? 'Menyimpan...' : isEdit ? 'Perbarui Semester' : 'Simpan Semester'}</span>
          </button>
        </div>
      }
    >
      <form id="semester-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 p-4 dark:bg-slate-800/40">
          <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#059669] dark:text-[#10B981]">
            <Layers className="size-4" />
            <span>1. Tahun Ajaran & Tipe Semester</span>
          </h4>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Tahun Ajaran Induk <span className="text-rose-500">*</span>
              </label>
              <HeroUiFilterSelect
                value={formData.academic_year_id}
                onChange={(val) => handleYearOrSequenceChange(val, formData.sequence)}
                options={academicYears.map((y) => ({
                  value: String(y.id),
                  label: `${y.name}${y.is_active ? ' (Aktif)' : ''}`,
                }))}
                placeholder="Pilih Tahun Ajaran"
                icon={CalendarDays}
                ariaLabel="Tahun Ajaran Induk"
                size="md"
                searchable
                disabled={isEdit}
                className="w-full"
              />
              {errors.academic_year_id && (
                <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.academic_year_id}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Tipe Semester <span className="text-rose-500">*</span>
              </label>
              <HeroUiFilterSelect
                value={formData.sequence}
                onChange={(val) => handleYearOrSequenceChange(formData.academic_year_id, val)}
                options={[
                  { value: '1', label: 'Semester 1 (Ganjil)' },
                  { value: '2', label: 'Semester 2 (Genap)' },

                ]}
                placeholder="Pilih Tipe Semester"
                icon={Layers}
                ariaLabel="Tipe Semester"
                size="md"
                className="w-full"
              />
              {errors.sequence && (
                <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.sequence}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100">
              Nama Semester <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-emerald-600 dark:text-emerald-400" />
              <AppInput
                type="text"
                required
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value })
                  if (errors.name) setErrors({ ...errors, name: null })
                }}
                placeholder="Contoh: Semester Ganjil 2026/2027"
                isError={Boolean(errors.name)}
                className="h-10 w-full pl-10"
              />
            </div>
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.name}</p>
            )}
          </div>
        </div>

        <div className="space-y-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 p-4 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#059669] dark:text-[#10B981]">
              <Calendar className="size-4" />
              <span>2. Rentang Tanggal Semester</span>
            </h4>
            {selectedYear?.start_date && selectedYear?.end_date && (
              <span className="rounded-lg bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Batas TA: {toYmd(selectedYear.start_date)} s/d {toYmd(selectedYear.end_date)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Tanggal Mulai <span className="text-rose-500">*</span>
              </label>
              <AppDatePicker
                required
                isError={Boolean(errors.start_date)}
                value={formData.start_date}
                onChange={(e) => {
                  setFormData({ ...formData, start_date: e.target.value })
                  if (errors.start_date) setErrors({ ...errors, start_date: null })
                }}
                className="w-full"
                inputClassName={cn(
                  'h-10',
                  errors.start_date && 'border-rose-500 ring-2 ring-rose-500/20'
                )}
              />
              {errors.start_date && (
                <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.start_date}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Tanggal Selesai <span className="text-rose-500">*</span>
              </label>
              <AppDatePicker
                required
                isError={Boolean(errors.end_date)}
                value={formData.end_date}
                onChange={(e) => {
                  setFormData({ ...formData, end_date: e.target.value })
                  if (errors.end_date) setErrors({ ...errors, end_date: null })
                }}
                className="w-full"
                inputClassName={cn(
                  'h-10',
                  errors.end_date && 'border-rose-500 ring-2 ring-rose-500/20'
                )}
              />
              {errors.end_date && (
                <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.end_date}</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/60 p-4 dark:bg-slate-800/40">
          <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#059669] dark:text-[#10B981]">
            <FileText className="size-4" />
            <span>3. Keterangan Tambahan</span>
          </h4>
          <AppTextarea
            rows={2}
            value={formData.keterangan}
            onChange={(e) => setFormData({ ...formData, keterangan: e.target.value })}
            placeholder="Catatan opsional terkait periode semester ini..."
          />
        </div>

        <div className="rounded-xl border-2 border-emerald-200/80 bg-white p-4 dark:border-emerald-800/60 dark:bg-[#1B2433]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  formData.is_active
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                )}
              >
                {formData.is_active ? <ShieldCheck className="size-5" /> : <Power className="size-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Jadikan Semester Aktif Utama
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold border',
                      formData.is_active
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/60 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-700 dark:text-slate-400'
                    )}
                  >
                    <Sparkles className="size-2.5" />
                    {formData.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {canActivate
                    ? 'Mengaktifkan semester ini akan menonaktifkan status aktif semester lainnya.'
                    : 'Semester hanya dapat diaktifkan jika Tahun Ajaran induknya berstatus Aktif Utama.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={formData.is_active}
              disabled={!canActivate}
              onClick={() => canActivate && setFormData((prev) => ({ ...prev, is_active: !prev.is_active }))}
              className={cn(
                'relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200',
                !canActivate ? 'opacity-45 cursor-not-allowed bg-slate-300 dark:bg-slate-700' : 'cursor-pointer',
                formData.is_active ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block size-6 transform rounded-full bg-white shadow-md transition duration-200',
                  formData.is_active ? 'translate-x-5' : 'translate-x-0'
                )}
              />
            </button>
          </div>
          {!canActivate && (
            <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>Tahun Ajaran terpilih belum aktif. Aktifkan Tahun Ajaran terlebih dahulu untuk mengaktifkan semester ini.</span>
            </div>
          )}
          {errors.is_active && (
            <p className="mt-1.5 text-xs font-medium text-rose-500">{errors.is_active}</p>
          )}
        </div>
      </form>
    </AppModal>
  )
}

