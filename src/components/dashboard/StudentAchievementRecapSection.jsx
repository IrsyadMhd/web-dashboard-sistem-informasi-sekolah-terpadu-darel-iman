import React, { useState, useMemo, useCallback } from 'react'
import CustomSelect from '@/components/ui/CustomSelect'
import {
 Award,
 BookOpen,
 Trophy,
 Activity,
 Sparkles,
 Search,
 RefreshCw,
 Eye,
 ShieldCheck,
 Download as Download1,
 ArrowUpDown,
 ArrowUp,
 ArrowDown,
} from 'lucide-react'

import {
 Avatar,
 AvatarImage,
 AvatarFallback,
} from '@/components/ui/avatar'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AppPagination, AppEmptyState } from '../app'
import AppModal from '../app/AppModal'
import { globalToast } from '@/components/app'

import {
 TableRoot,
 TableHeader,
 TableBody,
 TableHead,
 TableRow,
 TableCell,
} from '@/components/ui/table'

export default function StudentAchievementRecapSection({
 achievements = [],
 title = 'Rekapitulasi Prestasi Siswa',
 subtitle = 'Daftar pencapaian Tahfizh Al-Qur’an, MTQ, Karakter, Akademik/LKTI, dan Ekstrakurikuler/Pentas PAI',
 onRefresh,
}) {
 const [searchTerm, setSearchTerm] = useState('')
 const [categoryFilter, setCategoryFilter] = useState('all')
 const [unitFilter, setUnitFilter] = useState('all')
 const [perPage, setPerPage] = useState(10)
 const [currentPage, setCurrentPage] = useState(1)
 const [selectedDetail, setSelectedDetail] = useState(null)
 const [sortConfig, setSortConfig] = useState({ key: 'tanggal_prestasi', direction: 'desc' })

 // Combined data list fallback
 const dataList = useMemo(() => {
 return Array.isArray(achievements) ? achievements : []
 }, [achievements])

 // Extract unique education units from achievements data
 const availableUnits = useMemo(() => {
 const units = new Set()
 dataList.forEach((item) => {
 if (item.unit_nama) units.add(item.unit_nama)
 })
 return Array.from(units)
 }, [dataList])

 // Helper filter per category
 const getCategoryStudents = useCallback((catKey) => {
 return dataList.filter((item) => {
 const jenis = String(item.jenis_prestasi || '').toLowerCase()
 const nama = String(item.nama_prestasi || '').toLowerCase()
 const comb = `${jenis} ${nama}`

 if (catKey === 'tahfizh') {
 return comb.includes('tahfiz') || comb.includes('qur') || comb.includes('hafalan') || comb.includes('mtq') || comb.includes('tilawah') || comb.includes('kaligrafi') || comb.includes('pidato') || comb.includes('da’i') || comb.includes('dai')
 }
 if (catKey === 'karakter') {
 return comb.includes('karakter') || comb.includes('akhlak') || comb.includes('mutabaah') || comb.includes('ibadah') || comb.includes('disiplin') || comb.includes('santri') || comb.includes('asrama')
 }
 if (catKey === 'akademik') {
 return comb.includes('akademik') || comb.includes('sains') || comb.includes('matematika') || comb.includes('lkti') || comb.includes('karya ilmiah') || comb.includes('literasi') || comb.includes('cerdas cermat') || comb.includes('olimpiade')
 }
 if (catKey === 'ekstrakurikuler') {
 return comb.includes('ekstra') || comb.includes('pentas pai') || comb.includes('pencak silat') || comb.includes('panahan') || comb.includes('futsal') || comb.includes('sepak') || comb.includes('renang') || comb.includes('olahraga') || comb.includes('bela diri')
 }
 return true
 })
 }, [dataList])

 // Category counts breakdown
 const stats = useMemo(() => {
 const total = dataList.length
 const tahfizh = getCategoryStudents('tahfizh').length
 const karakter = getCategoryStudents('karakter').length
 const akademik = getCategoryStudents('akademik').length
 const ekstrakurikuler = getCategoryStudents('ekstrakurikuler').length

 return { total, tahfizh, karakter, akademik, ekstrakurikuler }
 }, [dataList, getCategoryStudents])

 // Filtered & sorted achievements
 const filteredAchievements = useMemo(() => {
 const filtered = dataList.filter((item) => {
 // 1. Search Filter
 const matchSearch =
 !searchTerm ||
 String(item.nama_siswa || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
 String(item.nis || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
 String(item.nama_prestasi || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
 String(item.kelas_nama || '').toLowerCase().includes(searchTerm.toLowerCase())

 // 2. Category Filter
 let matchCategory = true
 if (categoryFilter !== 'all') {
 const catItems = getCategoryStudents(categoryFilter)
 matchCategory = catItems.some((c) => c.id === item.id || c.nama_siswa === item.nama_siswa)
 }

 // 3. Unit Filter
 const matchUnit = unitFilter === 'all' || item.unit_nama === unitFilter

 return matchSearch && matchCategory && matchUnit
 })

 if (!sortConfig?.key) return filtered
 const dir = sortConfig.direction === 'desc' ? -1 : 1
 return [...filtered].sort((a, b) => {
 const va = a?.[sortConfig.key] ?? ''
 const vb = b?.[sortConfig.key] ?? ''
 if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
 return String(va).localeCompare(String(vb), 'id', { numeric: true, sensitivity: 'base' }) * dir
 })
 }, [dataList, searchTerm, categoryFilter, unitFilter, getCategoryStudents, sortConfig])

 // Pagination calculation
 const isShowAll = String(perPage) === 'all'
 const effectivePerPage = isShowAll ? Math.max(1, filteredAchievements.length) : (Number(perPage) || 10)
 const totalPages = isShowAll ? 1 : (Math.ceil(filteredAchievements.length / effectivePerPage) || 1)
 const paginatedData = useMemo(() => {
 if (isShowAll) return filteredAchievements
 const start = (currentPage - 1) * effectivePerPage
 return filteredAchievements.slice(start, start + effectivePerPage)
 }, [filteredAchievements, currentPage, effectivePerPage, isShowAll])

 const getInitials = (name) => {
 if (!name) return 'S'
 const parts = String(name).trim().split(' ')
 if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
 return String(name).slice(0, 2).toUpperCase()
 }

 // Category Badge Mapper
 const renderCategoryBadge = (jenis, nama) => {
 const comb = `${jenis || ''} ${nama || ''}`.toLowerCase()

 if (comb.includes('tahfiz') || comb.includes('qur') || comb.includes('mtq') || comb.includes('kaligrafi') || comb.includes('pidato')) {
 return (
 <Badge color="emerald" size="sm" prefixIcon={<BookOpen className="h-3 w-3" />}>
 Tahfizh & MTQ
 </Badge>
 )
 }
 if (comb.includes('karakter') || comb.includes('akhlak') || comb.includes('mutabaah') || comb.includes('disiplin')) {
 return (
 <Badge color="purple" size="sm" prefixIcon={<ShieldCheck className="h-3 w-3 text-white" />}>
 Karakter & Akhlak
 </Badge>
 )
 }
 if (comb.includes('akademik') || comb.includes('sains') || comb.includes('matematika') || comb.includes('lkti') || comb.includes('cerdas cermat')) {
 return (
 <Badge color="cyan" size="sm" prefixIcon={<Sparkles className="h-3 w-3" />}>
 Akademik & LKTI
 </Badge>
 )
 }
 if (comb.includes('pentas pai') || comb.includes('silat') || comb.includes('panahan') || comb.includes('futsal') || comb.includes('renang') || comb.includes('ekstra')) {
 return (
 <Badge color="sky" size="sm" prefixIcon={<Activity className="h-3 w-3" />}>
 Pentas PAI & Olahraga
 </Badge>
 )
 }
 return (
 <Badge color="amber" size="sm" prefixIcon={<Trophy className="h-3 w-3" />}>
 Prestasi Siswa
 </Badge>
 )
 }

 const handleExportCSV = () => {
 if (!filteredAchievements.length) {
 globalToast.warning('Belum Ada Data Prestasi', 'Tidak ada data prestasi untuk diekspor.')
 return
 }
 const escapeCell = (val) => `"${String(val ?? '-').replace(/"/g, '""')}"`
 const headers = ['Nama Siswa', 'NIS', 'Unit Pendidikan', 'Kelas', 'Kategori', 'Nama Prestasi', 'Tingkat', 'Tanggal', 'Skor/Nilai']
 const rows = filteredAchievements.map((item) => [
 escapeCell(item.nama_siswa),
 escapeCell(item.nis),
 escapeCell(item.unit_nama),
 escapeCell(item.kelas_nama),
 escapeCell(item.jenis_prestasi),
 escapeCell(item.nama_prestasi),
 escapeCell(item.tingkat_prestasi),
 escapeCell(item.tanggal_prestasi),
 escapeCell(item.nilai_prestasi || '-'),
 ])
 const csvString = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
 const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' })
 const url = URL.createObjectURL(blob)
 const link = document.createElement('a')
 link.href = url
 link.setAttribute('download', `Rekap_Prestasi_Siswa_${new Date().toISOString().slice(0, 10)}.csv`)
 document.body.appendChild(link)
 link.click()
 document.body.removeChild(link)
 URL.revokeObjectURL(url)
 globalToast.success('Ekspor CSV Berhasil', `Berhasil mengekspor ${filteredAchievements.length} data prestasi ke CSV.`)
 }

 return (
 <section className="space-y-4">
 {/* 1. Summary Cards Top (5 Columns - Uniform Height, Vibrant Solid Badges, Crisp Alignment) */}
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-stretch">
 {[
  {
   key: 'all',
   label: 'Total Prestasi',
   subtitle: 'Seluruh Kategori',
   count: stats.total,
   students: getCategoryStudents('all'),
   icon: Award,
   iconBox: 'bg-amber-500 text-white shadow-sm shadow-amber-500/25',
   countBadge: 'bg-amber-500 text-white',
   avatarFallback: 'bg-amber-600 text-white',
   activeBorder: 'border-amber-500 ring-2 ring-amber-500/25 shadow-md',
   hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-600',
   moreColor: 'text-amber-600 dark:text-amber-400',
   moreLabel: 'siswa berprestasi lainnya',
  },
  {
   key: 'tahfizh',
   label: 'Tahfizh & MTQ',
   subtitle: 'Hafalan & Kaligrafi',
   count: stats.tahfizh,
   students: getCategoryStudents('tahfizh'),
   icon: BookOpen,
   iconBox: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
   countBadge: 'bg-emerald-600 text-white',
   avatarFallback: 'bg-emerald-600 text-white',
   activeBorder: 'border-emerald-500 ring-2 ring-emerald-500/25 shadow-md',
   hoverBorder: 'hover:border-emerald-400 dark:hover:border-emerald-600',
   moreColor: 'text-emerald-600 dark:text-emerald-400',
   moreLabel: 'siswa keagamaan lainnya',
  },
  {
   key: 'karakter',
   label: 'Karakter & Akhlak',
   subtitle: 'Ibadah & Rapor Sikap',
   count: stats.karakter,
   students: getCategoryStudents('karakter'),
   icon: ShieldCheck,
   iconBox: 'bg-violet-600 text-white shadow-sm shadow-violet-600/25',
   countBadge: 'bg-violet-600 text-white',
   avatarFallback: 'bg-violet-600 text-white',
   activeBorder: 'border-violet-500 ring-2 ring-violet-500/25 shadow-md',
   hoverBorder: 'hover:border-violet-400 dark:hover:border-violet-600',
   moreColor: 'text-violet-600 dark:text-violet-400',
   moreLabel: 'santri lainnya',
  },
  {
   key: 'akademik',
   label: 'Akademik & Sains',
   subtitle: 'Olimpiade & Cerdas Cermat',
   count: stats.akademik,
   students: getCategoryStudents('akademik'),
   icon: Sparkles,
   iconBox: 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/25',
   countBadge: 'bg-cyan-600 text-white',
   avatarFallback: 'bg-cyan-600 text-white',
   activeBorder: 'border-cyan-500 ring-2 ring-cyan-500/25 shadow-md',
   hoverBorder: 'hover:border-cyan-400 dark:hover:border-cyan-600',
   moreColor: 'text-cyan-600 dark:text-cyan-400',
   moreLabel: 'siswa akademik lainnya',
  },
  {
   key: 'ekstrakurikuler',
   label: 'Pentas PAI & Ekstra',
   subtitle: 'Silat, Panahan & Futsal',
   count: stats.ekstrakurikuler,
   students: getCategoryStudents('ekstrakurikuler'),
   icon: Trophy,
   iconBox: 'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
   countBadge: 'bg-sky-600 text-white',
   avatarFallback: 'bg-sky-600 text-white',
   activeBorder: 'border-sky-500 ring-2 ring-sky-500/25 shadow-md',
   hoverBorder: 'hover:border-sky-400 dark:hover:border-sky-600',
   moreColor: 'text-sky-600 dark:text-sky-400',
   moreLabel: 'siswa lainnya',
  },
 ].map((card) => {
  const IconComp = card.icon
  const isActive = categoryFilter === card.key
  return (
   <div
    key={card.key}
    role="button"
    tabIndex={0}
    onClick={() => {
     setCategoryFilter(card.key)
     setCurrentPage(1)
    }}
    onKeyDown={(e) => {
     if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setCategoryFilter(card.key)
      setCurrentPage(1)
     }
    }}
    className={`flex h-full flex-col cursor-pointer rounded-[20px] border-2 bg-white dark:bg-[#1B2433] p-4 shadow-sm transition-all hover:shadow-md ${
     isActive
      ? card.activeBorder
      : `border-emerald-200 dark:border-emerald-800/80 ${card.hoverBorder}`
    }`}
   >
    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-emerald-100 dark:border-emerald-800/80 min-h-[54px]">
     <div className="flex items-center gap-2.5 min-w-0">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBox}`}>
       <IconComp className="h-4.5 w-4.5" />
      </div>
      <div className="min-w-0">
       <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">{card.label}</p>
       <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold block truncate">{card.subtitle}</span>
      </div>
     </div>
     <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-black shadow-xs ${card.countBadge}`}>
      {card.count}
     </span>
    </div>

    <div className="mt-3 flex-1 flex flex-col justify-center space-y-1.5 min-h-[52px]">
     {card.students.length === 0 ? (
      <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 py-2 text-center">
       Belum ada data
      </p>
     ) : (
      <>
       {card.students.slice(0, 2).map((st, i) => (
        <div key={i} className="flex items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 p-2">
         <Avatar size="xs" className="shrink-0">
          {st.avatar_url ? (
           <AvatarImage src={st.avatar_url} alt={st.nama_siswa} />
          ) : (
           <AvatarFallback className={`${card.avatarFallback} font-extrabold text-[9px]`}>
            {getInitials(st.nama_siswa)}
           </AvatarFallback>
          )}
         </Avatar>
         <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{st.nama_siswa}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{st.kelas_nama} • NIS {st.nis}</p>
         </div>
        </div>
       ))}
       {card.students.length > 2 && (
        <p className={`text-[10px] font-bold ${card.moreColor} text-center pt-0.5`}>
         +{card.students.length - 2} {card.moreLabel}
        </p>
       )}
      </>
     )}
    </div>
   </div>
  )
 })}
 </div>

 {/* 2. HeroUI Master Data Table Container */}
 <div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-[#1B2433]">
 {/* Toolbar Baris 1: Title + Action Buttons */}
 <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent p-4 sm:p-6">
 <div>
 <div className="flex items-center gap-2">
 <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
 <Badge color="primary" size="sm">
 Database Riil ({filteredAchievements.length})
 </Badge>
 </div>
 <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
 </div>

 <div className="flex items-center gap-2">
 {/* Soft Pastel Squircle Button Export CSV */}
 <button
  type="button"
  onClick={handleExportCSV}
  title="Ekspor CSV"
  aria-label="Ekspor Data Rekapitulasi CSV"
  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 hover:bg-amber-600 text-white shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
  >
  <Download1 className="h-4 w-4 stroke-[2.2]" />
  </button>

 {/* Soft Pastel Squircle Button Refresh */}
 {onRefresh && (
 <button
  type="button"
  onClick={onRefresh}
  title="Segarkan Data"
  aria-label="Segarkan Data"
  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-emerald-600 shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
  >
  <RefreshCw className="h-4 w-4 stroke-[2.2]" />
  </button>
 )}
 </div>
 </div>

 	{/* Toolbar Baris 2: Search + Filter Dropdowns + perPage (Pasti 1 Baris Sejajar) */}
	<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-emerald-50/50 dark:from-emerald-950/20 dark:to-teal-950/10 p-3.5 sm:p-4 border-b border-emerald-200/80 dark:border-emerald-800/60">
		{/* Search Input */}
		<div className="relative min-w-[200px] max-w-md flex-1">
			<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
			<input
				type="text"
				placeholder="Cari nama siswa, NIS, atau prestasi..."
				value={searchTerm}
				onChange={(e) => {
					setSearchTerm(e.target.value)
					setCurrentPage(1)
				}}
				className="w-full rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
			/>
		</div>

		{/* Filter Kategori & Tampilkan: 10 dalam 1 Baris Sejajar (flex-nowrap) */}
		<div className="flex items-center gap-2.5 shrink-0 flex-nowrap overflow-x-auto">
			{/* Filter Kategori */}
			<CustomSelect
				value={categoryFilter}
				onChange={(e) => {
					setCategoryFilter(e.target.value)
					setCurrentPage(1)
				}}
				className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white py-2 px-3 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:bg-slate-900 dark:text-slate-200 cursor-pointer shrink-0 min-w-[155px]"
			>
				<option value="all">Semua Kategori</option>
				<option value="tahfizh">Tahfizh Al-Qur'an</option>
				<option value="santri">Santri Pesantren</option>
				<option value="olahraga">Sepakbola / Ekstrakurikuler</option>
				<option value="lomba">Lomba Pembelajaran</option>
				<option value="akademik">Akademik Umum</option>
			</CustomSelect>

			{/* Filter Unit Pendidikan */}
			{availableUnits.length > 1 && (
				<CustomSelect
					value={unitFilter}
					onChange={(e) => {
						setUnitFilter(e.target.value)
						setCurrentPage(1)
					}}
					className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white py-2 px-3 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:bg-slate-900 dark:text-slate-200 cursor-pointer shrink-0"
				>
					<option value="all">Semua Unit</option>
					{availableUnits.map((u) => (
						<option key={u} value={u}>
							{u}
						</option>
					))}
				</CustomSelect>
			)}

			{/* perPage Select berdampingan dalam 1 baris */}
			<div className="flex items-center gap-1.5 pl-2 border-l border-emerald-200/80 dark:border-emerald-800/60 shrink-0">
				<span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap font-semibold">Tampilkan:</span>
				<CustomSelect
					value={perPage}
					onChange={(e) => {
						setPerPage(Number(e.target.value))
						setCurrentPage(1)
					}}
					className="rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white py-2 px-2 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none dark:bg-slate-900 dark:text-slate-200 cursor-pointer shrink-0 w-16"
				>
					<option value={10}>10</option>
					<option value={20}>20</option>
					<option value={50}>50</option>
					<option value={100}>100</option>
				</CustomSelect>
			</div>
		</div>
	</div>

	{/* HeroUI Table */}
 <div className="overflow-x-auto">
 <TableRoot className="w-full text-left border-collapse text-xs min-w-[940px]">
 <TableHeader className="bg-gradient-to-r from-emerald-100/90 via-teal-50/70 to-emerald-100/90 dark:from-emerald-950/90 dark:via-teal-950/70 dark:to-emerald-950/90 border-b-2 border-emerald-200/90 dark:border-emerald-800/60 text-[10px] font-black uppercase tracking-[0.12em] text-slate-800 dark:text-slate-100">
  <TableRow className="hover:bg-transparent">
  <TableHead className="w-12 text-center text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">#</TableHead>
  <TableHead className="w-16 text-center text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100">Avatar</TableHead>
  {[
    { key: 'nama_siswa', label: 'Nama Siswa & NIS' },
    { key: 'unit_nama', label: 'Unit & Kelas' },
    { key: 'jenis_prestasi', label: 'Kategori' },
    { key: 'nama_prestasi', label: 'Nama Prestasi & Pencapaian' },
    { key: 'tingkat_prestasi', label: 'Tingkat' },
    { key: 'tanggal_prestasi', label: 'Tanggal' },
    { key: 'nilai_prestasi', label: 'Skor/Nilai', center: true },
  ].map((col) => {
    const active = sortConfig.key === col.key
    return (
      <TableHead key={col.key} className={`text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 ${col.center ? 'text-center' : ''}`}>
        <button
          type="button"
          onClick={() =>
            setSortConfig((prev) => ({
              key: col.key,
              direction: prev.key === col.key && prev.direction === 'asc' ? 'desc' : 'asc',
            }))
          }
          className="inline-flex items-center gap-1 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer uppercase font-extrabold"
        >
          <span>{col.label}</span>
          {active ? (
            sortConfig.direction === 'desc' ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />
          ) : (
            <ArrowUpDown className="size-3 opacity-50" />
          )}
        </button>
      </TableHead>
    )
  })}
  <TableHead className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-100 text-right pr-6"></TableHead>
  </TableRow>
 </TableHeader>
 <TableBody>
 {paginatedData.length === 0 ? (
 <TableRow>
 <TableCell colSpan={10} className="py-4">
 <AppEmptyState
 icon={Award}
 title="Belum Ada Rekapitulasi Prestasi"
 description="Tidak ada data rekapitulasi prestasi siswa yang cocok dengan filter pencarian saat ini."
 />
 </TableCell>
 </TableRow>
 ) : (
 paginatedData.map((item, idx) => (
 <TableRow
 key={item.id || idx}
 className="transition-all duration-150 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 border-b border-emerald-100/80 dark:border-emerald-800/60 group"
 >
 <TableCell className="text-center text-xs font-semibold text-slate-400">
 {(currentPage - 1) * perPage + idx + 1}
 </TableCell>

 {/* Kolom Avatar Siswa */}
 <TableCell className="text-center py-2">
 <Avatar size="md" className="mx-auto ring-2 ring-emerald-500/20 shadow-xs">
 {item.avatar_url ? (
 <AvatarImage src={item.avatar_url} alt={item.nama_siswa} />
 ) : (
 <AvatarFallback className={item.gender === 'female' ? "bg-teal-700 text-white font-extrabold text-xs" : "bg-emerald-700 text-white font-extrabold text-xs"}>
 {getInitials(item.nama_siswa)}
 </AvatarFallback>
 )}
 </Avatar>
 </TableCell>

 {/* Siswa & Profil */}
 <TableCell>
 <div className="space-y-0.5 py-1">
 <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
 {item.nama_siswa}
 </p>
 <div className="flex items-center gap-1.5 flex-wrap">
 <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">NIS: {item.nis}</span>
 <span className="inline-block h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700"></span>
 <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
 {item.gender === 'female' ? 'Akhwat (P)' : 'Ikhwan (L)'}
 </span>
 </div>
 </div>
 </TableCell>

 {/* Unit & Kelas */}
 <TableCell>
 <div>
 <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{item.unit_nama}</p>
 <p className="text-xs text-slate-500 dark:text-slate-400">{item.kelas_nama}</p>
 </div>
 </TableCell>

 {/* Kategori */}
 <TableCell>{renderCategoryBadge(item.jenis_prestasi, item.nama_prestasi)}</TableCell>

 {/* Nama Prestasi */}
 <TableCell>
 <div className="max-w-md">
 <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
 {item.nama_prestasi}
 </p>
 {item.keterangan && (
 <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
 {item.keterangan}
 </p>
 )}
 </div>
 </TableCell>

 {/* Tingkat */}
 <TableCell>
 <Badge color="gray" size="sm">
 {item.tingkat_prestasi || 'Internal'}
 </Badge>
 </TableCell>

 {/* Tanggal */}
 <TableCell className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
 {item.tanggal_prestasi
 ? new Date(item.tanggal_prestasi).toLocaleDateString('id-ID', {
 day: 'numeric',
 month: 'short',
 year: 'numeric',
 })
 : '-'}
 </TableCell>

 {/* Skor */}
 <TableCell className="text-center font-bold text-xs text-emerald-600 dark:text-emerald-400">
 {item.nilai_prestasi !== null && item.nilai_prestasi !== undefined ? item.nilai_prestasi : '—'}
 </TableCell>

 {/* Aksi */}
 <TableCell className="text-right pr-6">
 <Button
 variant="view"
 size="xs"
 iconOnly
 onClick={() => setSelectedDetail(item)}
 title="Lihat Detail Prestasi Siswa"
 aria-label={`Lihat Detail Prestasi ${item.nama_siswa || 'Siswa'}`}
 >
 <Eye className="h-4 w-4" />
 </Button>
 </TableCell>
 </TableRow>
 ))
 )}
 </TableBody>
 </TableRoot>
 </div>

 {/* Footer Pagination Container (Canonical AppPagination 10/20/50/100/Semua) */}
 {filteredAchievements.length > 0 && (
 <div className="border-t border-emerald-200/80 dark:border-emerald-800/60 px-4 py-3 bg-gradient-to-r from-emerald-50/30 via-transparent to-emerald-50/30 dark:from-emerald-950/20 dark:to-teal-950/10">
 <AppPagination
 currentPage={currentPage}
 totalItems={filteredAchievements.length}
 itemsPerPage={perPage}
 onPageChange={(page) => setCurrentPage(page)}
 onItemsPerPageChange={(val) => {
 setPerPage(val)
 setCurrentPage(1)
 }}
 />
 </div>
 )}
 </div>

 {/* 3. Detail View Modal (AppModal) */}
 <AppModal
 isOpen={Boolean(selectedDetail)}
 onClose={() => setSelectedDetail(null)}
 title="Detail Rekapitulasi Prestasi Siswa"
 description="Data Terintegrasi Sistem"
 icon={Award}
 maxWidth="max-w-xl"
 variant="emerald"
 zIndex={60}
 footer={
 <button
 type="button"
 onClick={() => setSelectedDetail(null)}
 className="h-9.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 text-xs font-black transition-all cursor-pointer active:scale-95"
 >
 Tutup
 </button>
 }
 >
 {selectedDetail && (
 <>
 {/* Profil Siswa */}
 <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-emerald-200 dark:border-emerald-800/60">
 <Avatar size="md">
 {selectedDetail.avatar_url ? (
 <AvatarImage src={selectedDetail.avatar_url} alt={selectedDetail.nama_siswa} />
 ) : (
 <AvatarFallback className="bg-emerald-600 text-white font-bold text-sm">
 {getInitials(selectedDetail.nama_siswa)}
 </AvatarFallback>
 )}
 </Avatar>
 <div>
 <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
 {selectedDetail.nama_siswa}
 </h4>
 <p className="text-xs text-slate-500 dark:text-slate-400">
 NIS: {selectedDetail.nis} • {selectedDetail.unit_nama} ({selectedDetail.kelas_nama})
 </p>
 </div>
 </div>

 {/* Detail Prestasi Grid */}
 <div className="space-y-3">
 <div className="flex items-center justify-between">
 <span className="text-xs font-semibold text-slate-500">Kategori Prestasi</span>
 <div>{renderCategoryBadge(selectedDetail.jenis_prestasi)}</div>
 </div>

 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-3 dark:bg-slate-900">
 <p className="text-xs font-semibold text-slate-400">Judul / Nama Prestasi</p>
 <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
 {selectedDetail.nama_prestasi}
 </p>
 </div>

 <div className="grid grid-cols-2 gap-2">
 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-2.5 dark:bg-slate-900">
 <p className="text-xs font-semibold text-slate-400">Tingkat Prestasi</p>
 <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
 {selectedDetail.tingkat_prestasi || 'Internal'}
 </p>
 </div>
 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-2.5 dark:bg-slate-900">
 <p className="text-xs font-semibold text-slate-400">Tanggal Pencapaian</p>
 <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
 {selectedDetail.tanggal_prestasi || '-'}
 </p>
 </div>
 </div>

 {selectedDetail.nilai_prestasi !== null && selectedDetail.nilai_prestasi !== undefined && (
 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-2.5 dark:bg-slate-900 flex justify-between items-center">
 <span className="text-xs font-semibold text-slate-500">Skor / Nilai Prestasi</span>
 <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
 {selectedDetail.nilai_prestasi}
 </span>
 </div>
 )}

 {selectedDetail.keterangan && (
 <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white p-3 dark:bg-slate-900">
 <p className="text-xs font-semibold text-slate-400">Keterangan / Catatan Detail</p>
 <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
 {selectedDetail.keterangan}
 </p>
 </div>
 )}
 </div>
 </>
 )}
 </AppModal>
 </section>
 )
}
