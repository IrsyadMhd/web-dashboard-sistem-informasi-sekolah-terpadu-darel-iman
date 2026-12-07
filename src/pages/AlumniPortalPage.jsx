import CustomSelect from "../components/ui/CustomSelect"
import React, { useState, useEffect } from 'react'
import {
  GraduationCap,
  UserCheck,
  Building,
  Briefcase,
  Save,
  Megaphone,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  School,
  FileBadge
} from 'lucide-react'
import Swal from '@/components/ui/compat/swal-heroui'

import { HeroUiHeader } from '../components/ui/HeroUiHeader'
import {
  AppBreadcrumb,
  PageContainer,
  KpiStatCard,
  AppSkeleton,
  AppErrorState,
} from '../components/app'

import {
  alumniPortalService
} from '../services/alumniPortalService'
import {
  usePengaturanStore,
  resolveFoundationName
} from '../stores/pengaturanStore'
import { IconInput, IconTextarea } from '@/components/ui/IconField'

export default function AlumniPortalPage() {
 const pengaturan = usePengaturanStore((state) => state.pengaturan)
 const foundationName = resolveFoundationName(pengaturan)
 const [loading, setLoading] = useState(true)
 const [error, setError] = useState(null)
 const [isNotFound, setIsNotFound] = useState(false)
 const [data, setData] = useState(null)
 const [saving, setSaving] = useState(false)

 const [formData, setFormData] = useState({
 address: '',
 phone: '',
 email: '',
 status_lanjutan: 'Kuliah',
 perguruan_tinggi: '',
 pekerjaan: '',
 instansi: '',
 })

 const fetchDashboard = async () => {
 setLoading(true)
 setError(null)
 setIsNotFound(false)
 try {
 const res = await alumniPortalService.getDashboard()
 if (res && res.data) {
 setData(res.data)
 const prof = res.data.profile || {}
 setFormData({
 address: prof.address || '',
 phone: prof.phone || '',
 email: prof.email || '',
 status_lanjutan: prof.status_lanjutan || '',
 perguruan_tinggi: prof.perguruan_tinggi || '',
 pekerjaan: prof.pekerjaan || '',
 instansi: prof.instansi || '',
 })
 } else {
 setError('Format respon server tidak valid.')
 }
 } catch (err) {
 console.error('Failed to load Alumni dashboard:', err)
 if (err.response?.status === 404) {
 setIsNotFound(true)
 } else {
 setError(err.response?.data?.message || 'Gagal memuat data portal Alumni.')
 }
 } finally {
 setLoading(false)
 }
 }

 useEffect(() => {
 fetchDashboard()
 }, [])

 const handleSaveProfile = async (e) => {
 e.preventDefault()
 setSaving(true)
 try {
 await alumniPortalService.updateProfile(formData)
 Swal.fire({
 icon: 'success',
 title: 'Berhasil',
 text: 'Data profil alumni berhasil diperbarui.',
 timer: 2000,
 showConfirmButton: false,
 customClass: {
 popup: 'rounded-xl shadow-2xl border border-emerald-200/80 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-white',
 },
 })
 fetchDashboard()
 } catch (err) {
 console.error('Failed to update alumni profile:', err)
 Swal.fire({
 icon: 'error',
 title: 'Gagal',
 text: err.response?.data?.message || 'Gagal memperbarui profil alumni.',
 customClass: {
 popup: 'rounded-xl shadow-2xl border border-emerald-200/80 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-white',
 },
 })
 } finally {
 setSaving(false)
 }
 }

 if (loading) return <AppSkeleton count={4} />

 if (isNotFound) {
 return (
 <PageContainer maxW="7xl">
 <div className="space-y-6 pb-12">
 <AppBreadcrumb items={[{ label: 'Portal Alumni' }]} />
 <div className="rounded-[22px] border-2 border-emerald-300 bg-white p-12 text-center shadow-xs dark:border-emerald-700/80 dark:bg-[#1B2433]">
 <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
 <GraduationCap className="h-8 w-8" />
 </div>
 <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
 Data Alumni Belum Terhubung
 </h3>
 <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
 Akun Anda belum terhubung dengan data kelulusan resmi siswa. Silakan hubungi bagian Tata Usaha sekolah untuk melakukan verifikasi dan penautan profil alumni Anda.
 </p>
 <div className="mt-6">
 <button
 onClick={fetchDashboard}
 className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition cursor-pointer border border-emerald-200/80 dark:border-emerald-800/60 h-9 text-sm font-medium"
 >
 <RefreshCw className="h-3.5 w-3.5" />
 Periksa Ulang Status
 </button>
 </div>
 </div>
 </div>
 </PageContainer>
 )
 }

 if (error) return <AppErrorState title="Gagal Memuat Portal Alumni" message={error} onRetry={fetchDashboard} />

 const profile = data?.profile || {}
 const kpis = data?.kpis || {}
 const announcements = data?.announcements || []

 return (
 <PageContainer maxW="7xl">
 <div className="space-y-6 pb-12">
 {/* Breadcrumb Navigation */}
 <AppBreadcrumb items={[{ label: 'Portal Alumni' }]} />

 {/* Canonical HeroUI Header */}
 <HeroUiHeader
 icon={GraduationCap}
 title={`Portal Alumni — ${profile.full_name || 'Alumni'}`}
 tag={{ text: 'Portal Alumni & Penelusuran Lulusan', icon: GraduationCap }}
 chips={[
 { label: `Status: ${profile.status_kelulusan || 'Lulus'}`, color: 'success' },
 { label: profile.education_unit || 'Unit Sekolah', color: 'primary' },
 ]}
 description={`Lulusan ${profile.education_unit || 'Sekolah'} — Tahun Lulus ${profile.tahun_lulus || '-'}. Pusat komunikasi resmi dan pembaruan profil penelusuran lulusan terpadu.`}
 actions={
 <button
 type="button"
 onClick={fetchDashboard}
 disabled={loading}
 className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 text-xs font-black text-white shadow-sm shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
 >
 <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
 <span>Segarkan Data</span>
 </button>
 }
 />

 {/* Canonical KpiStatCard Grid */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 <KpiStatCard
 title="Tahun Lulus"
 value={kpis.tahun_lulus || profile.tahun_lulus || '-'}
 icon={GraduationCap}
 tone="emerald"
 badge="KELULUSAN"
 description="Tahun kelulusan resmi"
 />
 <KpiStatCard
 title="Unit Asal Sekolah"
 value={kpis.unit_asal || profile.education_unit || '-'}
 icon={Building}
 tone="sky"
 badge="UNIT ASAL"
 description="Unit pendidikan kelulusan"
 />
 <KpiStatCard
 title="Status Profil Kontak"
 value={kpis.status_profil || (profile.phone || profile.email ? 'Terverifikasi' : 'Belum Lengkap')}
 icon={UserCheck}
 tone="teal"
 badge="PROFIL"
 description="Status penelusuran alumni"
 />
 <KpiStatCard
 title="Aktivitas Saat Ini"
 value={kpis.status_lanjutan || profile.status_lanjutan || '-'}
 icon={Briefcase}
 tone="violet"
 badge="KARIR / STUDI"
 description="Status studi atau karir alumni"
 />
 </div>

 <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
 {/* Left Column: Official Academic Info + Editable Form */}
 <div className="space-y-6 lg:col-span-8">
 {/* Official Academic Record */}
 <div className="rounded-[22px] border-2 border-emerald-300 bg-white p-5 sm:p-6 shadow-md shadow-emerald-500/10 dark:border-emerald-700/80 dark:bg-[#1B2433]">
 <div className="flex items-center gap-3 mb-4 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
 <div className="size-10 rounded-xl bg-emerald-600 text-white shadow-xs flex items-center justify-center shrink-0">
 <FileBadge className="w-5 h-5" />
 </div>
 <div>
 <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white">
 Data Resmi Kelulusan
 </h3>
 <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
 Identitas akademik resmi yang diterbitkan oleh satuan pendidikan.
 </p>
 </div>
 </div>

 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
 <div className="p-3.5 rounded-xl bg-emerald-50/40 border-2 border-[#b6f6d9] dark:bg-slate-800/60 dark:border-emerald-800/60">
 <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">Nama Lengkap</span>
 <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm leading-snug block">{profile.full_name || '-'}</span>
 </div>
 <div className="p-3.5 rounded-xl bg-emerald-50/40 border-2 border-[#b6f6d9] dark:bg-slate-800/60 dark:border-emerald-800/60">
 <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">NIS / NISN</span>
 <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm tabular-nums block">{profile.nis || '-'} / {profile.nisn || '-'}</span>
 </div>
 <div className="p-3.5 rounded-xl bg-emerald-50/40 border-2 border-[#b6f6d9] dark:bg-slate-800/60 dark:border-emerald-800/60">
 <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">Tahun Lulus</span>
 <span className="font-black text-slate-900 dark:text-white text-xs sm:text-sm tabular-nums block">{profile.tahun_lulus || '-'}</span>
 </div>
 <div className="p-3.5 rounded-xl bg-emerald-50/40 border-2 border-[#b6f6d9] dark:bg-slate-800/60 dark:border-emerald-800/60">
 <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">Status Kelulusan</span>
 <span className="inline-flex items-center gap-1 font-black text-emerald-700 dark:text-emerald-400 text-xs sm:text-sm">
 <CheckCircle2 className="w-4 h-4 shrink-0" />
 <span>{profile.status_kelulusan || '-'}</span>
 </span>
 </div>
 </div>
 </div>

 {/* Editable Form for Alumni Contact & Tracer Info */}
 <form onSubmit={handleSaveProfile} className="space-y-5 rounded-[22px] border-2 border-emerald-300 bg-white p-5 sm:p-6 shadow-md shadow-emerald-500/10 dark:border-emerald-700/80 dark:bg-[#1B2433]">
 <div className="flex items-center gap-3 pb-3.5 border-b border-emerald-200/80 dark:border-emerald-800/60">
 <div className="size-10 rounded-xl bg-sky-600 text-white shadow-xs flex items-center justify-center shrink-0">
 <Briefcase className="w-5 h-5" />
 </div>
 <div>
 <h3 className="text-sm sm:text-base font-black tracking-tight text-slate-900 dark:text-white">
 Perbarui Informasi Kontak &amp; Karir Alumni
 </h3>
 <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
 Perbarui domisili, kontak, perguruan tinggi, atau tempat kerja Anda untuk data penelusuran lulusan.
 </p>
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <Phone className="w-3.5 h-3.5 text-emerald-600" /> No. HP / WhatsApp
 </label>
 <IconInput
 type="text"
 value={formData.phone}
 onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="08xxxxxxxxxx"
 />
 </div>

 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <Mail className="w-3.5 h-3.5 text-emerald-600" /> Email Aktif
 </label>
 <IconInput
 type="email"
 value={formData.email}
 onChange={(e) => setFormData({ ...formData, email: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="email@domain.com"
 />
 </div>

 <div className="md:col-span-2">
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Alamat Domisili
 </label>
 <IconTextarea
 rows={2}
 value={formData.address}
 onChange={(e) => setFormData({ ...formData, address: e.target.value })}
 className="w-full rounded-xl border-2 border-[#b6f6d9] p-3.5 bg-white text-xs font-bold text-slate-800 leading-relaxed outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="Alamat domisili saat ini..."
 />
 </div>

 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <Briefcase className="w-3.5 h-3.5 text-emerald-600" /> Aktivitas Lanjutan
 </label>
 <CustomSelect
 value={formData.status_lanjutan}
 onChange={(e) => setFormData({ ...formData, status_lanjutan: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 >
 <option value="Kuliah">Kuliah (Perguruan Tinggi)</option>
 <option value="Bekerja">Bekerja</option>
 <option value="Pesantren">Pesantren / Ma&apos;had Aly</option>
 <option value="Sekolah Lanjutan">Sekolah Lanjutan (SMA/SMK/MA)</option>
 <option value="Wirausaha">Wirausaha / Bisnis</option>
 <option value="Lainnya">Lainnya</option>
 </CustomSelect>
 </div>

 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <School className="w-3.5 h-3.5 text-emerald-600" /> Nama Perguruan Tinggi / Universitas
 </label>
 <IconInput
 type="text"
 value={formData.perguruan_tinggi}
 onChange={(e) => setFormData({ ...formData, perguruan_tinggi: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="Nama universitas / kampus..."
 />
 </div>

 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <Briefcase className="w-3.5 h-3.5 text-emerald-600" /> Pekerjaan / Jabatan
 </label>
 <IconInput
 type="text"
 value={formData.pekerjaan}
 onChange={(e) => setFormData({ ...formData, pekerjaan: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="Pekerjaan / posisi saat ini..."
 />
 </div>

 <div>
 <label className="font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
 <Building className="w-3.5 h-3.5 text-emerald-600" /> Instansi / Nama Perusahaan
 </label>
 <IconInput
 type="text"
 value={formData.instansi}
 onChange={(e) => setFormData({ ...formData, instansi: e.target.value })}
 className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] px-3.5 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100 transition-all"
 placeholder="Nama tempat bekerja / wirausaha..."
 />
 </div>
 </div>

 <div className="flex justify-end pt-4 border-t border-emerald-200/80 dark:border-emerald-800/60">
 <button
 type="submit"
 disabled={saving}
 className="inline-flex h-10 items-center justify-center gap-2 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
 >
 {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
 <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}</span>
 </button>
 </div>
 </form>
 </div>

 {/* Right Column: Alumni Announcements Card */}
 <div className="lg:col-span-4">
 <div className="rounded-[22px] border-2 border-emerald-300 bg-white shadow-md shadow-emerald-500/10 overflow-hidden dark:border-emerald-700/80 dark:bg-[#1B2433]">
 <div className="p-4 sm:p-5 border-b border-emerald-200/80 dark:border-emerald-800/60 flex items-center gap-3">
 <div className="size-10 rounded-xl bg-amber-500 text-white shadow-xs flex items-center justify-center shrink-0">
 <Megaphone className="w-5 h-5" />
 </div>
 <div>
 <h3 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
 Pengumuman Sekolah &amp; Alumni
 </h3>
 <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
 Kabar alumni &amp; informasi resmi sekolah
 </p>
 </div>
 </div>

 {announcements.length === 0 ? (
 <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500">
 Belum ada pengumuman alumni saat ini.
 </div>
 ) : (
 <div className="divide-y divide-emerald-100/80 dark:divide-emerald-900/40 text-xs">
 {announcements.map((ann, idx) => (
 <div key={ann.id || idx} className="p-4 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-colors space-y-1.5">
 <h4 className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-2">
 {ann.judul_pengumuman || ann.judul || 'Informasi Alumni'}
 </h4>
 {ann.isi && (
 <p className="text-slate-500 dark:text-slate-400 line-clamp-2 text-xs">
 {ann.isi}
 </p>
 )}
 <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 font-medium pt-0.5">
 <Calendar className="w-3 h-3" />
 <span>{ann.created_at ? new Date(ann.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}</span>
 </div>
 </div>
 ))}
 </div>
 )}
 </div>
 </div>
 </div>
 </div>
 </PageContainer>
)
}
