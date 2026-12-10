import React, { useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import AppModal from './app/AppModal'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import {
  Search,
  X,
  UserCheck,
  GraduationCap,
  Users,
  BookOpen,
  Building2,
  School,
  FileText,
  Compass,
  ArrowRight,
} from 'lucide-react'
import { IconInput } from '@/components/ui/IconField'

const SYSTEM_INDEX = [
  // Master Unit & Organization
  { title: 'Unit Pendidikan', type: 'Unit', link: '/dashboard/students/unit-pendidikan', desc: 'Kelola TK, SD, SMP, SMA, Ponpes' },
  { title: 'Jenis Unit', type: 'Unit', link: '/dashboard/master-jenis-unit', desc: 'Master jenjang dan kategori unit' },
  { title: 'Master Jabatan', type: 'Pegawai', link: '/dashboard/master-jabatan', desc: 'Struktur jabatan & posisi pegawai' },

  // Pegawai & Guru
  { title: 'Data Pegawai & Tendik', type: 'Pegawai', link: '/dashboard/employees', desc: 'Direktori pegawai kependidikan' },
  { title: 'Portal Guru & Workspace', type: 'Guru', link: '/portal-guru', desc: 'Jadwal, presensi, & kelas guru' },
  { title: 'Chat & Komunikasi Pegawai', type: 'Pegawai', link: '/dashboard/chat-pegawai', desc: 'Pesan internal civitas sekolah' },

  // Siswa & Orang Tua
  { title: 'Data Lengkap Siswa', type: 'Siswa', link: '/dashboard/students', desc: 'Master data siswa aktif & alumni' },
  { title: 'Data Kelas & Rombel', type: 'Kelas', link: '/dashboard/students/kelas', desc: 'Manajemen ruang kelas dan rombel' },
  { title: 'Portal Siswa', type: 'Portal', link: '/portal-siswa', desc: 'Portal peserta didik' },
  { title: 'Portal Orang Tua', type: 'Portal', link: '/portal-orangtua', desc: 'Portal wali murid & komunikasi' },

  // Akademik & Mapel
  { title: 'Pengaturan Akademik & Kurikulum', type: 'Mapel', link: '/dashboard/akademik/pengaturan', desc: 'Tahun ajaran, semester, & kurikulum' },
  { title: 'Perencanaan Pembelajaran (CP/TP)', type: 'Mapel', link: '/dashboard/akademik/perencanaan', desc: 'Capaian & tujuan pembelajaran' },
  { title: 'Materi & Modul Ajar LMS', type: 'Mapel', link: '/dashboard/akademik/pembelajaran', desc: 'Bahan ajar & media digital' },
  { title: 'Bank Soal & Kisi-kisi', type: 'Mapel', link: '/dashboard/akademik/evaluasi', desc: 'Ujian CBT & kisi-kisi' },
  { title: 'Buku Nilai & Rapor', type: 'Mapel', link: '/dashboard/akademik/nilai-rapor', desc: 'Pengolahan rapor semester' },

  // Al-Qur'an & Keagamaan
  { title: 'Master Surah Al-Qur’an', type: 'Mapel', link: '/dashboard/master-quran-surah', desc: 'Daftar surah & juz setoran' },
  { title: 'Jadwal Sholat & Ibadah', type: 'Portal', link: '/dashboard/master-jadwal-sholat', desc: 'Waktu sholat & presensi ibadah' },
  { title: 'Doa & Dzikir Yaumiyah', type: 'Portal', link: '/dashboard/master-doa', desc: 'Kumpulan doa harian santri' },
  { title: 'Dashboard Mutabaah', type: 'Portal', link: '/dashboard/mutabaah', desc: 'Rekap ibadah harian santri' },

  // Absensi & Gerbang
  { title: 'Absensi Pembelajaran', type: 'Portal', link: '/dashboard/absensi-pembelajaran', desc: 'Presensi kelas & jam mengajar' },
  { title: 'Presensi & Scanner Gerbang', type: 'Portal', link: '/dashboard/rekap-absensi-gerbang', desc: 'Gate scanner RFID, QR Code & rekapitulasi kehadiran gerbang' },
  { title: 'Absensi Ibadah Santri', type: 'Portal', link: '/dashboard/absensi-ibadah', desc: 'Kehadiran sholat berjamaah' },

  // Laporan & Analytics
  { title: 'Laporan Presensi Siswa', type: 'Laporan', link: '/dashboard/laporan-absensi', desc: 'Rekapitulasi kehadiran & keterlambatan' },
  { title: 'Laporan Siswa & Kelulusan', type: 'Laporan', link: '/dashboard/laporan-siswa', desc: 'Statistik kesiswaan per unit' },
  { title: 'Laporan Alumni', type: 'Laporan', link: '/dashboard/laporan-alumni', desc: 'Tracer study & perguruan tinggi' },
  { title: 'Laporan SDM & Guru', type: 'Laporan', link: '/dashboard/yayasan/laporan/sdm', desc: 'Statistik kepegawaian yayasan' },
  { title: 'Laporan Rekapitulasi Prestasi Siswa', type: 'Laporan', link: '/dashboard/yayasan/laporan/prestasi', desc: 'Rekapitulasi prestasi per unit, kepala sekolah, dan divisi' },
]

const TYPE_ICONS = {
  Siswa: GraduationCap,
  Guru: UserCheck,
  Pegawai: Users,
  Mapel: BookOpen,
  Unit: Building2,
  Kelas: School,
  Portal: Compass,
  Laporan: FileText,
}

export default function GlobalSearchModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const roles = user?.roles || []
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('Semua')
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setQuery('')
      setActiveTab('Semua')
    }
  }, [isOpen])

  // Handle Ctrl+K globally
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (isOpen) {
          onClose()
        } else {
          // Trigger open via custom event or direct state if wrapped globally
          window.dispatchEvent(new CustomEvent('open-global-search'))
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const tabs = ['Semua', 'Siswa', 'Guru', 'Pegawai', 'Mapel', 'Unit', 'Kelas', 'Portal', 'Laporan']

  const filtered = SYSTEM_INDEX.filter((item) => {
    if (item.link?.includes('/unit-pendidikan') || item.link?.includes('/master-jenis-unit')) {
      const isDenied = roles.some((r) => [
        'kepalasekolah', 'kepsek', 'divisipendidikan', 'divisi_pendidikan', 'kepalabidangpendidikan'
      ].includes(String(r).toLowerCase().replace(/[\s_-]+/g, '')))
      const isSuperAdmin = roles.some((r) => String(r).toLowerCase().replace(/[\s_-]+/g, '').includes('superadmin'))
      if (isDenied && !isSuperAdmin) return false
    }
    if (item.link?.includes('/akademik/nilai-rapor') || item.link?.includes('/lms/penilaian') || item.link?.includes('/lms/rapor')) {
      const isDenied = roles.some((r) => [
        'yayasan', 'ketuayayasan', 'pengurusyayasan', 'sekretarisyayasan', 'bendaharayayasan',
        'kepalasekolah', 'divisipendidikan'
      ].includes(String(r).toLowerCase().replace(/[\s_-]+/g, '')))
      const isSuperAdmin = roles.some((r) => String(r).toLowerCase().replace(/[\s_-]+/g, '').includes('superadmin'))
      if (isDenied && !isSuperAdmin) return false
    }
    if (item.link?.includes('/portal-guru') || item.link?.includes('/dashboard/musyrif')) {
      const isDenied = roles.some((r) => [
        'yayasan', 'ketuayayasan', 'pengurusyayasan', 'sekretarisyayasan', 'bendaharayayasan', 'pengurus',
        'kepalasekolah', 'kepsek'
      ].includes(String(r).toLowerCase().replace(/[\s_-]+/g, '')))
      const isSuperAdmin = roles.some((r) => String(r).toLowerCase().replace(/[\s_-]+/g, '').includes('superadmin'))
      if (isDenied && !isSuperAdmin) return false
    }
    const isTeacherOnly = roles.some((r) => [
      'guru', 'gurumatapelajaran', 'gurutahfizh', 'gurubk', 'walikelas', 'musyrif', 'musyrifah'
    ].includes(String(r).toLowerCase().replace(/[\s_-]+/g, ''))) &&
      !roles.some((r) => [
        'superadmin', 'admin', 'tatausaha', 'tu', 'operator', 'kepalasekolah', 'kepsek', 'divisipendidikan'
      ].includes(String(r).toLowerCase().replace(/[\s_-]+/g, '')))

    if (isTeacherOnly && (
      item.link === '/dashboard/students' ||
      item.link?.includes('/unit-pendidikan') ||
      item.link?.includes('/master-jenis-unit') ||
      item.link?.includes('/master-jabatan') ||
      item.link === '/dashboard/employees' ||
      item.link?.includes('/absensi-gerbang') ||
      item.link?.includes('/rekap-absensi-gerbang') ||
      item.link?.includes('/laporan-alumni') ||
      item.link?.includes('/kelola-alumni') ||
      item.link?.includes('/laporan-tahfizh') ||
      item.link?.includes('/monitoring-tahfizh-ibadah') ||
      item.link?.includes('/yayasan')
    )) {
      return false
    }
    const matchesTab = activeTab === 'Semua' || item.type === activeTab
    const q = query.toLowerCase().trim()
    const matchesQuery = !q || item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.type.toLowerCase().includes(q)
    return matchesTab && matchesQuery
  })

  const handleSelect = (link) => {
    onClose()
    navigate(link)
  }

  return (
    <AppModal
      isOpen={isOpen}
      onClose={onClose}
      title="Pencarian Cepat Terpadu"
      badge="Ctrl + K"
      description="Cari Siswa, Guru, Pegawai, Mapel, Unit, Kelas, Portal, atau Laporan"
      icon={Search}
      maxWidth="max-w-xl"
      zIndex={70}
      bodyClassName="p-0"
      footer={
        <div className="flex w-full items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span>Tekan <kbd className="font-bold text-slate-700 dark:text-slate-200">Enter</kbd> untuk memilih</span>
          <span>Dareliman Edu</span>
        </div>
      }
    >
      {/* Search Input Bar */}
      <div className="flex items-center gap-2.5 border-b border-emerald-200/80 px-4 py-3 dark:border-emerald-800/60">
        <div className="flex-1 min-w-0">
          <IconInput
            ref={inputRef}
            type="text"
            placeholder="Cari Siswa, Guru, Pegawai, Mapel, Unit, Kelas, Portal, Laporan... (Ctrl + K)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 pr-3 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Hapus kata kunci"
            className="rounded-xl p-2 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <span className="hidden sm:inline-block rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          ESC
        </span>
      </div>

      {/* Filter Categories */}
      <div className="border-b border-emerald-100/80 px-4 py-2.5 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20">
        <div
          role="tablist"
          aria-label="Kategori pencarian global"
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-1 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/40 shadow-2xs"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-black transition-all duration-200 whitespace-nowrap cursor-pointer select-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
              >
                {tab}
              </button>
            )
          })}
        </div>
      </div>

      {/* Search Results List */}
      <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1">
        {filtered.length > 0 ? (
          filtered.map((item, idx) => {
            const IconComp = TYPE_ICONS[item.type] || Compass
            return (
              <div
                key={idx}
                onClick={() => handleSelect(item.link)}
                className="group flex items-center justify-between p-3 rounded-xl hover:bg-emerald-50/40 border border-transparent hover:border-emerald-200/80 cursor-pointer transition-all duration-150 dark:hover:bg-emerald-950/30 dark:hover:border-emerald-700"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] border border-emerald-200/80 dark:border-emerald-800/60 group-hover:scale-105 transition-transform dark:bg-emerald-950/40 dark:text-[#10B981] dark:border-emerald-800/60">
                    <IconComp className="h-4.5 w-4.5 stroke-[2]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-[#059669] dark:group-hover:text-[#10B981]">
                        {item.title}
                      </h4>
                      <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 uppercase tracking-wider dark:bg-emerald-950/40 dark:text-emerald-300">
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-300 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-[#059669] dark:text-[#10B981]" />
              </div>
            )
          })
        ) : (
          <div className="py-12 text-center text-slate-400">
            <Search className="mx-auto h-8 w-8 stroke-[1.5] text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Hasil Pencarian Tidak Ditemukan</p>
            <p className="text-xs text-slate-400 mt-1">Coba kata kunci lain atau pilih kategori yang berbeda.</p>
          </div>
        )}
      </div>
    </AppModal>
  )
}

GlobalSearchModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
}
