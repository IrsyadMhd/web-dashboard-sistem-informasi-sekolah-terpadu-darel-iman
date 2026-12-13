import React, { useState, useEffect, useMemo, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Users,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
  Check,
  RotateCcw,
  ShieldAlert,
  Search,
  Volume2,
} from 'lucide-react'
import api from '../../services/api'
import { equranService } from '../../services/equranService'
import Swal from '@/components/ui/compat/swal-heroui'
import HeroUiFilterSelect from '../ui/HeroUiFilterSelect'
import AppModal from '@/components/app/AppModal'
import { Badge } from '@/components/ui/badge'
import { IconTextarea } from '@/components/ui/IconField'

// Standar batas Juz 1..30 berdasarkan (surah, ayat)
const QURAN_JUZ_BOUNDARIES = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24],
  [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1],
  [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47],
  [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
]

export function getQuranJuzBySurahAyah(surahNumber, ayahNumber = 1) {
  const s = Number(surahNumber) || 1
  const a = Number(ayahNumber) || 1
  let juz = 1
  for (let i = 0; i < QURAN_JUZ_BOUNDARIES.length; i++) {
    const [bs, ba] = QURAN_JUZ_BOUNDARIES[i]
    if (s > bs || (s === bs && a >= ba)) {
      juz = i + 1
    } else {
      break
    }
  }
  return juz
}

const DEFAULT_FORM = {
  type: 'Ziyadah',
  juz: 30,
  surah_number: 78,
  ayat_start: 1,
  ayat_end: 5,
  baris: 4,
  kelancaran: 'Lancar',
  tajwid: 'Baik',
  makhraj: 'Baik',
  notes: '',
  murajaah_required: false,
}

const KELANCARAN_OPTIONS = [
  { value: 'Sangat Lancar', label: 'Sangat Lancar' },
  { value: 'Lancar', label: 'Lancar' },
  { value: 'Cukup', label: 'Cukup' },
  { value: 'Kurang', label: 'Kurang / Perlu Bimbingan' },
]

const TAJWID_OPTIONS = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Perlu Bimbingan', label: 'Perlu Bimbingan' },
]

const MAKHRAJ_OPTIONS = [
  { value: 'Sangat Baik', label: 'Sangat Baik' },
  { value: 'Baik', label: 'Baik' },
  { value: 'Perlu Bimbingan', label: 'Perlu Bimbingan' },
]

const TYPE_OPTIONS = [
  { value: 'Ziyadah', label: 'Ziyadah (Hafalan Baru)' },
  { value: 'Murajaah', label: 'Murajaah (Mengulang)' },
  { value: 'Tasmi', label: "Tasmi' (Setoran Sekali Duduk)" },
  { value: 'Ujian', label: 'Ujian Tahfizh' },
]

