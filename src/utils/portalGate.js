/**
 * Shared Portal Payment & SIPDEI NIS Gate helpers (Student Portal only).
 *
 * Rules:
 * - NIS missing / ambiguous in SIPDEI: lock ALL student menus (including Bills, Quran, Doa).
 * - SPP unpaid / partial: lock student menus EXCEPT those unlocked in Pengaturan
 *   (default: bills, quran, doa).
 */

export const NIS_MISSING_GATE_CODES = ['CHILD_NIS_NOT_FOUND', 'CHILD_NIS_AMBIGUOUS']
export const DEFAULT_UNLOCKED_MENUS_UNPAID = ['bills', 'wallet', 'quran', 'doa']

export const STUDENT_PORTAL_MENU_OPTIONS = [
  { key: 'bills', label: 'Tagihan & SPP' },
  { key: 'wallet', label: 'Dompet & Saldo' },
  { key: 'quran', label: "Al-Qur'an (114 Surah)" },
  { key: 'doa', label: 'Doa & Dzikir Harian' },
  { key: 'ringkasan', label: 'Ringkasan Siswa' },
  { key: 'profile', label: 'Profil & Biodata' },
  { key: 'announcements', label: 'Informasi Sekolah' },
  { key: 'schedules', label: 'Jadwal Pelajaran' },
  { key: 'materials', label: 'Materi Belajar' },
  { key: 'assignments', label: 'Tugas Siswa' },
  { key: 'tahfizh', label: 'Tahfizh Siswa' },
  { key: 'grades', label: 'Nilai Siswa' },
  { key: 'student-notes', label: 'Buku Penghubung' },
  { key: 'discipline', label: 'Tata Tertib & Poin' },
  { key: 'mutabaah', label: 'Mutabaah Siswa' },
  { key: 'attendance', label: 'Absensi Siswa' },
  { key: 'kisi', label: 'Kisi-kisi Ujian' },
  { key: 'ujian', label: 'Ujian CBT' },
  { key: 'hasil', label: 'Hasil & Rapor' },
]

export function isGateLocked(gate) {
  return Boolean(gate && (gate.allowed === false || gate.gate_blocked))
}

export function isNisMissingGate(gate) {
  if (!isGateLocked(gate)) return false
  if (gate?.manual_partial_unlock) return false
  return NIS_MISSING_GATE_CODES.includes(gate?.gate_code)
}

export function isUnpaidGate(gate) {
  return isGateLocked(gate) && !isNisMissingGate(gate)
}

export function getUnlockedMenus(gate) {
  if (!isGateLocked(gate)) return STUDENT_PORTAL_MENU_OPTIONS.map((m) => m.key)
  if (isNisMissingGate(gate)) return []
  if (Array.isArray(gate?.unlocked_menus)) return gate.unlocked_menus
  return DEFAULT_UNLOCKED_MENUS_UNPAID
}

export function isPortalTabAllowed(tabId, gate) {
  if (!isGateLocked(gate)) return true
  if (isNisMissingGate(gate)) return false
  return getUnlockedMenus(gate).includes(tabId)
}

export function isSidebarPathLocked(rawPath, gate) {
  if (!isGateLocked(gate)) return false
  if (isNisMissingGate(gate)) return true

  const unlocked = getUnlockedMenus(gate)
  const path = String(rawPath || '')
  if (!path) return true

  if (path.startsWith('/dashboard/tahfizh/quran') || path.startsWith('/dashboard/master-quran-surah')) {
    return !unlocked.includes('quran')
  }
  if (path.startsWith('/dashboard/tahfizh/doa') || path.startsWith('/dashboard/master-doa')) {
    return !unlocked.includes('doa')
  }

  const studentPathMap = {
    ringkasan: '/portal-siswa',
    profile: '/portal-siswa/profil',
    announcements: '/portal-siswa/informasi-sekolah',
    schedules: '/portal-siswa/jadwal',
    materials: '/portal-siswa/materi',
    assignments: '/portal-siswa/tugas',
    tahfizh: '/portal-siswa/tahfizh',
    grades: '/portal-siswa/nilai',
    'student-notes': '/portal-siswa/komentar-guru',
    discipline: '/portal-siswa/tata-tertib',
    mutabaah: '/portal-siswa/mutabaah',
    attendance: '/portal-siswa/absensi',
    kisi: '/portal-siswa/kisi-kisi',
    ujian: '/portal-siswa/ujian-cbt',
    hasil: '/portal-siswa/hasil',
    bills: '/portal-siswa/tagihan',
  }

  for (const [key, prefix] of Object.entries(studentPathMap)) {
    const matched = key === 'ringkasan'
      ? (path === '/portal-siswa' || path === '/portal-siswa/')
      : path.startsWith(prefix)
    if (matched) {
      return !unlocked.includes(key)
    }
  }

  return true
}
