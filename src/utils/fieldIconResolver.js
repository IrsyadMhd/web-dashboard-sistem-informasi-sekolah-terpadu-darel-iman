import {
  AtSign,
  BookOpen,
  Building2,
  Calendar,
  CircleDot,
  Clock,
  FileText,
  Filter,
  GraduationCap,
  Hash,
  Image,
  Link2,
  Lock,
  Mail,
  MapPin,
  NotebookPen,
  Phone,
  School,
  Search,
  Tag,
  Upload,
  User,
  Users,
  Wallet,
} from 'lucide-react'

/**
 * Resolves a contextual Lucide React icon component for any SIMSIT form field
 * based on its HTML type, name, id, placeholder, label, or aria-label.
 */
export function resolveFieldIcon({
  type = '',
  name = '',
  id = '',
  placeholder = '',
  ariaLabel = '',
  label = '',
  tag = 'input',
} = {}) {
  const t = String(type || '').toLowerCase().trim()
  const haystack = `${name || ''} ${id || ''} ${placeholder || ''} ${ariaLabel || ''} ${label || ''}`
    .toLowerCase()
    .replace(/[_-]+/g, ' ')

  // 1. Explicit HTML input types first
  if (t === 'email') return Mail
  if (t === 'password') return Lock
  if (t === 'tel') return Phone
  if (t === 'search') return Search
  if (t === 'date' || t === 'datetime-local' || t === 'month' || t === 'week') return Calendar
  if (t === 'time') return Clock
  if (t === 'url') return Link2
  if (t === 'file') return Upload

  // 2. High-precision semantic keywords
  if (/\b(urutkan|urutan|sortir|sort|order)\b/.test(haystack)) return Filter
  if (/\b(email|e mail|surel)\b/.test(haystack)) return Mail
  if (/\b(password|sandi|passphrase|pin|token|secret|api key|kunci)\b/.test(haystack)) return Lock
  if (/\b(username|user name|handle)\b/.test(haystack)) return AtSign
  if (/\b(phone|telp|telepon|whatsapp|no hp|no wa|hp|kontak|fax|seluler|ponsel)\b/.test(haystack)) return Phone
  if (/\b(cari|search|pencarian|telusuri)\b/.test(haystack)) return Search
  if (/\b(url|link|tautan|website|web|domain|endpoint|host|youtube|drive|http)\b/.test(haystack)) return Link2
  if (/\b(foto|gambar|logo|avatar|banner|thumbnail|image|poster|icon|ikon|ttd|tanda tangan)\b/.test(haystack)) return Image
  if (/\b(upload|unggah|lampiran|berkas|file|dokumen|pdf|excel|csv)\b/.test(haystack)) return Upload
  if (/\b(nominal|biaya|harga|bayar|tagihan|uang|spp|saldo|gaji|pendapatan|penghasilan|rupiah|tarif|diskon|potongan|donasi|infaq|wakaf|zakat|jumlah bayar|total bayar)\b/.test(haystack)) return Wallet
  if (/\b(alamat|address|kota|kabupaten|provinsi|kecamatan|kelurahan|desa|domisili|lokasi|tempat lahir|tempat|rt|rw|kode pos|koordinat|latitude|longitude|wilayah)\b/.test(haystack)) return MapPin
  if (/\b(waktu|jam|time|durasi|menit|detik|pukul|jadwal jam)\b/.test(haystack)) return Clock
  if (/\b(tanggal|tgl|date|lahir|mulai|selesai|deadline|tahun ajaran|tahun|semester|bulan|periode|pekan|minggu|hari|kalender|expired|berlaku)\b/.test(haystack)) return Calendar
  if (/\b(kelas|rombel|tingkat|jenjang|ruang|ruangan|asrama|kamar|halaqah|gedung)\b/.test(haystack)) return School
  if (/\b(siswa|santri|murid|alumni|student|peserta didik|anak)\b/.test(haystack)) return GraduationCap
  if (/\b(unit pendidikan|unit|sekolah|yayasan|instansi|lembaga|asal sekolah|madrasah|pesantren)\b/.test(haystack)) return Building2
  if (/\b(guru|pegawai|karyawan|staff|staf|wali|musyrif|musyrifah|ustadz|ustadzah|pembimbing|penguji|orang tua|ortu|ayah|ibu|kepala|ketua|anggota|jabatan|divisi|role|peran|pengajar)\b/.test(haystack)) return Users
  if (/\b(mapel|mata pelajaran|pelajaran|subject|kurikulum|materi|modul|surah|surat|ayat|juz|doa|hadits|kitab|bab|tema|topik|kompetensi|capaian|indikator|tahfizh|hafalan|mutabaah|ibadah|amalan|ujian|soal|kuis|tugas|penugasan)\b/.test(haystack)) return BookOpen
  if (/\b(status|kondisi|kehadiran|presensi|verifikasi|persetujuan|approval|prioritas|aktif|publikasi)\b/.test(haystack)) return CircleDot
  if (/\b(catatan|keterangan|deskripsi|alasan|komentar|instruksi|notes|note|ringkasan|pembahasan|evaluasi|pesan|isi|konten|tindak lanjut|kendala|solusi|prestasi|pelanggaran|riwayat|saran|feedback|pertanyaan|jawaban|bio|visi|misi|motto)\b/.test(haystack)) return NotebookPen
  if (/\b(nis|nisn|nip|nik|nuptk|kk|akta|kode|code|no induk|nomor induk|sk|sertifikat|judul|title|perihal|slug|id)\b/.test(haystack)) return FileText
  if (/\b(jumlah|kuota|kapasitas|poin|point|bobot|kkm|persen|nomor|no |angka|limit|maks|min|max|anak ke|saudara|tinggi|berat|usia|umur|total)\b/.test(haystack)) return tag === 'select' ? Filter : Hash
  if (/\b(nama|name|panggilan|lengkap|author|penulis|penerima|pengirim|gender|kelamin|agama|pekerjaan|pendidikan)\b/.test(haystack)) return User
  if (/\b(kategori|jenis|tipe|type|label|tag|kelompok|grup|group|program|jalur|metode|sumber|filter)\b/.test(haystack)) return Tag

  // 3. Fallback by HTML type or element tag
  if (tag === 'select') return Filter
  if (t === 'number') return Hash
  if (tag === 'textarea') return NotebookPen
  return FileText
}

/**
 * Checks whether a className string already applies substantial left padding
 * (indicating the caller manually placed an icon inside a relative container).
 */
export function hasManualLeftIconPadding(className = '') {
  return /\b!?pl-(8|9|10|11|12|\[[3-9]\dpx\])\b/.test(String(className || ''))
}

/**
 * Extracts layout/width/flex utility classes that should sit on the outer wrapper
 * so inline/flex forms preserve their exact geometry when wrapped.
 */
export function extractWrapperLayoutClasses(className = '') {
  const tokens = String(className || '').split(/\s+/).filter(Boolean)
  const wrapperTokens = []
  for (const tok of tokens) {
    if (
      /^(?:(?:sm|md|lg|xl|2xl):)?(?:w-|min-w-|max-w-|flex-1|flex-auto|flex-none|grow|shrink|col-span-|self-)/.test(tok)
    ) {
      wrapperTokens.push(tok)
    }
  }
  return wrapperTokens.length > 0 ? wrapperTokens.join(' ') : 'w-full'
}