export default function TahfizhSetoranModal({
  isOpen,
  onClose,
  mode = 'teacher', // 'musyrif' | 'teacher'
  students = [],
  loadingStudents = false,
  initialStudentId = '',
  defaultClassId = '',
  quranSurahs: externalSurahs = [],
  onSaved,
}) {
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [form, setForm] = useState({ ...DEFAULT_FORM })
  const [surahs, setSurahs] = useState(externalSurahs || [])
  const [quranInputMode, setQuranInputMode] = useState('interactive')
  const [surahSearch, setSurahSearch] = useState('')
  const [modalAyatsList, setModalAyatsList] = useState([])
  const [loadingModalAyats, setLoadingModalAyats] = useState(false)

  const [lastStudentLog, setLastStudentLog] = useState(null)
  const [pendingMurajaah, setPendingMurajaah] = useState(null)
  const [loadingLastLog, setLoadingLastLog] = useState(false)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [verifyingMurajaah, setVerifyingMurajaah] = useState(false)
  const savingRef = useRef(false)

  // Sinkronkan master surah dari props atau fetch otomatis jika kosong
  useEffect(() => {
    if (Array.isArray(externalSurahs) && externalSurahs.length > 0) {
      setSurahs(externalSurahs)
    }
  }, [externalSurahs])

  useEffect(() => {
    if (!isOpen || surahs.length > 0) return
    let active = true
    api.get('/quran/surahs')
      .then((res) => {
        if (!active) return
        const list = res?.data?.data || res?.data || []
        if (Array.isArray(list) && list.length > 0) {
          setSurahs(list)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [isOpen, surahs.length])

  // Saat modal dibuka, inisialisasi siswa terpilih
  useEffect(() => {
    if (!isOpen) {
      setConfirmOpen(false)
      return
    }
    const targetId = initialStudentId
      ? String(initialStudentId)
      : (students[0]?.id ? String(students[0].id) : '')
    setSelectedStudentId(targetId)
    setSurahSearch('')
  }, [isOpen, initialStudentId, students])

  const selectedStudent = useMemo(
    () => students.find((s) => String(s.id) === String(selectedStudentId)) || null,
    [students, selectedStudentId]
  )

  const studentSelectOptions = useMemo(
    () =>
      students.map((s) => {
        const name = s.full_name || s.nama_lengkap || s.name || 'Santri'
        const nis = s.nis || s.nisn || ''
        const kelasOrKamar =
          s.kamar ||
          s.room_name ||
          s.kelas?.nama_kelas ||
          s.class_name ||
          (mode === 'musyrif' ? 'Asrama Pondok' : 'Rombel')
        return {
          value: String(s.id),
          label: `${name}${nis ? ` (NIS: ${nis})` : ''}`,
          subtext: kelasOrKamar,
          badge: mode === 'musyrif' ? 'Santri Binaan' : 'Siswa',
        }
      }),
    [students, mode]
  )

  // Ambil rekomendasi log terakhir & status tanggungan murajaah (format Musyrif)
  const fetchLastLogAndPending = async (sId) => {
    if (!sId) {
      setLastStudentLog(null)
      setPendingMurajaah(null)
      return
    }
    setLoadingLastLog(true)
    try {
      let res = await api.get('/musyrif/tahfizh/last-log', { params: { student_id: sId } }).catch(() => null)
      let log = res?.data?.data || null
      let pending = res?.data?.pending_murajaah || null

      // Fallback ke endpoint umum /tahfizh/last-hafalan jika akun tidak punya akses prefix /musyrif
      if (!res) {
        const fallback = await api.get(`/tahfizh/last-hafalan/${sId}`).catch(() => null)
        const fbData = fallback?.data?.data || fallback?.data || null
        if (fbData) {
          if (fbData.pending_murajaah) {
            pending = fbData.pending_murajaah
          }
          if (fbData.last_hafalan || fbData.hafalan_surah_number) {
            log = fbData.last_hafalan || fbData
          }
        }
      }

      setLastStudentLog(log)
      setPendingMurajaah(pending)

      if (pending) {
        const pSurahNum = Number(pending.surah_number) || 78
        const pStart = Number(pending.ayah_start) || 1
        const pEnd = Number(pending.ayah_end) || pStart
        setForm((prev) => ({
          ...prev,
          type: 'Murajaah',
          surah_number: pSurahNum,
          juz: getQuranJuzBySurahAyah(pSurahNum, pStart),
          ayat_start: pStart,
          ayat_end: pEnd,
          baris: Math.max(1, Math.ceil((pEnd - pStart + 1) * 0.75)),
          murajaah_required: true,
        }))
        return
      }

      if (log && log.hafalan_surah_number) {
        const surahNum = Number(log.hafalan_surah_number)
        const surahInfo = surahs.find((s) => Number(s.nomor) === surahNum)
        const maxAyat = Number(surahInfo?.jumlah_ayat) || 40
        const prevEnd = Number(log.hafalan_ayah_end) || 1
        const prevStart = Number(log.hafalan_ayah_start) || 1
        const notesLower = String(log.notes_teacher || '').toLowerCase()
        const kelLower = String(log.metadata?.kelancaran || '').toLowerCase()
        const needsRepeat = notesLower.includes('kurang') || notesLower.includes('perlu') || kelLower.includes('kurang') || kelLower.includes('perlu')

        if (needsRepeat) {
          setForm((prev) => ({
            ...prev,
            type: 'Murajaah',
            surah_number: surahNum,
            juz: getQuranJuzBySurahAyah(surahNum, prevStart),
            ayat_start: prevStart,
            ayat_end: prevEnd,
            baris: Math.max(1, Math.ceil((prevEnd - prevStart + 1) * 0.75)),
            murajaah_required: true,
          }))
        } else if (prevEnd < maxAyat) {
          const nextStart = prevEnd + 1
          const nextEnd = Math.min(nextStart + 4, maxAyat)
          setForm((prev) => ({
            ...prev,
            type: 'Ziyadah',
            surah_number: surahNum,
            juz: getQuranJuzBySurahAyah(surahNum, nextStart),
            ayat_start: nextStart,
            ayat_end: nextEnd,
            baris: Math.max(1, Math.ceil((nextEnd - nextStart + 1) * 0.75)),
            murajaah_required: false,
          }))
        } else {
          // Lanjut ke surah berikutnya (atau mundur di Juz 30 jika surah 114)
          const nextSurah = surahNum < 114 ? surahNum + 1 : 1
          const nextSurahInfo = surahs.find((s) => Number(s.nomor) === nextSurah)
          const nextMax = Number(nextSurahInfo?.jumlah_ayat) || 7
          const nextEnd = Math.min(5, nextMax)
          setForm((prev) => ({
            ...prev,
            type: 'Ziyadah',
            surah_number: nextSurah,
            juz: getQuranJuzBySurahAyah(nextSurah, 1),
            ayat_start: 1,
            ayat_end: nextEnd,
            baris: Math.max(1, Math.ceil(nextEnd * 0.75)),
            murajaah_required: false,
          }))
        }
      }
    } catch {
      setLastStudentLog(null)
      setPendingMurajaah(null)
    } finally {
      setLoadingLastLog(false)
    }
  }

  useEffect(() => {
    if (isOpen && selectedStudentId) {
      fetchLastLogAndPending(selectedStudentId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedStudentId])

  // Ambil preview teks Arab Al-Qur'an dari eQuran setiap surah berubah
  useEffect(() => {
    if (!isOpen || !form.surah_number) {
      setModalAyatsList([])
      return
    }
    let active = true
    setLoadingModalAyats(true)
    equranService
      .getSurahDetail(form.surah_number)
      .then((res) => {
        if (!active) return
        const ayats = res?.ayat || res?.data?.ayat || []
        setModalAyatsList(Array.isArray(ayats) ? ayats : [])
      })
      .catch(() => {
        if (active) setModalAyatsList([])
      })
      .finally(() => {
        if (active) setLoadingModalAyats(false)
      })
    return () => { active = false }
  }, [isOpen, form.surah_number])

  const currentSurah = useMemo(
    () => surahs.find((s) => Number(s.nomor) === Number(form.surah_number)) || null,
    [surahs, form.surah_number]
  )

  const computedJuz = useMemo(
    () => getQuranJuzBySurahAyah(form.surah_number, form.ayat_start),
    [form.surah_number, form.ayat_start]
  )

  const maxAyats = Number(currentSurah?.jumlah_ayat) || 40

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim().toLowerCase()
    if (!q) return surahs
    return surahs.filter(
      (s) =>
        String(s.nomor).includes(q) ||
        String(s.nama_latin || '').toLowerCase().includes(q) ||
        String(s.nama || '').toLowerCase().includes(q)
    )
  }, [surahs, surahSearch])

  const ayatsToShow = useMemo(
    () =>
      modalAyatsList.filter((a) => {
        const num = Number(a.nomorAyat || a.nomor_ayat || a.ayat)
        return num >= Number(form.ayat_start) && num <= Number(form.ayat_end)
      }),
    [modalAyatsList, form.ayat_start, form.ayat_end]
  )

  const isLockedForNewHafalan = Boolean(pendingMurajaah) && form.type !== 'Murajaah'

  // Konfirmasi / tolak murajaah langsung dari modal oleh Guru / Musyrif / Guru lainnya
  const handleVerifyPendingMurajaah = async (action = 'approve') => {
    if (!pendingMurajaah?.id || verifyingMurajaah) return
    setVerifyingMurajaah(true)
    try {
      const res = await api.post(`/tahfizh/approve-murajaah/${pendingMurajaah.id}`, {
        action,
      })
      Swal.fire(
        action === 'approve' ? 'Murajaah Dikonfirmasi' : 'Dikembalikan ke Orang Tua',
        res?.data?.message ||
          (action === 'approve'
            ? 'Murajaah santri telah dikonfirmasi. Santri kini dapat melanjutkan hafalan baru.'
            : 'Permintaan pengulangan kembali telah dikirim ke Orang Tua.'),
        'success'
      )
      await fetchLastLogAndPending(selectedStudentId)
      if (onSaved) await onSaved()
    } catch (err) {
      Swal.fire(
        'Gagal Memproses Konfirmasi',
        err?.response?.data?.message || 'Terjadi kendala saat memverifikasi murajaah santri.',
        'error'
      )
    } finally {
      setVerifyingMurajaah(false)
    }
  }

  const handleRequestSave = () => {
    if (!selectedStudentId) {
      Swal.fire('Pilih Santri / Siswa', 'Silakan pilih santri terlebih dahulu.', 'warning')
      return
    }
    if (!form.surah_number) {
      Swal.fire('Pilih Surah', 'Silakan pilih surah dari Master Al-Qur\'an terlebih dahulu.', 'warning')
      return
    }
    if (Number(form.ayat_end) < Number(form.ayat_start)) {
      Swal.fire('Rentang Ayat Tidak Valid', 'Ayat terakhir tidak boleh lebih kecil dari ayat awal.', 'warning')
      return
    }
    if (isLockedForNewHafalan) {
      Swal.fire(
        'Hafalan Baru Terkunci',
        `Santri masih memiliki tanggungan Murajaah Surah ${pendingMurajaah.surah_name} (Ayat ${pendingMurajaah.ayah_start}–${pendingMurajaah.ayah_end}). Harap selesaikan & konfirmasi murajaah terlebih dahulu.`,
        'warning'
      )
      return
    }
    setConfirmOpen(true)
  }

  const executeSave = async () => {
    if (saving || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    try {
      const targetClassId =
        selectedStudent?.kelas_id ||
        selectedStudent?.class_id ||
        selectedStudent?.kelas?.id ||
        defaultClassId ||
        undefined

      const payload = {
        student_id: selectedStudentId,
        class_id: targetClassId,
        type: form.type,
        juz: computedJuz,
        surah_number: Number(form.surah_number),
        ayat_start: Number(form.ayat_start),
        ayat_end: Number(form.ayat_end),
        baris: Number(form.baris) || Math.max(1, Number(form.ayat_end) - Number(form.ayat_start) + 1),
        kelancaran: form.kelancaran,
        tajwid: form.tajwid,
        makhraj: form.makhraj,
        notes_teacher: form.notes.trim(),
        murajaah_required: Boolean(form.murajaah_required),
      }

      let res
      if (mode === 'musyrif') {
        res = await api
          .post('/musyrif/tahfizh', payload)
          .catch((err) => {
            if (err?.response?.status === 422) throw err
            return api.post('/teacher/tahfizh', payload)
          })
      } else {
        res = await api.post('/teacher/tahfizh', payload)
      }

      setConfirmOpen(false)
      setForm((prev) => ({ ...prev, notes: '' }))
      if (onSaved) await onSaved()
      onClose()

      Swal.fire(
        'Setoran Tahfizh Disimpan',
        res?.data?.message || 'Catatan setoran hafalan santri berhasil disimpan!',
        'success'
      )
    } catch (err) {
      setConfirmOpen(false)
      Swal.fire(
        'Gagal Menyimpan Setoran',
        err?.response?.data?.message || 'Terjadi kendala saat menyimpan setoran tahfizh.',
        'error'
      )
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  if (!isOpen) return null

  const studentName = selectedStudent
    ? selectedStudent.full_name || selectedStudent.nama_lengkap || selectedStudent.name || 'Santri'
    : 'Pilih Santri / Siswa'
  const studentNis = selectedStudent ? selectedStudent.nis || selectedStudent.nisn || '-' : '-'
  const studentSubLabel = selectedStudent
    ? selectedStudent.kamar || selectedStudent.room_name || selectedStudent.kelas?.nama_kelas || selectedStudent.class_name || 'Rombel'
    : '-'

  return (
    <>
      <AppModal
        isOpen={isOpen}
        onClose={onClose}
        title="Pencatatan Setoran Tahfizh Al-Qur'an"
        badge="Ziyadah & Murajaah"
        description="Bimbingan dan evaluasi capaian hafalan santri sesuai target kurikulum"
        icon={BookOpen}
        variant="emerald"
        maxWidth="max-w-4xl"
        zIndex={60}
        bodyClassName="p-4 sm:p-5 space-y-4"
        footer={
          <div className="flex w-full items-center justify-between gap-3 flex-wrap">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {isLockedForNewHafalan ? (
                <span className="text-amber-700 dark:text-amber-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Konfirmasi Murajaah dulu untuk melanjutkan Ziyadah
                </span>
              ) : (
                <span>Output otomatis tersinkron ke Portal Orang Tua &amp; Siswa</span>
              )}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="h-9.5 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl font-black transition active:scale-95 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || !selectedStudentId || !form.surah_number || isLockedForNewHafalan}
                onClick={handleRequestSave}
                className="h-9.5 inline-flex items-center justify-center gap-2 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 active:scale-95 disabled:opacity-50 transition text-xs cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Simpan Setoran Tahfizh
              </button>
            </div>
          </div>
        }
      >
              {/* 1. PEMILIHAN SISWA (GABUNGAN MUSYRIF & GURU) */}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/50 p-3.5 sm:p-4 dark:border-emerald-800/50 dark:bg-emerald-950/20 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="unified-select-student" className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>Pilih Santri / Siswa</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-white/80 dark:bg-slate-800 px-2.5 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-700/80">
                    {students.length} Terdaftar
                  </span>
                </div>
                <HeroUiFilterSelect
                  id="unified-select-student"
                  value={String(selectedStudentId || '')}
                  onChange={(val) => setSelectedStudentId(String(val))}
                  placeholder={loadingStudents ? 'Memuat data santri...' : 'Cari & Pilih Santri / Siswa...'}
                  searchable={true}
                  options={studentSelectOptions}
                  size="md"
                />
              </div>

              {/* 2. PROFIL SANTRI + REKOMENDASI OTOMATIS + BANNER WAJIB MURAJAAH */}
              {selectedStudent && (
                <div className="rounded-2xl border border-emerald-200/90 bg-white p-4 shadow-sm dark:border-emerald-800/60 dark:bg-slate-900/60 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-10 rounded-xl bg-emerald-100 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/70 dark:border-emerald-700/80 dark:text-emerald-300 font-extrabold flex items-center justify-center text-sm shrink-0">
                        {studentName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-black text-sm text-slate-900 dark:text-white truncate">{studentName}</h4>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">NIS: {studentNis}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center rounded-lg bg-emerald-100 px-2.5 py-1 text-[10px] font-black text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 shrink-0">
                      {studentSubLabel}
                    </span>
                  </div>

                  {/* BANNER PENGUNCIAN MURAJAAH WAJIB */}
                  {pendingMurajaah && (
                    <div className={`rounded-xl border-2 p-3.5 text-xs space-y-2.5 ${
                      pendingMurajaah.status === 'submitted_by_parent'
                        ? 'border-sky-300 bg-sky-50/80 dark:border-sky-700 dark:bg-sky-950/30'
                        : 'border-amber-300 bg-amber-50/80 dark:border-amber-700 dark:bg-amber-950/30'
                    }`}>
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                          <ShieldAlert className={`w-4 h-4 shrink-0 ${pendingMurajaah.status === 'submitted_by_parent' ? 'text-sky-600' : 'text-amber-600'}`} />
                          <span>
                            {pendingMurajaah.status === 'submitted_by_parent'
                              ? 'Murajaah Sudah Diulang Orang Tua — Menunggu Konfirmasi Pembimbing'
                              : 'Hafalan Baru Terkunci — Wajib Diulang bersama Orang Tua Dulu'}
                          </span>
                        </div>
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black ${
                          pendingMurajaah.status === 'submitted_by_parent'
                            ? 'bg-sky-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}>
                          {pendingMurajaah.status === 'submitted_by_parent' ? 'Siap Dikonfirmasi' : 'Belum Diulang Ortu'}
                        </span>
                      </div>

                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                        Target Pengulangan: <strong>Surah {pendingMurajaah.surah_name} (Ayat {pendingMurajaah.ayah_start}–{pendingMurajaah.ayah_end})</strong>.
                        {pendingMurajaah.notes_parent && (
                          <span className="block mt-1 text-slate-600 dark:text-slate-300 italic">
                            Catatan Orang Tua: &ldquo;{pendingMurajaah.notes_parent}&rdquo;
                          </span>
                        )}
                      </p>

                      {pendingMurajaah.audio_url && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <Volume2 className="w-4 h-4 text-sky-600 shrink-0" />
                          <audio controls src={pendingMurajaah.audio_url} className="h-8 max-w-xs" />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={verifyingMurajaah}
                          onClick={() => handleVerifyPendingMurajaah('approve')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white px-3.5 py-2 text-xs font-extrabold shadow-xs transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {verifyingMurajaah ? 'Memproses...' : 'Konfirmasi & Buka Kunci Hafalan Baru'}
                        </button>
                        {pendingMurajaah.status === 'submitted_by_parent' && (
                          <button
                            type="button"
                            disabled={verifyingMurajaah}
                            onClick={() => handleVerifyPendingMurajaah('reject')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400 bg-white hover:bg-amber-50 text-amber-800 px-3 py-2 text-xs font-bold transition cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Minta Ulang Lagi
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* REKOMENDASI OTOMATIS (LOG TERAKHIR) */}
                  {loadingLastLog ? (
                    <div className="rounded-xl border border-emerald-200/80 bg-slate-50 p-3 text-center animate-pulse text-xs text-slate-500">
                      Memuat rekomendasi hafalan terakhir santri...
                    </div>
                  ) : lastStudentLog ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 dark:bg-[#1B2433] p-3 dark:border-emerald-800 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-black text-emerald-900 dark:text-emerald-200">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Setoran Selesai Sebelumnya:</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => fetchLastLogAndPending(selectedStudentId)}
                          className="text-[10px] underline font-bold text-emerald-700 hover:text-emerald-900 dark:text-emerald-400 cursor-pointer"
                        >
                          Terapkan Otomatis
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-emerald-950 dark:text-emerald-100">
                          Surah {lastStudentLog.hafalan_surah_name || `Surah ke-${lastStudentLog.hafalan_surah_number}`} (Ayat {lastStudentLog.hafalan_ayah_start || 1}–{lastStudentLog.hafalan_ayah_end || 1})
                        </span>
                        <span className="inline-flex items-center rounded-md bg-emerald-200/80 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                          Juz {lastStudentLog.metadata?.juz || getQuranJuzBySurahAyah(lastStudentLog.hafalan_surah_number, lastStudentLog.hafalan_ayah_start)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-3 dark:border-amber-700/60 dark:bg-amber-950/20 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Setoran Awal (Belum Ada Catatan Riwayat)</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. LAYOUT 2 KOLOM: FORM KIRI | PRATINJAU MUSHAF KANAN */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                {/* KOLOM KIRI */}
                <div className="space-y-4">
                  {/* Jenis & Juz */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="unified-setoran-type" className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                        Jenis Setoran <span className="text-rose-500">*</span>
                      </label>
                      <HeroUiFilterSelect
                        id="unified-setoran-type"
                        value={form.type}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            type: val,
                            murajaah_required: val === 'Murajaah' ? true : prev.murajaah_required,
                          }))
                        }
                        options={TYPE_OPTIONS}
                        placeholder="Pilih Jenis Setoran"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                        Juz Al-Qur&apos;an <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">(Otomatis)</span>
                      </label>
                      <div className="h-10 rounded-xl border-2 border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 px-3 flex items-center justify-between text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
                        <span>Juz {computedJuz}</span>
                        <span className="text-[10px] font-semibold text-emerald-700/80 dark:text-emerald-400">Sesuai Surah &amp; Ayat</span>
                      </div>
                    </div>
                  </div>

                  {/* Mode Pilih Surah (Interaktif vs Manual) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="font-bold text-slate-700 dark:text-slate-200">
                        Surah dari Master Al-Qur&apos;an <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex items-center gap-1 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setQuranInputMode('interactive')}
                          className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-black ${
                            quranInputMode === 'interactive'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700'
                          }`}
                        >
                          Interaktif
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuranInputMode('manual')}
                          className={`px-2.5 py-1 rounded-lg transition cursor-pointer text-[11px] font-black ${
                            quranInputMode === 'manual'
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-emerald-700'
                          }`}
                        >
                          Manual
                        </button>
                      </div>
                    </div>

                    {quranInputMode === 'interactive' ? (
                      <div className="space-y-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={surahSearch}
                            onChange={(e) => setSurahSearch(e.target.value)}
                            placeholder="Cari nomor atau nama surah (mis. An-Naba, 78)..."
                            className="w-full h-9 rounded-xl border border-emerald-200 dark:border-emerald-700/80 bg-white dark:bg-slate-900 pl-8 pr-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto p-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-slate-50/70 dark:bg-slate-900/50">
                          {filteredSurahs.map((s) => {
                            const active = Number(form.surah_number) === Number(s.nomor)
                            return (
                              <button
                                key={s.nomor}
                                type="button"
                                onClick={() => {
                                  const maxA = Number(s.jumlah_ayat) || 7
                                  const end = Math.min(5, maxA)
                                  setForm((prev) => ({
                                    ...prev,
                                    surah_number: Number(s.nomor),
                                    juz: getQuranJuzBySurahAyah(s.nomor, 1),
                                    ayat_start: 1,
                                    ayat_end: end,
                                    baris: Math.max(1, Math.ceil(end * 0.75)),
                                  }))
                                }}
                                className={`text-left rounded-lg px-2.5 py-1.5 border transition cursor-pointer ${
                                  active
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                    : 'bg-white dark:bg-slate-800 border-emerald-200/70 dark:border-emerald-800/60 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                                }`}
                              >
                                <div className="font-extrabold text-[11px] truncate">
                                  {s.nomor}. {s.nama_latin}
                                </div>
                                <div className={`text-[10px] ${active ? 'text-emerald-100' : 'text-slate-400'}`}>
                                  Juz {getQuranJuzBySurahAyah(s.nomor, 1)} · {s.jumlah_ayat} Ayat
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : (
                      <HeroUiFilterSelect
                        value={String(form.surah_number)}
                        onChange={(val) => {
                          const sNum = Number(val)
                          const sInfo = surahs.find((s) => Number(s.nomor) === sNum)
                          const maxA = Number(sInfo?.jumlah_ayat) || 7
                          const end = Math.min(5, maxA)
                          setForm((prev) => ({
                            ...prev,
                            surah_number: sNum,
                            juz: getQuranJuzBySurahAyah(sNum, 1),
                            ayat_start: 1,
                            ayat_end: end,
                            baris: Math.max(1, Math.ceil(end * 0.75)),
                          }))
                        }}
                        searchable={true}
                        options={surahs.map((s) => ({
                          value: String(s.nomor),
                          label: `${s.nomor}. ${s.nama_latin} (${s.jumlah_ayat} Ayat)`,
                          subtext: `Juz ${getQuranJuzBySurahAyah(s.nomor, 1)}`,
                        }))}
                        placeholder="Pilih Surah..."
                      />
                    )}
                  </div>

                  {/* Rentang Ayat, Baris & Tombol Cepat */}
                  <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-emerald-900 dark:text-emerald-200">
                        {currentSurah ? `${currentSurah.nama_latin} (${maxAyats} Ayat)` : 'Rentang Ayat'}
                      </span>
                      <Badge color="success" size="sm">Juz {computedJuz}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] font-bold block mb-1 text-slate-600 dark:text-slate-300">Ayat Awal</label>
                        <HeroUiFilterSelect
                          value={String(form.ayat_start)}
                          onChange={(val) => {
                            const start = Number(val)
                            const end = Math.max(start, Number(form.ayat_end))
                            setForm((prev) => ({
                              ...prev,
                              ayat_start: start,
                              ayat_end: end,
                              juz: getQuranJuzBySurahAyah(prev.surah_number, start),
                              baris: Math.max(1, Math.ceil((end - start + 1) * 0.75)),
                            }))
                          }}
                          searchable={maxAyats > 10}
                          options={Array.from({ length: maxAyats }, (_, i) => ({
                            value: String(i + 1),
                            label: `Ayat ${i + 1}`,
                          }))}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold block mb-1 text-slate-600 dark:text-slate-300">Ayat Terakhir</label>
                        <HeroUiFilterSelect
                          value={String(form.ayat_end)}
                          onChange={(val) => {
                            const end = Number(val)
                            setForm((prev) => ({
                              ...prev,
                              ayat_end: end,
                              baris: Math.max(1, Math.ceil((end - Number(prev.ayat_start) + 1) * 0.75)),
                            }))
                          }}
                          searchable={maxAyats > 10}
                          options={Array.from({ length: Math.max(1, maxAyats - Number(form.ayat_start) + 1) }, (_, i) => {
                            const a = Number(form.ayat_start) + i
                            return { value: String(a), label: `Ayat ${a}` }
                          })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold block mb-1 text-slate-600 dark:text-slate-300">Baris</label>
                        <input
                          type="number"
                          min={0}
                          value={form.baris}
                          onChange={(e) => setForm((prev) => ({ ...prev, baris: Number(e.target.value) }))}
                          className="w-full h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 px-3 text-xs font-bold text-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {[5, 10, 15].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            const end = Math.min(Number(form.ayat_start) + n - 1, maxAyats)
                            setForm((prev) => ({
                              ...prev,
                              ayat_end: end,
                              baris: Math.max(1, Math.ceil((end - Number(prev.ayat_start) + 1) * 0.75)),
                            }))
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-700/80 text-emerald-700 dark:text-emerald-400 font-extrabold text-[10px] hover:bg-emerald-100 transition cursor-pointer"
                        >
                          +{n} Ayat
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            ayat_start: 1,
                            ayat_end: maxAyats,
                            baris: Math.max(1, Math.ceil(maxAyats * 0.75)),
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-emerald-200/80 dark:border-emerald-700/80 text-emerald-700 dark:text-emerald-400 font-extrabold text-[10px] hover:bg-emerald-100 transition cursor-pointer"
                      >
                        Full Surah ({maxAyats} Ayat)
                      </button>
                    </div>
                  </div>

                  {/* Evaluasi 3 Dimensi (Kelancaran: Musyrif | Tajwid & Makhraj: Guru) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="unified-kelancaran" className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                        Kelancaran <span className="text-rose-500">*</span>
                      </label>
                      <HeroUiFilterSelect
                        id="unified-kelancaran"
                        value={form.kelancaran}
                        onChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            kelancaran: val,
                            murajaah_required: val === 'Kurang' ? true : prev.murajaah_required,
                          }))
                        }
                        options={KELANCARAN_OPTIONS}
                        placeholder="Pilih Kelancaran"
                      />
                    </div>
                    <div>
                      <label htmlFor="unified-tajwid" className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                        Tajwid <span className="text-rose-500">*</span>
                      </label>
                      <HeroUiFilterSelect
                        id="unified-tajwid"
                        value={form.tajwid}
                        onChange={(val) => setForm((prev) => ({ ...prev, tajwid: val }))}
                        options={TAJWID_OPTIONS}
                        placeholder="Pilih Tajwid"
                      />
                    </div>
                    <div>
                      <label htmlFor="unified-makhraj" className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                        Makhraj <span className="text-rose-500">*</span>
                      </label>
                      <HeroUiFilterSelect
                        id="unified-makhraj"
                        value={form.makhraj}
                        onChange={(val) => setForm((prev) => ({ ...prev, makhraj: val }))}
                        options={MAKHRAJ_OPTIONS}
                        placeholder="Pilih Makhraj"
                      />
                    </div>
                  </div>

                  {/* Toggle Wajib Murajaah bersama Orang Tua */}
                  <label className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/60 dark:border-amber-800/60 dark:bg-amber-950/20 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.murajaah_required)}
                      onChange={(e) => setForm((prev) => ({ ...prev, murajaah_required: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="space-y-0.5">
                      <span className="font-extrabold text-amber-900 dark:text-amber-200 block">
                        Wajib Diulang (Murajaah) bersama Orang Tua
                      </span>
                      <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80 leading-snug block">
                        Jika aktif, santri tidak dapat melanjutkan hafalan baru sebelum Orang Tua mengulang di rumah &amp; dikonfirmasi Pembimbing.
                      </span>
                    </div>
                  </label>

                  {/* Catatan Pembimbing */}
                  <div>
                    <label htmlFor="unified-notes" className="font-bold block mb-1 text-slate-700 dark:text-slate-200">
                      Catatan &amp; Arahan Pembimbing
                    </label>
                    <IconTextarea
                      id="unified-notes"
                      rows={2}
                      value={form.notes}
                      onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                      placeholder="Tuliskan catatan bimbingan, perbaikan tajwid/makhraj, atau arahan setoran berikutnya..."
                      className="w-full border rounded-xl p-3 dark:bg-slate-800 border-emerald-300 dark:border-emerald-700/80 font-semibold text-slate-800 dark:text-white text-xs"
                    />
                  </div>
                </div>

                {/* KOLOM KANAN: PRATINJAU MUSHAF AL-QUR'AN */}
                <div className="flex flex-col h-full">
                  <div className="flex flex-col h-full bg-white dark:bg-[#1B2433] rounded-2xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 shadow-sm overflow-hidden">
                    <div className="px-4 py-3 bg-emerald-50/80 dark:bg-emerald-950/40 border-b border-emerald-200/80 dark:border-emerald-800/60 text-center shrink-0">
                      {currentSurah ? (
                        <>
                          <div className="text-2xl font-extrabold text-emerald-800 dark:text-emerald-200 leading-none" style={{ fontFamily: "'Amiri','Scheherazade New',serif", direction: 'rtl' }}>
                            {currentSurah.nama}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mt-1">
                            {currentSurah.nama_latin} · سورة
                          </div>
                          <div className="flex items-center justify-center gap-2 mt-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">Juz {computedJuz}</span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 text-[10px] font-extrabold">{currentSurah.jumlah_ayat} Ayat</span>
                            <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white text-[10px] font-extrabold">Ayat {form.ayat_start}–{form.ayat_end}</span>
                          </div>
                        </>
                      ) : (
                        <div className="text-emerald-700 dark:text-emerald-400 text-xs font-semibold py-1">Pilih surah untuk pratinjau Mushaf</div>
                      )}
                    </div>

                    {Number(form.surah_number) !== 9 && Number(form.ayat_start) === 1 && (
                      <div className="text-center py-2 px-4 bg-emerald-50/40 dark:bg-emerald-950/20 border-b border-emerald-200/80 shrink-0">
                        <span className="text-lg font-extrabold text-emerald-900 dark:text-amber-300" style={{ fontFamily: "'Amiri','Scheherazade New',serif", direction: 'rtl' }}>
                          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                        </span>
                      </div>
                    )}

                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-white dark:bg-[#1B2433]" style={{ minHeight: '240px', maxHeight: '420px' }}>
                      {loadingModalAyats ? (
                        <div className="flex flex-col items-center justify-center py-10 gap-3">
                          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                          <p className="text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-pulse">Memuat teks Al-Qur&apos;an...</p>
                        </div>
                      ) : ayatsToShow.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                          <BookOpen className="w-8 h-8 text-emerald-400" />
                          <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">Pilih surah &amp; rentang ayat untuk menampilkan teks Al-Qur&apos;an</p>
                        </div>
                      ) : (
                        ayatsToShow.map((a) => {
                          const ayatNum = a.nomorAyat || a.nomor_ayat || a.ayat
                          const arabicText = a.teksArab || a.teks_arab || a.ar
                          return (
                            <motion.div key={ayatNum} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="text-right" style={{ direction: 'rtl' }}>
                              <div className="flex items-start gap-2.5 justify-end">
                                <div className="shrink-0 w-7 h-7 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 dark:bg-emerald-900/80 dark:border-emerald-700/60 dark:text-emerald-300 text-[10px] font-extrabold flex items-center justify-center mt-1" style={{ direction: 'ltr' }}>
                                  {ayatNum}
                                </div>
                                <p className="flex-1 font-extrabold text-slate-900 dark:text-slate-100" style={{ fontFamily: "'Amiri','Scheherazade New','Noto Naskh Arabic',serif", direction: 'rtl', fontSize: '1.25rem', lineHeight: '2.4' }}>
                                  {arabicText}
                                </p>
                              </div>
                              {(a.teksLatin || a.teks_latin) && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-1 text-left" style={{ direction: 'ltr' }}>
                                  {a.teksLatin || a.teks_latin}
                                </p>
                              )}
                              <div className="border-b border-emerald-200/70 dark:border-emerald-800/60 mt-2.5" />
                            </motion.div>
                          )
                        })
                      )}
                    </div>

                    <div className="px-4 py-2 bg-slate-900/85 border-t border-emerald-800/60 flex items-center justify-between shrink-0">
                      <span className="text-[10px] text-slate-300 font-semibold">{ayatsToShow.length} ayat ditampilkan</span>
                      <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Pratinjau Langsung
                      </span>
                    </div>
                  </div>
                </div>
              </div>
      </AppModal>

      {/* Dialog Konfirmasi Sebelum Simpan (Canonical AppModal) */}
      <AppModal
        isOpen={confirmOpen}
        onClose={() => !saving && setConfirmOpen(false)}
        title="Konfirmasi Simpan Setoran"
        description="Pastikan data setoran santri sudah sesuai sebelum disimpan"
        icon={CheckCircle2}
        variant="emerald"
        maxWidth="max-w-sm"
        zIndex={90}
        bodyClassName="p-5 space-y-3.5"
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmOpen(false)}
              className="h-9.5 px-4 bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-xl font-black transition active:scale-95 text-xs cursor-pointer disabled:opacity-50"
            >
              Periksa Kembali
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={executeSave}
              className="h-9.5 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black border-2 border-emerald-600 shadow-md shadow-emerald-600/20 active:scale-95 transition text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Ya, Simpan Data'}
            </button>
          </>
        }
      >
        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
          Setoran <strong>{form.type}</strong> <strong>Surah {currentSurah?.nama_latin || form.surah_number}</strong> (Ayat {form.ayat_start}–{form.ayat_end}, Juz {computedJuz}) untuk <strong>{studentName}</strong>.
        </p>
        <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 p-3 text-xs space-y-1 text-slate-700 dark:text-slate-200">
          <div><strong>Kelancaran:</strong> {form.kelancaran} · <strong>Tajwid:</strong> {form.tajwid} · <strong>Makhraj:</strong> {form.makhraj}</div>
          {form.murajaah_required && (
            <div className="text-amber-700 dark:text-amber-400 font-bold pt-1">
              Status: Wajib Diulang (Murajaah) bersama Orang Tua sebelum lanjut hafalan baru.
            </div>
          )}
        </div>
      </AppModal>
    </>
  )
}

