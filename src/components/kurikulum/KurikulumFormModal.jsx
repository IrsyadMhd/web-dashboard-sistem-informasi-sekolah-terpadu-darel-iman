import React, { useState, useEffect, useMemo } from 'react'
import { X, BookOpen, Save, RefreshCw, AlertCircle, Building2, Calendar, Layers, GraduationCap, CheckCircle2, Search, ListChecks, Check, Plus } from 'lucide-react'
import { api } from '../../services/api'
import { subjectService } from '../../services/subjectService'
import { AppModal, AppInput, AppTextarea, AppDatePicker, AppCheckbox } from '../app'
import { Button } from '@/components/ui/button'
import HeroUiFilterSelect from '../ui/HeroUiFilterSelect'
import { codeGeneratorService } from '../../services/codeGeneratorService'
import { IconInput } from '@/components/ui/IconField'

const JENIS_OPTIONS = ['SIT', 'Merdeka', 'Nasional', 'Pesantren', 'Lokal', 'Lainnya']
const JENJANG_OPTIONS = ['TK', 'PAUD', 'SD', 'MI', 'SMP', 'MTs', 'SMA', 'MA', 'Pesantren']

export default function KurikulumFormModal({
 isOpen,
 onClose,
 onSubmit,
 initialData = null,
 isSubmitting = false,
 availableUnitOptions = [],
 canViewAllUnits = true,
}) {
 const [formData, setFormData] = useState({
 kode_kurikulum: '',
 nama_kurikulum: '',
 jenis_kurikulum: 'SIT',
 unit_pendidikan_id: '',
 jenjang: 'SD',
 program_type: 'fullday',
 approval_status: 'approved',
 tahun_ajaran_id: '',
 semester_id: '',
 tanggal_mulai: '',
 tanggal_selesai: '',
 status: true,
 deskripsi: '',
 subject_ids: [],
 new_subjects: [],
 })

 const [units, setUnits] = useState([])
 const [tahunAjarans, setTahunAjarans] = useState([])
 const [semesters, setSemesters] = useState([])
 const [availableSubjects, setAvailableSubjects] = useState([])
 const [loadingSubjects, setLoadingSubjects] = useState(false)
 const [subjectSearch, setSubjectSearch] = useState('')
 const [showNewSubjectForm, setShowNewSubjectForm] = useState(false)
 const [newSubjectDraft, setNewSubjectDraft] = useState({
 kode_mapel: '',
 nama_mapel: '',
 kelompok_mapel: 'Pelajaran Wajib',
 kategori: 'Wajib',
 jam_pelajaran: 2,
 kkm: 75,
 })
 const [newSubjectError, setNewSubjectError] = useState('')
 const [errors, setErrors] = useState({})

 const displayUnits = (availableUnitOptions && availableUnitOptions.length > 0) ? availableUnitOptions : units

 const selectedUnitObj = React.useMemo(() => {
 if (!formData.unit_pendidikan_id) return null
 return displayUnits.find((u) => String(u.id) === String(formData.unit_pendidikan_id)) || null
 }, [formData.unit_pendidikan_id, displayUnits])

 const detectedJenjang = React.useMemo(() => {
 if (!selectedUnitObj) return ''
 return getJenjangFromUnit(selectedUnitObj)
 }, [selectedUnitObj])

 const availableJenjangModalOptions = React.useMemo(() => {
 if (detectedJenjang) {
 const matched = JENJANG_OPTIONS.filter((j) => j.toLowerCase() === detectedJenjang.toLowerCase())
 if (matched.length > 0) return matched
 }
 return JENJANG_OPTIONS
 }, [detectedJenjang])

 // Fetch Dropdown options for Units & Tahun Ajaran when modal opens
 useEffect(() => {
 if (isOpen) {
 fetchOptions()
 }
 }, [isOpen])

 // Fetch dynamic subjects for selected unit_pendidikan_id (zero hardcode)
 useEffect(() => {
 if (!isOpen || !formData.unit_pendidikan_id) {
 setAvailableSubjects([])
 return
 }

 let cancelled = false
 setLoadingSubjects(true)
 subjectService.getDropdown({
 unit_pendidikan_id: formData.unit_pendidikan_id,
 })
 .then((res) => {
 if (cancelled) return
 const list = Array.isArray(res?.data)
 ? res.data
 : Array.isArray(res)
 ? res
 : []
 setAvailableSubjects(list)
 })
 .catch(() => {
 if (!cancelled) {
 setAvailableSubjects(Array.isArray(initialData?.subjects) ? initialData.subjects : [])
 }
 })
 .finally(() => {
 if (!cancelled) setLoadingSubjects(false)
 })

 return () => {
 cancelled = true
 }
 }, [isOpen, formData.unit_pendidikan_id])

 // Populate form data on Edit or Reset on Create (only when modal opens or initialData changes)
 useEffect(() => {
 if (!isOpen) return

 if (initialData) {
 const initialSubjectIds = Array.isArray(initialData.subject_ids)
 ? initialData.subject_ids.map(String)
 : Array.isArray(initialData.subjects)
 ? initialData.subjects.map((s) => String(s.id))
 : []
 setFormData({
 kode_kurikulum: initialData.kode_kurikulum || '',
 nama_kurikulum: initialData.nama_kurikulum || '',
 jenis_kurikulum: initialData.jenis_kurikulum || 'SIT',
 unit_pendidikan_id: initialData.unit_pendidikan_id || '',
 jenjang: initialData.jenjang || 'SD',
 program_type: initialData.program_type || 'fullday',
 approval_status: initialData.approval_status || 'approved',
 tahun_ajaran_id: initialData.tahun_ajaran_id || '',
 semester_id: initialData.semester_id || '',
 tanggal_mulai: initialData.tanggal_mulai || '',
 tanggal_selesai: initialData.tanggal_selesai || '',
 status: initialData.status !== undefined ? initialData.status : true,
 deskripsi: initialData.deskripsi || '',
 subject_ids: initialSubjectIds,
 new_subjects: [],
 })
 } else {
 setFormData({
 kode_kurikulum: '',
 nama_kurikulum: '',
 jenis_kurikulum: 'SIT',
 unit_pendidikan_id: displayUnits[0]?.id || '',
 jenjang: 'SD',
 program_type: String(displayUnits[0]?.program_type || 'fullday').toLowerCase(),
 approval_status: canViewAllUnits ? 'approved' : 'draft',
 tahun_ajaran_id: tahunAjarans[0]?.id || '',
 semester_id: '',
 tanggal_mulai: `${new Date().getFullYear()}-07-15`,
 tanggal_selesai: `${new Date().getFullYear() + 1}-06-30`,
 status: true,
 deskripsi: '',
 subject_ids: [],
 new_subjects: [],
 })
 codeGeneratorService.preview('curriculum_code')
 .then(res => {
 if (res?.preview_code) {
 setFormData(prev => ({ ...prev, kode_kurikulum: res.preview_code }))
 }
 })
 .catch(() => { })
 }
 setSubjectSearch('')
 setShowNewSubjectForm(false)
 setNewSubjectError('')
 setErrors({})
 }, [initialData, isOpen])

 // Set default unit & tahun ajaran asynchronously on Create mode without overwriting Edit form
 useEffect(() => {
 if (!isOpen || initialData) return
 setFormData((prev) => {
 const nextUnit = prev.unit_pendidikan_id || displayUnits[0]?.id || ''
 const nextTahun = prev.tahun_ajaran_id || tahunAjarans[0]?.id || ''
 if (nextUnit === prev.unit_pendidikan_id && nextTahun === prev.tahun_ajaran_id) return prev
 return { ...prev, unit_pendidikan_id: nextUnit, tahun_ajaran_id: nextTahun }
 })
 }, [isOpen, initialData, displayUnits, tahunAjarans])

 const fetchOptions = async () => {
 try {
 // Fetch Education Units
 const resUnits = await api.get('/education-units')
 const unitList = resUnits.data?.data || resUnits.data || []
 setUnits(unitList)

 // Fetch Academic Years
 const resTA = await api.get('/master/tahun-ajaran/dropdown')
 const taList = resTA.data?.data || resTA.data || []
 setTahunAjarans(taList)
 } catch (err) {
 console.error('Gagal mengambil data referensi form kurikulum:', err)
 }
 }

 function getJenjangFromUnit(unit) {
 if (!unit) return ''
 const str = `${unit.code || ''} ${unit.level || ''} ${unit.name || ''} ${unit.nama || ''} ${unit.tingkat || ''}`.toUpperCase()
 if (str.includes('TAUD') || str.includes('PAUD')) return 'PAUD'
 if (str.includes('TK')) return 'TK'
 if (str.includes('MIT') || str.includes(' MI ') || str.endsWith(' MI') || str.startsWith('MI ')) return 'MI'
 if (str.includes('SD')) return 'SD'
 if (str.includes('MTS')) return 'MTs'
 if (str.includes('SMP')) return 'SMP'
 if (str.includes('MA') && !str.includes('SMA') && !str.includes('MAHAD')) return 'MA'
 if (str.includes('SMA')) return 'SMA'
 if (str.includes('PONDOK') || str.includes('PESANTREN') || str.includes('MAHAD')) return 'Pesantren'
 return unit.jenjang || 'SD'
 }

 const filteredSubjects = useMemo(() => {
 const q = subjectSearch.trim().toLowerCase()
 if (!q) return availableSubjects
 return availableSubjects.filter((s) => {
 const kode = String(s.kode_mapel || s.code || '').toLowerCase()
 const nama = String(s.nama_mapel || s.name || '').toLowerCase()
 const kelompok = String(s.kelompok_mapel || '').toLowerCase()
 return kode.includes(q) || nama.includes(q) || kelompok.includes(q)
 })
 }, [availableSubjects, subjectSearch])

 if (!isOpen) return null

 const handleChange = (e) => {
 const { name, value, type, checked } = e.target
 setFormData((prev) => {
 const next = {
 ...prev,
 [name]: type === 'checkbox' ? checked : value,
 }

 if (name === 'unit_pendidikan_id') {
 const u = displayUnits.find((unit) => String(unit.id) === String(value))
 if (u) {
 const autoJenjang = getJenjangFromUnit(u)
 if (autoJenjang) {
 next.jenjang = autoJenjang
 }
 if (u.program_type) {
 next.program_type = String(u.program_type).toLowerCase()
 }
 }
 next.subject_ids = []
 setSubjectSearch('')
 }

 return next
 })

 if (errors[name]) {
 setErrors((prev) => ({ ...prev, [name]: null }))
 }
 }

 const validate = () => {
 const errs = {}
 if (!formData.kode_kurikulum?.trim()) errs.kode_kurikulum = 'Kode kurikulum wajib diisi.'
 if (!formData.nama_kurikulum?.trim()) errs.nama_kurikulum = 'Nama kurikulum wajib diisi.'
 if (!formData.unit_pendidikan_id) errs.unit_pendidikan_id = 'Unit pendidikan wajib dipilih.'
 if (!formData.tanggal_mulai) errs.tanggal_mulai = 'Tanggal mulai wajib diisi.'

 setErrors(errs)
 return Object.keys(errs).length === 0
 }

 const handleSubmit = (e) => {
 if (e && e.preventDefault) e.preventDefault()
 if (validate()) {
 onSubmit({
 ...formData,
 semester_id: formData.semester_id || null,
 tanggal_selesai: formData.tanggal_selesai || null,
 })
 }
 }

 const toggleSubject = (subjectId) => {
 const idStr = String(subjectId)
 setFormData((prev) => {
 const current = Array.isArray(prev.subject_ids) ? prev.subject_ids.map(String) : []
 const exists = current.includes(idStr)
 return {
 ...prev,
 subject_ids: exists ? current.filter((id) => id !== idStr) : [...current, idStr],
 }
 })
 }

 const handleSelectAllFiltered = () => {
 const filteredIds = filteredSubjects.map((s) => String(s.id))
 setFormData((prev) => {
 const current = new Set((prev.subject_ids || []).map(String))
 filteredIds.forEach((id) => current.add(id))
 return { ...prev, subject_ids: Array.from(current) }
 })
 }

 const handleClearSubjects = () => {
 setFormData((prev) => ({ ...prev, subject_ids: [] }))
 }

 const handleAddInlineSubject = () => {
 const kode = newSubjectDraft.kode_mapel.trim().toUpperCase()
 const nama = newSubjectDraft.nama_mapel.trim()
 if (!kode || !nama) {
 setNewSubjectError('Kode dan nama mata pelajaran wajib diisi.')
 return
 }
 const dupExisting = availableSubjects.some(
 (s) => String(s.kode_mapel || s.code || '').trim().toUpperCase() === kode
 )
 const dupQueued = (formData.new_subjects || []).some(
 (s) => String(s.kode_mapel || '').trim().toUpperCase() === kode
 )
 if (dupExisting || dupQueued) {
 setNewSubjectError(`Kode mapel "${kode}" sudah ada.`)
 return
 }

 setFormData((prev) => ({
 ...prev,
 new_subjects: [
 ...(prev.new_subjects || []),
 {
 kode_mapel: kode,
 nama_mapel: nama,
 kelompok_mapel: newSubjectDraft.kelompok_mapel || 'Pelajaran Wajib',
 kategori: newSubjectDraft.kategori || 'Wajib',
 jam_pelajaran: Number(newSubjectDraft.jam_pelajaran) || 2,
 kkm: Number(newSubjectDraft.kkm) || 75,
 },
 ],
 }))
 setNewSubjectDraft({
 kode_mapel: '',
 nama_mapel: '',
 kelompok_mapel: 'Pelajaran Wajib',
 kategori: 'Wajib',
 jam_pelajaran: 2,
 kkm: 75,
 })
 setNewSubjectError('')
 setShowNewSubjectForm(false)
 }

 const handleRemoveInlineSubject = (idx) => {
 setFormData((prev) => ({
 ...prev,
 new_subjects: (prev.new_subjects || []).filter((_, i) => i !== idx),
 }))
 }

 return (
 <AppModal
 isOpen={isOpen}
 onClose={onClose}
 title={initialData ? 'Edit Data Master Kurikulum' : 'Tambah Master Kurikulum Baru'}
 subtitle={initialData ? 'Perbarui informasi rincian kurikulum yang berlaku.' : 'Lengkapi formulir untuk menambahkan kurikulum unit pendidikan.'}
 icon={<BookOpen className="h-5 w-5" />}
 maxWidth="max-w-2xl"
 footer={
 <div className="flex items-center justify-end gap-3 w-full">
 <button
 type="button"
 onClick={onClose}
 disabled={isSubmitting}
					className="group inline-flex items-center gap-2 rounded-xl border border-slate-300/80 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 px-4 py-2 text-xs font-bold shadow-2xs active:scale-95 transition-all cursor-pointer disabled:opacity-50"
				>
					<X className="size-3.5 text-slate-500 dark:text-slate-400" strokeWidth={2.5} />
					<span>Batal</span>
				</button>
 <button
 type="submit"
 form="kurikulum-main-form"
 disabled={isSubmitting}
					className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white px-5 py-2 text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
 >
 <span className="flex size-5 items-center justify-center rounded-lg bg-white/20">
 {isSubmitting ? (
 <RefreshCw className="size-3.5 animate-spin" />
 ) : (
 <CheckCircle2 className="size-3.5" strokeWidth={2.5} />
 )}
 </span>
 <span>{isSubmitting ? 'Menyimpan...' : (initialData ? 'Simpan Perubahan' : 'Simpan Data')}</span>
 </button>
 </div>
 }
 >
 <form id="kurikulum-main-form" onSubmit={handleSubmit} className="space-y-5 text-xs text-slate-700 dark:text-slate-200">
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Kode Kurikulum */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Kode Kurikulum <span className="text-rose-500">*</span>
 </label>
 <AppInput type="text" size="sm" name="kode_kurikulum"
 value={formData.kode_kurikulum}
 onChange={handleChange}
 placeholder="Misal: KUR-SD-SIT-2026"
 className={`font-mono ${errors.kode_kurikulum ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-rose-50/30' : ''}`}
 />
 {errors.kode_kurikulum && (
 <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1">
 <AlertCircle className="w-3 h-3" /> {errors.kode_kurikulum}
 </p>
 )}
 </div>

 {/* Nama Kurikulum */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Nama Kurikulum <span className="text-rose-500">*</span>
 </label>
 <AppInput type="text" size="sm" name="nama_kurikulum"
 value={formData.nama_kurikulum}
 onChange={handleChange}
 placeholder="Misal: Kurikulum Merdeka Terpadu SD"
 className={errors.nama_kurikulum ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-rose-50/30' : ''}
 />
 {errors.nama_kurikulum && (
 <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1">
 <AlertCircle className="w-3 h-3" /> {errors.nama_kurikulum}
 </p>
 )}
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
 {/* Jenis Kurikulum */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Jenis Kurikulum <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.jenis_kurikulum}
 onChange={(val) => handleChange({ target: { name: 'jenis_kurikulum', value: val } })}
 options={JENIS_OPTIONS.map((j) => ({ value: j, label: j }))}
 placeholder="Pilih Jenis Kurikulum"
 icon={Layers}
 ariaLabel="Pilih jenis kurikulum"
 size="md"
 searchable
 className="w-full"
 />
 </div>

 {/* Jenjang */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Jenjang <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.jenjang}
 onChange={(val) => handleChange({ target: { name: 'jenjang', value: val } })}
 options={availableJenjangModalOptions.map((j) => ({ value: j, label: j }))}
 disabled={availableJenjangModalOptions.length <= 1}
 placeholder="Pilih Jenjang"
 icon={GraduationCap}
 ariaLabel="Pilih jenjang"
 size="md"
 searchable
 className="w-full"
 />
 </div>

 {/* Status */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">Status Berlaku</label>
 <div className="flex items-center gap-3 pt-2">
 <AppCheckbox
                    name="status"
                    checked={formData.status}
                    onChange={handleChange}
                  >
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {formData.status ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </AppCheckbox>
 </div>
 </div>
 </div>

 {/* Program Pendidikan & Status Pengesahan (Hybrid Curriculum) */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Program Pembelajaran <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.program_type || 'fullday'}
 onChange={(val) => handleChange({ target: { name: 'program_type', value: val } })}
 options={[
 { value: 'fullday', label: 'Fullday (Reguler)' },
 { value: 'boarding', label: 'Boarding / Pesantren' },
 { value: 'hybrid', label: 'Hybrid (Fullday & Boarding)' },
 ]}
 placeholder="Pilih Program Pembelajaran"
 icon={Layers}
 ariaLabel="Pilih program pembelajaran"
 size="md"
 className="w-full"
 />
 </div>

 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Status Pengesahan
 </label>
 <HeroUiFilterSelect
 value={formData.approval_status || 'draft'}
 onChange={(val) => handleChange({ target: { name: 'approval_status', value: val } })}
 options={[
 { value: 'draft', label: 'Draft Unit' },
 { value: 'submitted', label: 'Diajukan ke Yayasan / Divisi' },
 ...(canViewAllUnits
 ? [
 { value: 'approved', label: 'Disahkan (Berlaku)' },
 { value: 'archived', label: 'Diarsipkan' },
 ]
 : []),
 ]}
 placeholder="Status Pengesahan"
 icon={CheckCircle2}
 ariaLabel="Pilih status pengesahan"
 size="md"
 className="w-full"
 />
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Unit Pendidikan */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Unit Pendidikan <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.unit_pendidikan_id ? String(formData.unit_pendidikan_id) : ''}
 onChange={(val) => handleChange({ target: { name: 'unit_pendidikan_id', value: val } })}
 options={[
 ...(canViewAllUnits ? [{ value: '', label: '-- Pilih Unit Pendidikan --' }] : []),
 ...displayUnits.map((u) => ({
 value: String(u.id),
 label: `${u.name || u.nama} (${u.code || u.kode})`,
 })),
 ]}
 disabled={!canViewAllUnits && displayUnits.length <= 1}
 placeholder="Pilih Unit Pendidikan"
 icon={Building2}
 ariaLabel="Pilih unit pendidikan"
 size="md"
 searchable
 className="w-full"
 />
 {errors.unit_pendidikan_id && (
 <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1">
 <AlertCircle className="w-3 h-3" /> {errors.unit_pendidikan_id}
 </p>
 )}
 </div>

 {/* Tahun Ajaran */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Tahun Ajaran <span className="text-rose-500">*</span>
 </label>
 <HeroUiFilterSelect
 value={formData.tahun_ajaran_id ? String(formData.tahun_ajaran_id) : ''}
 onChange={(val) => handleChange({ target: { name: 'tahun_ajaran_id', value: val } })}
 options={[
 { value: '', label: '-- Pilih Tahun Ajaran --' },
 ...tahunAjarans.map((t) => ({
 value: String(t.id),
 label: `${t.nama || t.name}${t.is_active ? ' (Aktif)' : ''}`,
 })),
 ]}
 placeholder="Pilih Tahun Ajaran"
 icon={Calendar}
 ariaLabel="Pilih tahun ajaran"
 size="md"
 searchable
 className="w-full"
 />
 {errors.tahun_ajaran_id && (
 <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1">
 <AlertCircle className="w-3 h-3" /> {errors.tahun_ajaran_id}
 </p>
 )}
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 {/* Tanggal Mulai */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">
 Tanggal Mulai Berlaku <span className="text-rose-500">*</span>
 </label>
 <AppDatePicker name="tanggal_mulai"
 value={formData.tanggal_mulai}
 onChange={handleChange}
 inputClassName={`py-2.5 font-semibold ${errors.tanggal_mulai ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-rose-50/30' : ''
 }`}
 placeholder="Pilih tanggal mulai..."
 />
 {errors.tanggal_mulai && (
 <p className="text-rose-500 text-xs font-semibold mt-1 flex items-center gap-1">
 <AlertCircle className="w-3 h-3" /> {errors.tanggal_mulai}
 </p>
 )}
 </div>

 {/* Tanggal Selesai */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">Tanggal Selesai (Opsional)</label>
 <AppDatePicker name="tanggal_selesai"
 value={formData.tanggal_selesai}
 onChange={handleChange}
 inputClassName="py-2.5 font-semibold"
 placeholder="Pilih tanggal selesai..."
 />
 </div>
 </div>

 {/* Rincian Mata Pelajaran Kurikulum */}
 <div className="rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-emerald-50/30 dark:bg-slate-900/50 p-4 space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2">
 <div className="flex items-center gap-2">
 <span className="flex size-7 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
 <ListChecks className="size-4" />
 </span>
 <div>
 <label className="block font-black text-slate-800 dark:text-slate-100 text-xs">
 Rincian Mata Pelajaran
 </label>
 <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
 Pilih mata pelajaran yang termasuk dalam kurikulum ini (sesuai unit pendidikan).
 </p>
 </div>
 </div>
 <div className="flex flex-wrap items-center gap-1.5">
 <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black shadow-2xs">
 {(formData.subject_ids || []).length + (formData.new_subjects || []).length} Dipilih
 </span>
 {formData.unit_pendidikan_id && (
 <button
 type="button"
 onClick={() => {
 setShowNewSubjectForm((v) => !v)
 setNewSubjectError('')
 }}
 className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-2xs transition cursor-pointer"
 >
 <Plus className="size-3.5" />
 <span>Mapel Baru</span>
 </button>
 )}
 {filteredSubjects.length > 0 && (
 <button
 type="button"
 onClick={handleSelectAllFiltered}
 className="px-2.5 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 dark:text-emerald-200 text-[11px] font-bold border border-emerald-300 dark:border-emerald-700 transition cursor-pointer"
 >
 Pilih Semua
 </button>
 )}
 {(formData.subject_ids || []).length > 0 && (
 <button
 type="button"
 onClick={handleClearSubjects}
 className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-[11px] font-bold border border-slate-300 dark:border-slate-700 transition cursor-pointer"
 >
 Kosongkan
 </button>
 )}
 </div>
 </div>

 {/* Inline Form Tambah Mapel Baru */}
 {showNewSubjectForm && formData.unit_pendidikan_id && (
 <div className="rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 p-3.5 space-y-3 shadow-xs">
 <div className="flex items-center justify-between">
 <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
 Tambah Mata Pelajaran Baru untuk Kurikulum Ini
 </span>
 <button
 type="button"
 onClick={() => setShowNewSubjectForm(false)}
 className="text-slate-400 hover:text-rose-500 transition cursor-pointer"
 >
 <X className="size-4" />
 </button>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
 <IconInput
 type="text"
 value={newSubjectDraft.kode_mapel}
 onChange={(e) => setNewSubjectDraft((p) => ({ ...p, kode_mapel: e.target.value }))}
 placeholder="Kode Mapel (misal: MTK-SD)"
 className="w-full h-10 px-3 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
 />
 <IconInput
 type="text"
 value={newSubjectDraft.nama_mapel}
 onChange={(e) => setNewSubjectDraft((p) => ({ ...p, nama_mapel: e.target.value }))}
 placeholder="Nama Mata Pelajaran"
 className="w-full h-10 px-3 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
 />
 <HeroUiFilterSelect
 value={newSubjectDraft.kategori}
 onChange={(val) => setNewSubjectDraft((p) => ({ ...p, kategori: val }))}
 options={[
 { value: 'Wajib', label: 'Kategori: Wajib' },
 { value: 'Pilihan', label: 'Kategori: Pilihan' },
 { value: 'Tahfizh/Diniyah', label: 'Kategori: Tahfizh/Diniyah' },
 { value: 'Ekstrakurikuler', label: 'Kategori: Ekstrakurikuler' },
 { value: 'Vokasi', label: 'Kategori: Vokasi' },
 ]}
 placeholder="Pilih Kategori"
 size="md"
 className="w-full"
 />
 <HeroUiFilterSelect
 value={newSubjectDraft.kelompok_mapel}
 onChange={(val) => setNewSubjectDraft((p) => ({ ...p, kelompok_mapel: val }))}
 options={[
 { value: 'Pelajaran Wajib', label: 'Kelompok: Pelajaran Wajib' },
 { value: 'Pelajaran Pendukung', label: 'Kelompok: Pelajaran Pendukung' },
 { value: 'Kekhasan SIT', label: 'Kelompok: Kekhasan SIT' },
 { value: 'Muatan Lokal', label: 'Kelompok: Muatan Lokal' },
 { value: "Al-Qur'an/Tahfizh", label: "Kelompok: Al-Qur'an/Tahfizh" },
 { value: 'Lainnya', label: 'Kelompok: Lainnya' },
 ]}
 placeholder="Pilih Kelompok"
 size="md"
 className="w-full"
 />
 <IconInput
 type="number"
 min={1}
 max={40}
 value={newSubjectDraft.jam_pelajaran}
 onChange={(e) => setNewSubjectDraft((p) => ({ ...p, jam_pelajaran: e.target.value }))}
 placeholder="Jam Pelajaran / Minggu"
 className="w-full h-10 px-3 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
 />
 <IconInput
 type="number"
 min={0}
 max={100}
 value={newSubjectDraft.kkm}
 onChange={(e) => setNewSubjectDraft((p) => ({ ...p, kkm: e.target.value }))}
 placeholder="KKM (Default: 75)"
 className="w-full h-10 px-3 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
 />
 </div>

 {newSubjectError && (
 <p className="text-rose-600 text-[11px] font-bold flex items-center gap-1">
 <AlertCircle className="size-3.5" /> {newSubjectError}
 </p>
 )}

 <div className="flex items-center justify-end gap-2">
 <button
 type="button"
 onClick={() => setShowNewSubjectForm(false)}
 className="h-9 px-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 text-xs font-black border border-slate-300 dark:border-slate-700 transition cursor-pointer"
 >
 Batal
 </button>
 <button
 type="button"
 onClick={handleAddInlineSubject}
 className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black border-2 border-emerald-600 shadow-xs transition cursor-pointer inline-flex items-center gap-1.5"
 >
 <Plus className="size-3.5" />
 <span>Tambahkan ke Kurikulum</span>
 </button>
 </div>
 </div>
 )}

 {/* Antrean Mapel Baru yang Akan Dibuat */}
 {(formData.new_subjects || []).length > 0 && (
 <div className="space-y-1.5">
 <p className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
 Mapel Baru Ditambahkan ({formData.new_subjects.length})
 </p>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
 {formData.new_subjects.map((ns, idx) => (
 <div
 key={`${ns.kode_mapel}-${idx}`}
 className="flex items-center justify-between gap-2 p-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/50"
 >
 <div className="min-w-0">
 <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{ns.nama_mapel}</p>
 <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
 <span className="font-mono">{ns.kode_mapel}</span> • {ns.kategori}
 </p>
 </div>
 <button
 type="button"
 onClick={() => handleRemoveInlineSubject(idx)}
 className="size-6 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center shrink-0 cursor-pointer"
 title="Hapus dari daftar"
 >
 <X className="size-3.5" />
 </button>
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Search Mata Pelajaran */}
 <div className="relative">
 <Search className="size-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
 <input
 type="text"
 value={subjectSearch}
 onChange={(e) => setSubjectSearch(e.target.value)}
 placeholder="Cari kode atau nama mata pelajaran..."
 disabled={!formData.unit_pendidikan_id || loadingSubjects}
 className="w-full h-10 pl-9 pr-3 border-2 border-[#b6f6d9] dark:border-emerald-700/80 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all disabled:opacity-60"
 />
 </div>

 {/* Daftar Mata Pelajaran Dinamis */}
 {!formData.unit_pendidikan_id ? (
 <div className="rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700/70 bg-white/70 dark:bg-slate-900/40 p-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
 Pilih Unit Pendidikan terlebih dahulu untuk menampilkan daftar mata pelajaran.
 </div>
 ) : loadingSubjects ? (
 <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-white/70 dark:bg-slate-900/40 p-4 flex items-center justify-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
 <RefreshCw className="size-4 animate-spin" />
 <span>Memuat daftar mata pelajaran...</span>
 </div>
 ) : filteredSubjects.length === 0 ? (
 <div className="rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700/70 bg-white/70 dark:bg-slate-900/40 p-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
 {availableSubjects.length === 0
 ? 'Belum ada mata pelajaran aktif pada unit pendidikan ini.'
 : 'Tidak ada mata pelajaran yang sesuai dengan pencarian.'}
 </div>
 ) : (
 <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
 {filteredSubjects.map((subject) => {
 const idStr = String(subject.id)
 const isSelected = (formData.subject_ids || []).map(String).includes(idStr)
 const subjectName = subject.nama_mapel || subject.name || '-'
 const subjectCode = subject.kode_mapel || subject.code || ''
 const otherCurriculumName =
 subject.kurikulum_id && String(subject.kurikulum_id) !== String(initialData?.id || '')
 ? subject.kurikulum?.nama_kurikulum || 'Kurikulum Lain'
 : null

 return (
 <button
 key={idStr}
 type="button"
 onClick={() => toggleSubject(idStr)}
 className={`flex items-start gap-2.5 p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
 isSelected
 ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/50 shadow-2xs'
 : 'border-[#b6f6d9] dark:border-emerald-700/60 bg-white dark:bg-slate-900 hover:border-emerald-400'
 }`}
 >
 <span
 className={`mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
 isSelected
 ? 'border-emerald-600 bg-emerald-600 text-white'
 : 'border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800'
 }`}
 >
 {isSelected && <Check className="size-3" strokeWidth={3} />}
 </span>
 <div className="min-w-0 flex-1">
 <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
 {subjectName}
 </p>
 <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
 {subjectCode && (
 <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
 {subjectCode}
 </span>
 )}
 {subject.kelompok_mapel && (
 <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
 • {subject.kelompok_mapel}
 </span>
 )}
 {otherCurriculumName && (
 <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[9px] font-bold">
 Saat ini: {otherCurriculumName}
 </span>
 )}
 </div>
 </div>
 </button>
 )
 })}
 </div>
 )}
 </div>

 {/* Deskripsi */}
 <div>
 <label className="block font-bold text-slate-700 mb-1.5">Deskripsi / Catatan Kurikulum</label>
 <AppTextarea name="deskripsi"
 rows={3}
 value={formData.deskripsi}
 onChange={handleChange}
 placeholder="Catatan tambahan mengenai struktur kurikulum..."
 />
 </div>
 </form>
 </AppModal>
 )
}
