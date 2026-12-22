import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { lmsPresensiService } from '../../services/lmsPresensiService'
import { api } from '../../services/api'
import { Dialog } from '../ui/dialog'
import { IconTextarea } from '@/components/ui/IconField'
import CustomSelect from '@/components/ui/CustomSelect'
import AppModal from '@/components/app/AppModal'
import AppEmptyState from '@/components/app/AppEmptyState'

export default function KbmLiveMonitorPanel({
  unitId = '',
  initialData = null,
  canManageSubstitute = false,
  title = 'Pantauan Live KBM Kelas Hari Ini',
  subtitle = 'Deteksi otomatis guru mapel di kelas (toleransi 15 menit dari jadwal mulai)',
}) {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [modalTarget, setModalTarget] = useState(null)
  const [actionType, setActionType] = useState('substitute')
  const [substituteEmployeeId, setSubstituteEmployeeId] = useState('')
  const [substituteReason, setSubstituteReason] = useState('')

  const { data: livePayload, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['kbm-live-status', unitId || 'all'],
    queryFn: async () => {
      const res = await lmsPresensiService.getKbmLiveStatus(unitId ? { unit_id: unitId } : {})
      return res?.data || res
    },
    initialData: initialData || undefined,
    refetchInterval: 60000,
  })

  const { data: teacherOptions = [] } = useQuery({
    queryKey: ['kbm-substitute-teachers', unitId || 'all'],
    enabled: Boolean(modalTarget && canManageSubstitute),
    queryFn: async () => {
      const res = await api.get('/employees', {
        params: {
          per_page: 100,
          ...(unitId ? { unit_id: unitId } : {}),
        },
      })
      const rows = res?.data?.data?.data || res?.data?.data || res?.data || []
      return Array.isArray(rows) ? rows : []
    },
  })

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!modalTarget?.schedule_id) return null
      return lmsPresensiService.assignSubstitute(modalTarget.schedule_id, {
        action: actionType,
        substitute_employee_id: actionType === 'substitute' ? substituteEmployeeId : null,
        attendance_date: modalTarget.attendance_date,
        substitute_reason: substituteReason.trim() || undefined,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kbm-live-status'] })
      queryClient.invalidateQueries({ queryKey: ['tata-usaha-dashboard'] })
      setModalTarget(null)
      setSubstituteEmployeeId('')
      setSubstituteReason('')
    },
  })

  const summary = livePayload?.summary || {
    total_scheduled: 0,
    ongoing: 0,
    completed: 0,
    late_no_show: 0,
    waiting_checkin: 0,
    missed: 0,
    substituted: 0,
    excused: 0,
    kbm_compliance_rate: 0,
  }
  const sessions = Array.isArray(livePayload?.sessions) ? livePayload.sessions : []

  const filteredSessions = useMemo(() => {
    let list = sessions
    if (statusFilter === 'late_no_show') {
      list = list.filter((s) => s.status === 'late_no_show' || s.is_late_no_show)
    } else if (statusFilter === 'ongoing') {
      list = list.filter((s) => s.is_ongoing)
    } else if (statusFilter === 'missed') {
      list = list.filter((s) => s.status === 'missed')
    } else if (statusFilter === 'completed') {
      list = list.filter((s) => s.status === 'completed')
    } else if (statusFilter === 'substituted') {
      list = list.filter((s) => s.kbm_status === 'substituted' || s.status === 'excused')
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list
    const tokens = q.split(/\s+/).filter(Boolean)
    return list.filter((s) => {
      const hay = `${s.teacher_name || ''} ${s.class_name || ''} ${s.subject_name || ''} ${s.unit_name || ''}`.toLowerCase()
      return tokens.every((tok) => hay.includes(tok))
    })
  }, [sessions, statusFilter, searchQuery])

  const openManageModal = (sess, defaultAction = 'substitute') => {
    setModalTarget(sess)
    setActionType(defaultAction)
    setSubstituteEmployeeId(sess.substitute_employee_id || '')
    setSubstituteReason(sess.substitute_reason || '')
  }

  return (
    <div className="rounded-3xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] shadow-sm overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <BookOpenCheck className="size-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">{title}</h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300">
              Kepatuhan KBM: {summary.kbm_compliance_rate ?? 0}%
            </span>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200 text-xs font-black transition-all"
            >
              <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
          </div>
        </div>

        {/* Summary Chips + Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60">
          {[
            { key: 'all', label: `Semua (${sessions.length})` },
            { key: 'late_no_show', label: `Belum >15m (${summary.late_no_show || 0})`, danger: true },
            { key: 'ongoing', label: `Sedang KBM (${summary.ongoing || 0})` },
            { key: 'substituted', label: `Pengganti/Izin (${(summary.substituted || 0) + (summary.excused || 0)})` },
            { key: 'missed', label: `Jam Kosong (${summary.missed || 0})` },
            { key: 'completed', label: `Selesai (${summary.completed || 0})` },
          ].map((tab) => {
            const active = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                  active
                    ? tab.danger
                      ? 'bg-rose-600 text-white shadow-xs'
                      : 'bg-emerald-600 text-white shadow-xs'
                    : tab.danger && (summary.late_no_show || 0) > 0
                      ? 'text-rose-700 hover:bg-rose-100/70 dark:text-rose-300'
                      : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Searchbox Live KBM */}
        <div className="relative max-w-md">
          <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari guru, kelas, atau mata pelajaran..."
            className="w-full h-9.5 pl-9 pr-8 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian jadwal KBM"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 hover:bg-rose-500 text-slate-600 hover:text-white dark:bg-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {/* List */}
        {isLoading && sessions.length === 0 ? (
          <div className="py-8 text-center text-xs font-bold text-slate-400">Memuat status KBM hari ini...</div>
        ) : filteredSessions.length === 0 ? (
          <AppEmptyState
            title="Tidak Ada Jadwal KBM"
            description="Tidak ada jadwal KBM pada kategori atau kata kunci pencarian ini."
            actionLabel={searchQuery || statusFilter !== 'all' ? 'Reset Filter' : undefined}
            onAction={searchQuery || statusFilter !== 'all' ? () => { setSearchQuery(''); setStatusFilter('all') } : undefined}
          />
        ) : (
          <div className="max-h-[340px] overflow-y-auto pr-1 space-y-2.5">
            {filteredSessions.map((sess) => {
              const isLateNoShow = sess.status === 'late_no_show' || sess.is_late_no_show
              const isMissed = sess.status === 'missed'
              const isSubstituted = sess.kbm_status === 'substituted' || sess.status === 'substituted'
              const isExcused = sess.status === 'excused'
              return (
                <div
                  key={sess.id}
                  className={`rounded-2xl border-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    isLateNoShow || isMissed
                      ? 'border-rose-300 bg-rose-50/50 dark:border-rose-700/70 dark:bg-rose-950/20'
                      : 'border-[#b6f6d9] bg-white dark:border-emerald-800/70 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-slate-700 dark:text-slate-200">
                        <Clock className="size-3.5 text-emerald-600" />
                        {sess.start_time} - {sess.end_time}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {sess.class_name}
                      </span>
                      {sess.unit_name && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {sess.unit_name}
                        </span>
                      )}
                      {(isLateNoShow || isMissed) && (
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${sess.gate_checked_in ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200 border border-amber-300 dark:border-amber-700/70' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-200 border border-rose-300 dark:border-rose-700/70'}`}>
                          {sess.gate_checked_in ? 'Sudah di Sekolah (Belum ke Kelas)' : 'Belum Absen Gerbang'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-black text-slate-900 dark:text-white">
                      {sess.subject_name} — <span className="font-bold text-slate-600 dark:text-slate-300">{sess.teacher_name}</span>
                    </p>
                    {isSubstituted && sess.substitute_teacher_name && (
                      <p className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                        Pengganti: {sess.substitute_teacher_name} {sess.substitute_reason ? `• ${sess.substitute_reason}` : ''}
                      </p>
                    )}
                    {isExcused && sess.substitute_reason && (
                      <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        Keterangan Izin: {sess.substitute_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isLateNoShow ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-600 text-white">
                        <AlertTriangle className="size-3" /> Belum Masuk ({sess.elapsed_minutes || 15}m)
                      </span>
                    ) : isMissed ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/80 dark:text-rose-200 dark:border-rose-700/70">
                        <UserX className="size-3" /> Jam Kosong
                      </span>
                    ) : isExcused ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-700/70">
                        Guru Izin
                      </span>
                    ) : isSubstituted ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-violet-100 text-violet-800 border border-violet-300 dark:bg-violet-950/80 dark:text-violet-200 dark:border-violet-700/70">
                        <Users className="size-3" /> Digantikan
                      </span>
                    ) : sess.status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-700/70">
                        <CheckCircle2 className="size-3" /> Selesai
                      </span>
                    ) : sess.is_ongoing ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-950/80 dark:text-sky-200 dark:border-sky-700/70">
                        <UserCheck className="size-3" /> {sess.late_minutes >= 15 ? `KBM (Telat +${sess.late_minutes}m)` : 'Sedang KBM'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                        {sess.status === 'waiting_checkin' ? 'Menunggu Check-in' : 'Terjadwal'}
                      </span>
                    )}

                    {canManageSubstitute && sess.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => openManageModal(sess, 'substitute')}
                        className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-black shadow-xs transition-all active:scale-95"
                      >
                        Atur Pengganti / Izin
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Tunjuk Guru Pengganti / Tandai Izin (Standar HeroUI) */}
      <AppModal
        isOpen={Boolean(modalTarget)}
        onOpenChange={(open) => {
          if (!open) setModalTarget(null)
        }}
        showCloseButton={false}
        className="max-w-lg rounded-3xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white dark:bg-[#1B2433] p-0 overflow-hidden shadow-2xl shadow-emerald-950/20"
      >
        {modalTarget && (
          <div>
            <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-sm">
                  <Users className="size-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">Penanganan KBM Kelas</h4>
                  <p className="text-xs text-emerald-100">
                    {modalTarget.subject_name} • {modalTarget.class_name} ({modalTarget.start_time} - {modalTarget.end_time})
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup modal penanganan KBM"
                onClick={() => setModalTarget(null)}
                className="size-9 rounded-xl bg-white/20 hover:bg-rose-500 hover:text-white border border-white/25 flex items-center justify-center transition-all cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80">
                <button
                  type="button"
                  onClick={() => setActionType('substitute')}
                  className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${actionType === 'substitute' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-emerald-700'}`}
                >
                  Tunjuk Guru Pengganti
                </button>
                <button
                  type="button"
                  onClick={() => setActionType('excused')}
                  className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${actionType === 'excused' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:text-emerald-700'}`}
                >
                  Tandai Guru Izin
                </button>
              </div>

              {actionType === 'substitute' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-slate-700 dark:text-slate-200">
                    Pilih Guru Pengganti / Piket
                  </label>
                  <CustomSelect
                    value={substituteEmployeeId}
                    onChange={(e) => setSubstituteEmployeeId(e.target.value)}
                    options={[
                      { value: '', label: '-- Pilih Guru Pengganti --' },
                      ...teacherOptions.map((emp) => ({
                        value: String(emp.id),
                        label: emp.nama_lengkap || emp.name || 'Pegawai',
                      })),
                    ]}
                    placeholder="-- Pilih Guru Pengganti --"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 dark:text-slate-200">
                  Keterangan / Alasan
                </label>
                <IconTextarea
                  rows={3}
                  value={substituteReason}
                  onChange={(e) => setSubstituteReason(e.target.value)}
                  placeholder="Contoh: Guru sakit / dinas luar, digantikan oleh guru piket..."
                  className="w-full p-3.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 leading-relaxed"
                />
              </div>
            </div>

            <div className="bg-slate-100/90 dark:bg-slate-900/80 border-t border-emerald-200/80 dark:border-emerald-800/60 p-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalTarget(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 rounded-xl h-9.5 px-4 text-xs font-black border border-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={assignMutation.isPending || (actionType === 'substitute' && !substituteEmployeeId)}
                onClick={() => assignMutation.mutate()}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl h-9.5 px-5 text-xs font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 active:scale-95"
              >
                {assignMutation.isPending ? 'Menyimpan...' : 'Simpan Penanganan'}
              </button>
            </div>
          </div>
        )}
      </AppModal>
    </div>
  )
}

