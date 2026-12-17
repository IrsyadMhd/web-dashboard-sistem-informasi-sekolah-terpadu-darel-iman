import axios from 'axios'
import { clearAuthArtifacts, checkSessionValidity } from '../stores/authStore'
import { useSimulationClockStore } from '../stores/simulationClockStore'
import { showToast } from '../components/app/ToastProvider'

// Throttle notifikasi error jaringan / server agar tidak spam saat multiple fetch gagal bersamaan
let lastErrorToastTime = 0
let lastErrorTitle = ''
let hasReportedServerIssue = false

const notifyServerIssueThrottled = (payload) => {
  const now = Date.now()
  if (now - lastErrorToastTime > 4000 || lastErrorTitle !== payload.title) {
    lastErrorToastTime = now
    lastErrorTitle = payload.title
    showToast(payload)
  }
}

const dispatchServerStatus = (status, message) => {
  if (typeof window !== 'undefined') {
    hasReportedServerIssue = status !== 'healthy'
    window.dispatchEvent(new CustomEvent('app-server-status', { detail: { status, message } }))
  }
}

export const resolveApiBaseUrl = () => {
  const configured = import.meta.env.VITE_API_BASE_URL
  if (configured && typeof configured === 'string' && configured.trim()) {
    let base = configured.trim().replace(/\/+$/, '')
    if (base.endsWith('/api/v1')) {
      base = base.replace(/\/api\/v1$/, '/api')
    } else if (base.endsWith('/v1')) {
      base = base.replace(/\/v1$/, '')
    }
    return base
  }

  if (typeof window !== 'undefined' && window.location) {
    // Pada mode Vite dev (:5173) atau Vite preview (:4173), hubungkan ke host yang sama di port backend :8000 (mendukung localhost dan IP LAN)
    if (window.location.port === '5173' || window.location.port === '4173') {
      return `${window.location.protocol}//${window.location.hostname}:8000/api`
    }
    // Pada production satu domain (reverse proxy / Nginx)
    return `${window.location.origin}/api`
  }

  return (typeof window !== 'undefined' && window.location?.origin)
    ? `${window.location.origin}/api`
    : 'http://localhost:8000/api'
}

export const resolveBackendOrigin = () =>
  resolveApiBaseUrl().replace(/\/api(\/v1)?\/?$/, '')

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
})

// Deduplicate identical concurrent in-flight GET requests (prevents boot/polling & StrictMode double-fetch storms)
const inFlightGets = new Map()
const rawApiGet = api.get.bind(api)
api.get = (url, config = {}) => {
  if (
    config?.noDedupe ||
    config?.signal ||
    config?.responseType === 'blob' ||
    config?.responseType === 'arraybuffer'
  ) {
    return rawApiGet(url, config)
  }
  const paramsKey = config?.params ? JSON.stringify(config.params) : ''
  const dedupeKey = `${url}::${paramsKey}`
  const existing = inFlightGets.get(dedupeKey)
  if (existing) {
    return existing
  }
  const promise = rawApiGet(url, config).finally(() => {
    inFlightGets.delete(dedupeKey)
  })
  inFlightGets.set(dedupeKey, promise)
  return promise
}

