import {
  useEffect,
  useState
} from 'react'
import {
  useNavigate
} from 'react-router-dom'
import { HeroUiHeader } from '../../components/ui/HeroUiHeader'
import {
  BookOpen,
  Calendar as CalendarIcon,
  CalendarDays,
  Clock,
  Filter,
  MapPin,
  PlayCircle,
  Search,
  ShieldCheck,
  Users
} from 'lucide-react'
import {
  lmsPresensiService
} from '../../services/lmsPresensiService'
import AppBreadcrumb from '../../components/app/AppBreadcrumb'
import AppBadge from '../../components/app/AppBadge'
import AppEmptyState from '../../components/app/AppEmptyState'
import AppSkeleton from '../../components/app/AppSkeleton'
import {
  Button
} from '@/components/ui/button'
import {
  Input
} from '@/components/ui/input'
import {
  DatePicker
} from '@/components/ui/date-picker'
import PageContainer from '../../components/app/PageContainer'

const todayDateStr = new Date().toLocaleDateString('en-CA')

export default function TeacherSchedulePage() {
 const navigate = useNavigate()
 const [selectedDate, setSelectedDate] = useState(todayDateStr)
 const [search, setSearch] = useState('')
 const [loading, setLoading] = useState(true)
 const [schedules, setSchedules] = useState([])

 useEffect(() => {
 let active = true
 const loadSchedule = async () => {
 setLoading(true)
 try {
 const response = await lmsPresensiService.getMySchedules(selectedDate)
 if (!active) return
 setSchedules(Array.isArray(response.data) ? response.data : (response.data?.schedules || []))
 } catch (err) {
 console.error('Failed to load teaching schedule:', err)
 if (active) setSchedules([])
 } finally {
 if (active) setLoading(false)
 }
 }
 loadSchedule()
 return () => {
 active = false
 }
 }, [selectedDate])

 const filteredSchedules = schedules.filter((s) => {
 const term = search.toLowerCase()
 const subject = (s.subject_name || s.nama_matpel || '').toLowerCase()
 const rombel = (s.class_name || s.rombel_nama || '').toLowerCase()
 return !term || subject.includes(term) || rombel.includes(term)
 })

 return (
 <PageContainer maxW="7xl" className="space-y-6 pb-12">
 {/* Breadcrumb & Header */}
 <div>
 <AppBreadcrumb items={[{ label: 'Absensi', href: '/absensi' }, { label: 'Jadwal Mengajar' }]} />
        <HeroUiHeader
          title="Jadwal Mengajar Guru"
          description="Daftar jam pelajaran mengajar Anda untuk presensi kelas & pembelajaran."
          icon={CalendarDays}
          roleBadge="Jadwal Guru"
          className="mt-3"
        />
 </div>

 {/* Toolbar / Filters */}
 <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-4 shadow-md shadow-emerald-500/10 dark:border-emerald-700/80 dark:bg-[#1B2433]">
 <div className="flex items-center gap-3 flex-1">
 <div className="relative flex-1 max-w-xs">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
 <Input
 type="text"
 placeholder="Cari mata pelajaran / rombel..."
 value={search}
 onChange={(e) => setSearch(e.target.value)}
 className="pl-9 text-xs"
 />
 </div>
 </div>

 <div className="flex items-center gap-2">
 <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
 <CalendarIcon size={15} /> Pilih Tanggal:
 </label>
 <DatePicker
 value={selectedDate}
 onChange={(e) => setSelectedDate(e.target.value)}
 className="w-44"
 inputClassName="h-8 text-xs font-semibold"
 />
 </div>
 </div>

 {/* Schedule List */}
 {loading ? (
 <AppSkeleton rows={5} />
 ) : filteredSchedules.length === 0 ? (
 <AppEmptyState
 title="Tidak ada jadwal mengajar"
 description={`Tidak ditemukan jadwal mengajar untuk tanggal ${new Date(selectedDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`}
 />
 ) : (
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
 {filteredSchedules.map((item) => (
 <div
 key={item.id}
 className="flex flex-col justify-between rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 shadow-md shadow-emerald-500/10 transition hover:border-emerald-300 dark:hover:border-emerald-700/80 hover:shadow-md dark:border-emerald-700/80 dark:bg-[#1B2433]"
 >
 <div>
 <div className="flex items-center justify-between gap-2 mb-3">
 <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
 <Clock size={13} /> {item.time || item.jam_ke || 'Jam Mengajar'}
 </span>
 <AppBadge variant={item.is_active ? 'success' : 'gray'}>
 {item.is_active ? 'Aktif Saat Ini' : 'Terjadwal'}
 </AppBadge>
 </div>

 <h3 className="text-lg font-bold text-slate-900 dark:text-white">
 {item.subject_name || item.nama_matpel || 'Mata Pelajaran'}
 </h3>

 <div className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
 <p className="flex items-center gap-2">
 <Users size={14} className="text-slate-400" />
 Rombel: <span className="font-semibold text-slate-800 dark:text-slate-100">{item.class_name || item.rombel_nama || '-'}</span>
 </p>
 {item.room && (
 <p className="flex items-center gap-2">
 <MapPin size={14} className="text-slate-400" />
 Ruangan: <span className="font-medium">{item.room}</span>
 </p>
 )}
 {item.total_students && (
 <p className="flex items-center gap-2">
 <BookOpen size={14} className="text-slate-400" />
 Jumlah Siswa: <span className="font-medium">{item.total_students} Siswa</span>
 </p>
 )}
 </div>
 </div>

 <div className="mt-5 pt-3 border-t border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-end">
 <Button
 variant="primary"
 appearance="fill"
 size="sm"
 onClick={() => navigate(`/absensi/presensi?schedule_id=${item.id}&date=${selectedDate}`)}
 >
 <PlayCircle className="mr-1.5 h-4 w-4" /> Mulai Presensi
 </Button>
 </div>
 </div>
 ))}
 </div>
 )}
 </PageContainer>
 )
}