api.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    if (config.headers) {
      delete config.headers['Content-Type']
      delete config.headers['content-type']
    }
  }

  const explicitAuth = config.headers?.Authorization || config.headers?.authorization
  const token = localStorage.getItem('school_erp_token') || sessionStorage.getItem('school_erp_token')
  const url = config.url || ''

  if (!explicitAuth && token && typeof token === 'string') {
    // Only check validity for protected endpoints (avoid infinite loop on login)
    if (!url.includes('/login') && !url.includes('/auth/')) {
      const validity = checkSessionValidity({ token })
      if (!validity.valid && !token.startsWith('dev-test-token')) {
        clearAuthArtifacts()
        window.dispatchEvent(new Event('auth-session-cleared'))
        if (window.location.pathname !== '/masuk') {
          const reason = validity.reason || 'expired'
          window.location.href = `/masuk?reason=${reason}`
        }
        return Promise.reject(new axios.Cancel('Sesi tidak valid atau telah berakhir.'))
      }
    }
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => {
    useSimulationClockStore.getState().syncFromHeaders(response?.headers)
    if (hasReportedServerIssue) {
      dispatchServerStatus('healthy', 'Koneksi kembali normal.')
    }
    return response
  },
  (error) => {
    const status = error?.response?.status
    const config = error?.config || {}
    const isLoginEndpoint = typeof config.url === 'string' && (config.url.includes('/login') || config.url.includes('/auth/'))
    const isBackgroundPoll = typeof config.url === 'string' && config.url.includes('/notifications/unread-count')
    const shouldSuppressGlobalToast = Boolean(config.skipGlobalErrorToast || isLoginEndpoint || isBackgroundPoll)

    // 1. Tangani 401 Unauthorized (Sesi Kedaluwarsa)
    if (status === 401) {
      const token = localStorage.getItem('school_erp_token') || sessionStorage.getItem('school_erp_token')
      if (token && typeof token === 'string' && token.startsWith('dev-test-token')) {
        return Promise.reject(error)
      }
      clearAuthArtifacts()
      window.dispatchEvent(new Event('auth-session-cleared'))

      if (window.location.pathname !== '/masuk') {
        window.location.href = '/masuk?reason=expired'
      }
      return Promise.reject(error)
    }

    // 2. Tangani Koneksi Jaringan Terputus / Server Backend Mati
    const isNetworkError = !error?.response || error?.code === 'ERR_NETWORK' || error?.code === 'ECONNABORTED'
    if (isNetworkError) {
      const isClientOffline = typeof navigator !== 'undefined' && !navigator.onLine
      const friendlyTitle = isClientOffline ? 'Koneksi Internet Terputus' : 'Server Tidak Terjangkau'
      const friendlyDesc = isClientOffline
        ? 'Perangkat Anda sedang tidak terhubung ke jaringan internet. Periksa koneksi Wi-Fi atau data Anda.'
        : 'Tidak dapat terhubung ke server backend. Pastikan layanan backend aktif dan dapat diakses.'

      if (!error.response) {
        error.response = {
          status: 0,
          data: {
            status: 'error',
            code: isClientOffline ? 'CLIENT_OFFLINE' : 'SERVER_UNREACHABLE',
            message: friendlyDesc,
          },
        }
      } else if (error.response.data) {
        error.response.data.message = friendlyDesc
      }

      if (!shouldSuppressGlobalToast) {
        notifyServerIssueThrottled({
          title: friendlyTitle,
          description: friendlyDesc,
          type: 'error',
          action: {
            label: 'Coba Lagi',
            onClick: () => {
              if (typeof window !== 'undefined') {
                window.location.reload()
              }
            },
          },
        })
      }

      dispatchServerStatus(isClientOffline ? 'offline' : 'server_error', friendlyDesc)

      return Promise.reject(error)
    }

    // 3. Tangani Gangguan Basis Data (503 atau code DATABASE_CONNECTION_ERROR)
    const isDbError =
      status === 503 ||
      error?.response?.data?.code === 'DATABASE_CONNECTION_ERROR' ||
      (typeof error?.response?.data?.message === 'string' &&
        (error.response.data.message.includes('SQLSTATE') ||
          error.response.data.message.includes('PDOException') ||
          error.response.data.message.includes('could not connect to server') ||
          error.response.data.message.includes('Connection refused')))

    if (isDbError) {
      const friendlyTitle = 'Gangguan Basis Data'
      const friendlyDesc = 'Layanan database sedang tidak dapat dijangkau. Mohon hubungi administrator sistem.'

      if (error?.response?.data) {
        error.response.data.code = 'DATABASE_CONNECTION_ERROR'
        error.response.data.message = friendlyDesc
      }

      if (!shouldSuppressGlobalToast) {
        notifyServerIssueThrottled({
          title: friendlyTitle,
          description: friendlyDesc,
          type: 'error',
          action: {
            label: 'Coba Lagi',
            onClick: () => {
              if (typeof window !== 'undefined') {
                window.location.reload()
              }
            },
          },
        })
      }

      dispatchServerStatus('db_error', friendlyDesc)

      return Promise.reject(error)
    }

    // 4. Tangani Gateway Timeout / Server Error (502 / 504 / 500)
    if (status === 502 || status === 504) {
      const friendlyTitle = 'Server Tidak Merespons'
      const friendlyDesc = 'Server backend membutuhkan waktu terlalu lama untuk merespons (Gateway Timeout). Silakan coba lagi.'

      if (error?.response?.data) {
        error.response.data.message = friendlyDesc
      }

      if (!shouldSuppressGlobalToast) {
        notifyServerIssueThrottled({
          title: friendlyTitle,
          description: friendlyDesc,
          type: 'error',
          action: {
            label: 'Coba Lagi',
            onClick: () => {
              if (typeof window !== 'undefined') {
                window.location.reload()
              }
            },
          },
        })
      }

      return Promise.reject(error)
    }

    // Sanitasi Global Anti-SQL/PHP Stack Trace Leak & Pesan Validasi Teknis Bahasa Inggris
    const TECHNICAL_ERROR_REGEX = /(?:SQLSTATE|PDOException|Undefined column|syntax error|at \/|Stack trace|QueryException|column .* does not exist|relation .* does not exist|violates foreign key|duplicate key)/i

    const FIELD_LABEL_MAP = {
      'metadata.sekolah asal': 'Nama Sekolah Asal',
      'metadata.sekolah_asal': 'Nama Sekolah Asal',
      'metadata.status sekolah asal': 'Status Sekolah Asal',
      'metadata.no kk': 'Nomor Kartu Keluarga (KK)',
      'metadata.no_kk': 'Nomor Kartu Keluarga (KK)',
      'metadata.nik': 'NIK',
      'metadata.nisn': 'NISN',
      'metadata.email': 'Email',
      'metadata.foto url': 'Foto Profil',
      'metadata.jenis tempat tinggal': 'Jenis Tempat Tinggal',
      'metadata.moda transportasi': 'Moda Transportasi',
      'full name': 'Nama Lengkap',
      'full_name': 'Nama Lengkap',
      'unit id': 'Unit Pendidikan',
      'unit_id': 'Unit Pendidikan',
      'kelas id': 'Kelas',
      'kelas_id': 'Kelas',
      'birth date': 'Tanggal Lahir',
      'birth_date': 'Tanggal Lahir',
      'birth place': 'Tempat Lahir',
      'birth_place': 'Tempat Lahir',
      'jenis kelamin': 'Jenis Kelamin',
      'jenis_kelamin': 'Jenis Kelamin',
      gender: 'Jenis Kelamin',
      phone: 'Nomor Handphone',
      email: 'Alamat Email',
      nis: 'NIS',
      nisn: 'NISN',
      nik: 'NIK',
      niy: 'NIY',
    }

    const humanizeFieldName = (rawField = '') => {
      const cleaned = String(rawField)
        .replace(/^metadata\./i, 'metadata.')
        .replace(/_/g, ' ')
        .trim()
      const lower = cleaned.toLowerCase()
      if (FIELD_LABEL_MAP[lower]) return FIELD_LABEL_MAP[lower]
      if (FIELD_LABEL_MAP[rawField.toLowerCase()]) return FIELD_LABEL_MAP[rawField.toLowerCase()]
      const withoutMeta = cleaned.replace(/^metadata\./i, '').trim()
      return withoutMeta.charAt(0).toUpperCase() + withoutMeta.slice(1)
    }

    const sanitizeValidationText = (msg) => {
      if (typeof msg !== 'string') return msg
      const trimmed = msg.trim()
      if (!trimmed) return trimmed
      if (TECHNICAL_ERROR_REGEX.test(trimmed)) {
        return 'Terjadi kendala pemrosesan data pada server. Silakan coba beberapa saat lagi.'
      }
      // Tangani format pesan validasi Laravel berbahasa Inggris ("The <field> field ...")
      const enMatch = trimmed.match(/^The (.+?) field (.+?)(?:\s*\(and \d+ more errors?\))?\.?$/i)
      if (enMatch) {
        const fieldLabel = humanizeFieldName(enMatch[1])
        const ruleText = enMatch[2].toLowerCase()
        if (ruleText.includes('required')) return `${fieldLabel} wajib diisi.`
        if (ruleText.includes('must be a string')) return `${fieldLabel} harus berupa teks yang valid.`
        if (ruleText.includes('must be a valid email')) return `${fieldLabel} harus berupa alamat email yang valid.`
        if (ruleText.includes('must be an integer') || ruleText.includes('must be a number')) return `${fieldLabel} harus berupa angka yang valid.`
        if (ruleText.includes('must be a valid uuid') || ruleText.includes('is invalid')) return `Pilihan ${fieldLabel} tidak valid.`
        if (ruleText.includes('must be a valid date')) return `${fieldLabel} harus berupa format tanggal yang valid.`
        if (ruleText.includes('has already been taken')) return `${fieldLabel} sudah terdaftar.`
        const minMatch = ruleText.match(/must be at least (\d+)/)
        if (minMatch) return `${fieldLabel} minimal ${minMatch[1]} karakter/angka.`
        const maxMatch = ruleText.match(/must not be greater than (\d+)/)
        if (maxMatch) return `${fieldLabel} maksimal ${maxMatch[1]} karakter/angka.`
        return `Isian ${fieldLabel} belum valid. Mohon periksa kembali.`
      }
      const selectedMatch = trimmed.match(/^The selected (.+?) is invalid\.?$/i)
      if (selectedMatch) {
        return `Pilihan ${humanizeFieldName(selectedMatch[1])} tidak valid.`
      }
      const takenMatch = trimmed.match(/^The (.+?) has already been taken\.?$/i)
      if (takenMatch) {
        return `${humanizeFieldName(takenMatch[1])} sudah terdaftar sebelumnya.`
      }
      // Hilangkan atau indonesiakan sufiks Laravel "(and N more errors)" serta prefiks teknis "metadata."
      return trimmed
        .replace(/\(\s*and (\d+) more errors?\s*\)/gi, '(dan $1 isian lainnya belum valid)')
        .replace(/\bmetadata\.([a-z0-9_]+)/gi, (_, k) => humanizeFieldName(k))
    }

    if (error?.response?.data) {
      if (typeof error.response.data.message === 'string') {
        error.response.data.message = sanitizeValidationText(error.response.data.message)
      }
      if (error.response.data.errors && typeof error.response.data.errors === 'object') {
        const cleanErrors = {}
        Object.entries(error.response.data.errors).forEach(([k, v]) => {
          cleanErrors[k] = Array.isArray(v)
            ? v.map((item) => sanitizeValidationText(item))
            : sanitizeValidationText(v)
        })
        error.response.data.errors = cleanErrors
      }
    }

    if (status === 500) {
      const rawMsg = error?.response?.data?.message || ''
      const isTechnical = TECHNICAL_ERROR_REGEX.test(rawMsg)
      const friendlyTitle = 'Kesalahan Server Internal'
      const friendlyDesc =
        !rawMsg || rawMsg === 'Server Error' || isTechnical
          ? 'Terjadi kendala pemrosesan internal pada server. Silakan coba beberapa saat lagi.'
          : rawMsg

      if (error?.response?.data) {
        error.response.data.message = friendlyDesc
      }

      if (!shouldSuppressGlobalToast) {
        notifyServerIssueThrottled({
          title: friendlyTitle,
          description: friendlyDesc,
          type: 'error',
          action: {
            label: 'Coba Lagi',
            onClick: () => {
              if (typeof window !== 'undefined') {
                window.location.reload()
              }
            },
          },
        })
      }

      return Promise.reject(error)
    }

    return Promise.reject(error)
  }
)

export default api

