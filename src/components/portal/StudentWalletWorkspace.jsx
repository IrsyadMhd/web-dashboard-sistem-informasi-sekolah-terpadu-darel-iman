import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Wallet,
  PlusCircle,
  History,
  ShieldCheck,
  RefreshCw,
  Copy,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  ArrowUpRight,
  ArrowDownLeft,
  Sliders,
  Loader2,
  Lock,
  KeyRound,
} from 'lucide-react'
import api from '../../services/api'
import { KpiStatCard } from '../app'
import { Badge } from '../ui/badge'
import { IconInput, IconTextarea } from '@/components/ui/IconField'

const NOMINAL_PRESETS = [10000, 25000, 50000, 100000, 200000]
const BANK_OPTIONS = [
  { id: 'BSI', name: 'Bank Syariah Indonesia (BSI)', code: 'BSI Virtual Account' },
  { id: 'NAGARI', name: 'Bank Nagari Syariah', code: 'Nagari Virtual Account' },
]

const formatRupiah = (amount) => {
  const num = Number(amount || 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0)
}

const formatDateTime = (val) => {
  if (!val) return '-'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(val))
  } catch {
    return String(val)
  }
}

export default function StudentWalletWorkspace({ studentId, student }) {
  const [activeTab, setActiveTab] = useState('topup')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState(null)

  const [summary, setSummary] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [topups, setTopups] = useState([])
  const [limitRequests, setLimitRequests] = useState([])

  // Top up form state
  const [selectedBank, setSelectedBank] = useState('BSI')
  const [selectedNominal, setSelectedNominal] = useState(50000)
  const [isCustomNominal, setIsCustomNominal] = useState(false)
  const [customNominalText, setCustomNominalText] = useState('')
  const [creatingTopup, setCreatingTopup] = useState(false)
  const [checkingStatus, setCheckingStatus] = useState(false)
  const [copiedVa, setCopiedVa] = useState(false)

  // Mutasi filter
  const [txFilter, setTxFilter] = useState('ALL')

  // Limit request form state
  const [reqDailyLimit, setReqDailyLimit] = useState('')
  const [reqReason, setReqReason] = useState('')
  const [submittingLimit, setSubmittingLimit] = useState(false)

  // PIN Belanja state
  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [submittingPin, setSubmittingPin] = useState(false)

  const loadWalletData = useCallback(async (silent = false) => {
    if (!studentId) return
    if (!silent) setLoading(true)
    setError('')
    try {
      const [sumRes, txRes, reqRes] = await Promise.all([
        api.get('/portal/wallet/summary', { params: { student_id: studentId } }),
        api.get('/portal/wallet/transactions', { params: { student_id: studentId, type: txFilter } }),
        api.get('/portal/wallet/limit-requests', { params: { student_id: studentId } }),
      ])
      const sumData = sumRes?.data?.data ?? sumRes?.data ?? null
      const txData = txRes?.data?.data ?? txRes?.data ?? {}
      const reqData = reqRes?.data?.data ?? reqRes?.data ?? []

      setSummary(sumData)
      setTransactions(Array.isArray(txData?.transactions) ? txData.transactions : [])
      setTopups(Array.isArray(txData?.topups) ? txData.topups : [])
      setLimitRequests(Array.isArray(reqData) ? reqData : [])
    } catch (e) {
      setError(e?.response?.data?.message || 'Gagal memuat data dompet siswa.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [studentId, txFilter])

  useEffect(() => {
    loadWalletData(false)
  }, [loadWalletData])

  // Refresh instan saat ada broadcast WebSocket dompet/notifikasi
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onRealtime = (e) => {
      const mod = e?.detail?.module
      if (mod === 'wallet' || mod === 'notification') {
        loadWalletData(true)
      }
    }
    window.addEventListener('simsit:realtime', onRealtime)
    return () => window.removeEventListener('simsit:realtime', onRealtime)
  }, [loadWalletData])

  const activeTopup = summary?.active_topup || null
  const limits = summary?.limits || {}
  const spentToday = Number(limits.spent_today || 0)
  const dailyLimit = Number(limits.effective_daily_limit || 25000)
  const limitPct = dailyLimit > 0 ? Math.min(100, Math.round((spentToday / dailyLimit) * 100)) : 0

  // Auto-polling langsung ke status SIPDEI saat ada topup berstatus MENUNGGU / PENDING
  useEffect(() => {
    const status = String(activeTopup?.status || '').toUpperCase()
    if (!activeTopup?.id || (status !== 'MENUNGGU' && status !== 'PENDING')) return

    let cancelled = false
    let inFlight = false
    const intervalMs = Math.min(60000, Math.max(3000, Number(summary?.poll_interval_ms || 10000)))

    const timer = setInterval(async () => {
      if (cancelled || inFlight) return
      if (typeof document !== 'undefined' && document.hidden) return
      inFlight = true
      try {
        const res = await api.get(`/portal/wallet/topup/${activeTopup.id}/status`, {
          params: { student_id: studentId },
        })
        if (cancelled) return
        const remoteStatus = String(res?.data?.data?.status || '').toUpperCase()
        if (remoteStatus === 'SUKSES') {
          await loadWalletData(true)
          if (!cancelled) {
            setFeedback({
              type: 'success',
              message: 'Top up berhasil diverifikasi dan saldo telah bertambah.',
            })
          }
        } else if (remoteStatus && remoteStatus !== 'MENUNGGU' && remoteStatus !== 'PENDING') {
          await loadWalletData(true)
        }
      } catch {
        // Silent retry pada siklus berikutnya
      } finally {
        inFlight = false
      }
    }, intervalMs)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [activeTopup?.id, activeTopup?.status, studentId, summary?.poll_interval_ms, loadWalletData])

  const effectiveNominal = useMemo(() => {
    if (!isCustomNominal) return selectedNominal
    const parsed = Number(String(customNominalText).replace(/\D/g, ''))
    return Number.isFinite(parsed) ? parsed : 0
  }, [isCustomNominal, selectedNominal, customNominalText])

  const isNominalInvalid = effectiveNominal < 10000 || effectiveNominal > 1000000

  const handleCopyVa = async (vaNumber) => {
    if (!vaNumber) return
    try {
      await navigator.clipboard.writeText(String(vaNumber))
      setCopiedVa(true)
      setTimeout(() => setCopiedVa(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleCreateTopup = async (e) => {
    e?.preventDefault()
    if (isNominalInvalid) {
      setFeedback({ type: 'error', message: 'Nominal top up harus antara Rp 10.000 sampai Rp 1.000.000.' })
      return
    }
    try {
      setCreatingTopup(true)
      setFeedback(null)
      const res = await api.post('/portal/wallet/topup', {
        student_id: studentId,
        nominal: effectiveNominal,
        bank: selectedBank,
      })
      if (res?.data?.success !== false) {
        setFeedback({ type: 'success', message: res?.data?.message || `Virtual Account ${selectedBank} berhasil dibuat.` })
        await loadWalletData(true)
      } else {
        setFeedback({ type: 'error', message: res?.data?.message || 'Tidak dapat membuat Virtual Account top up.' })
      }
    } catch (e) {
      setFeedback({
        type: 'error',
        message: e?.response?.data?.message || `Gagal membuat Virtual Account ${selectedBank}.`,
      })
      await loadWalletData(true)
    } finally {
      setCreatingTopup(false)
    }
  }

  const handleCheckStatus = async (topupId) => {
    if (!topupId) return
    try {
      setCheckingStatus(true)
      setFeedback(null)
      const res = await api.get(`/portal/wallet/topup/${topupId}/status`, {
        params: { student_id: studentId },
      })
      await loadWalletData(true)
      const st = res?.data?.data?.status || 'MENUNGGU'
      setFeedback({
        type: st === 'SUKSES' ? 'success' : 'info',
        message: st === 'SUKSES' ? 'Top up berhasil diverifikasi dan saldo telah bertambah.' : `Status top up saat ini: ${st}`,
      })
    } catch (e) {
      setFeedback({
        type: 'error',
        message: e?.response?.data?.message || 'Gagal memeriksa status top up.',
      })
    } finally {
      setCheckingStatus(false)
    }
  }

  const handleSubmitLimitRequest = async (e) => {
    e?.preventDefault()
    const val = Number(String(reqDailyLimit).replace(/\D/g, ''))
    if (!val || val < 5000 || val > 1000000) {
      setFeedback({ type: 'error', message: 'Batas harian harus antara Rp 5.000 sampai Rp 1.000.000.' })
      return
    }
    try {
      setSubmittingLimit(true)
      setFeedback(null)
      const res = await api.post('/portal/wallet/limit-requests', {
        student_id: studentId,
        requested_daily_limit: val,
        reason: reqReason.trim() || undefined,
      })
      setFeedback({
        type: 'success',
        message: res?.data?.message || 'Pengajuan perubahan limit berhasil dikirim. Menunggu verifikasi sekolah.',
      })
      setReqDailyLimit('')
      setReqReason('')
      await loadWalletData(true)
    } catch (e) {
      setFeedback({
        type: 'error',
        message: e?.response?.data?.message || 'Gagal mengirim pengajuan perubahan limit.',
      })
    } finally {
      setSubmittingLimit(false)
    }
  }

  const handleSavePin = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(newPin)) {
      setFeedback({ type: 'error', message: 'PIN baru wajib terdiri dari tepat 6 digit angka.' })
      return
    }
    if (newPin !== confirmPin) {
      setFeedback({ type: 'error', message: 'Konfirmasi PIN tidak cocok dengan PIN baru.' })
      return
    }
    try {
      setSubmittingPin(true)
      setFeedback(null)
      const res = await api.post('/portal/wallet/pin', {
        student_id: studentId,
        current_pin: currentPin || undefined,
        new_pin: newPin,
        confirm_pin: confirmPin,
      })
      setFeedback({
        type: 'success',
        message: res?.data?.message || 'PIN transaksi belanja koperasi berhasil disimpan.',
      })
      setCurrentPin('')
      setNewPin('')
      setConfirmPin('')
      await loadWalletData(true)
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || 'Gagal menyimpan PIN belanja.',
      })
    } finally {
      setSubmittingPin(false)
    }
  }

  if (loading && !summary) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-[22px] border-2 border-emerald-200/80 bg-white p-8 dark:border-emerald-800/60 dark:bg-[#1B2433]">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header Banner */}
      <div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-5 sm:p-6 text-white shadow-lg shadow-emerald-950/15">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 shadow-sm">
              <Wallet className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                  Dompet & Saldo Santri
                </span>
                {summary?.is_frozen && (
                  <span className="inline-flex items-center rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                    Saldo Dibekukan
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-lg sm:text-xl font-black tracking-tight">
                {student?.full_name || summary?.student?.full_name || 'Dompet Santri'}
              </h2>
              <p className="text-xs text-emerald-100">
                NIS: {student?.nis || summary?.student?.nis || '-'} • Top Up Virtual Account SIPDEI & Pantau Belanja Harian
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setRefreshing(true)
              loadWalletData(true)
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 px-4 py-2 text-xs font-black text-white transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard
          icon={Wallet}
          title="Saldo Aktif"
          value={formatRupiah(summary?.balance || 0)}
          description={summary?.is_frozen ? 'Dompet sedang dibekukan' : 'Siap digunakan di kantin/koperasi'}
          tone="emerald"
        />
        <KpiStatCard
          icon={ArrowUpRight}
          title="Terpakai Hari Ini"
          value={formatRupiah(spentToday)}
          description={`${limitPct}% dari batas harian (${formatRupiah(dailyLimit)})`}
          tone="sky"
        />
        <KpiStatCard
          icon={ShieldCheck}
          title="Limit Belanja Harian"
          value={formatRupiah(dailyLimit)}
          description={limits?.per_tx_limit ? `Maks/transaksi: ${formatRupiah(limits.per_tx_limit)}` : 'Batas belanja harian aktif'}
          tone="amber"
        />
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border-2 border-rose-300 bg-[#F2FBF7] p-4 text-xs font-bold text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3.5 text-xs font-bold ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-[#F2FBF7] text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : feedback.type === 'info'
                ? 'border-sky-300 bg-[#F2FBF7] text-sky-800 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                : 'border-rose-300 bg-[#F2FBF7] text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <span>{feedback.message}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[11px] underline cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 w-fit">
        {[
          { id: 'topup', label: 'Top Up VA', icon: PlusCircle },
          { id: 'mutasi', label: 'Riwayat & Mutasi', icon: History },
          { id: 'limit', label: 'Limit Harian', icon: Sliders },
          { id: 'pin', label: 'PIN Belanja', icon: Lock },
        ].map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-all cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: TOP UP VA */}
      {activeTab === 'topup' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Active VA Card (if any) */}
          {activeTopup && String(activeTopup.status).toUpperCase() === 'MENUNGGU' && (
            <div className="rounded-[22px] border-2 border-amber-300 bg-[#F2FBF7] p-5 sm:p-6 shadow-sm dark:border-amber-800/80 dark:bg-amber-950/20 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge color="warning" size="md">Menunggu Pembayaran</Badge>
                <span className="text-xs font-bold text-slate-500">
                  {activeTopup.bank} Virtual Account
                </span>
              </div>

              <div className="rounded-xl border-2 border-[#b6f6d9] bg-white p-4 dark:border-emerald-700/80 dark:bg-slate-900 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Nomor Virtual Account</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
                    {activeTopup.nomor_va}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyVa(activeTopup.nomor_va)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-200 px-2.5 py-1.5 text-xs font-black text-white transition cursor-pointer"
                  >
                    {copiedVa ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedVa ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-slate-500">Nominal: <strong className="text-slate-900 dark:text-white">{formatRupiah(activeTopup.nominal)}</strong></span>
                  <span className="text-slate-500">Berlaku s/d: <strong className="text-slate-900 dark:text-white">{formatDateTime(activeTopup.expired_at)}</strong></span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCheckStatus(activeTopup.id)}
                  disabled={checkingStatus}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-black text-white shadow-xs transition cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                  <span>{checkingStatus ? 'Memeriksa...' : 'Cek Status Pembayaran'}</span>
                </button>
                {activeTopup.panduan_url && (
                  <a
                    href={activeTopup.panduan_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-black text-white shadow-xs transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Panduan Bayar (PDF)</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Create Top Up VA Form */}
          <form
            onSubmit={handleCreateTopup}
            className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-5"
          >
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Buat Virtual Account Top Up</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih bank syariah & nominal top up saldo belanja santri via SIPDEI.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Pilih Bank Tujuan</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BANK_OPTIONS.map((b) => {
                  const active = selectedBank === b.id
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBank(b.id)}
                      className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-[#F2FBF7] dark:bg-emerald-950/50'
                          : 'border-[#b6f6d9] bg-white hover:bg-emerald-50/40 dark:border-emerald-800/60 dark:bg-slate-900'
                      }`}
                    >
                      <p className="text-xs font-black text-slate-900 dark:text-white">{b.id}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{b.name}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Pilih Nominal Top Up</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {NOMINAL_PRESETS.map((nom) => {
                  const active = !isCustomNominal && selectedNominal === nom
                  return (
                    <button
                      key={nom}
                      type="button"
                      onClick={() => {
                        setIsCustomNominal(false)
                        setSelectedNominal(nom)
                      }}
                      className={`rounded-xl border-2 px-3 py-2.5 text-xs font-black transition cursor-pointer ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-[#b6f6d9] bg-[#F2FBF7] text-slate-800 hover:bg-emerald-100/60 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      {formatRupiah(nom)}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setIsCustomNominal(true)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-xs font-black transition cursor-pointer ${
                    isCustomNominal
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[#b6f6d9] bg-[#F2FBF7] text-slate-800 hover:bg-emerald-100/60 dark:border-emerald-800/60 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  Nominal Lain
                </button>
              </div>

              {isCustomNominal && (
                <div className="pt-2">
                  <IconInput
                    type="text"
                    inputMode="numeric"
                    value={customNominalText}
                    onChange={(e) => setCustomNominalText(e.target.value.replace(/\D/g, ''))}
                    placeholder="Masukkan nominal (Rp 10.000 - Rp 1.000.000)"
                    className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={creatingTopup || isNominalInvalid}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-xs sm:text-sm font-black text-white shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-60"
            >
              {creatingTopup ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
              <span>{creatingTopup ? 'Membuat Virtual Account...' : `Buat VA ${selectedBank} (${formatRupiah(effectiveNominal)})`}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RIWAYAT & MUTASI */}
      {activeTab === 'mutasi' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'TOPUP', label: 'Top Up' },
              { id: 'PURCHASE', label: 'Belanja' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTxFilter(f.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition cursor-pointer ${
                  txFilter === f.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#F2FBF7] text-slate-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Topup VA List */}
          {txFilter !== 'PURCHASE' && topups.length > 0 && (
            <div className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Riwayat Top Up Virtual Account
              </h3>
              <div className="space-y-2.5">
                {topups.map((tp) => {
                  const st = String(tp.status || '').toUpperCase()
                  return (
                    <div
                      key={tp.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3.5 dark:border-emerald-800/60 dark:bg-slate-900/60"
                    >
                      <div>
                        <p className="text-xs font-black text-slate-900 dark:text-white">
                          {tp.bank} VA • <span className="font-mono">{tp.nomor_va}</span>
                        </p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(tp.created_at)}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                          +{formatRupiah(tp.nominal)}
                        </span>
                        <Badge color={st === 'SUKSES' ? 'success' : st === 'MENUNGGU' ? 'warning' : 'gray'} size="sm">
                          {st}
                        </Badge>
                        {st === 'MENUNGGU' && (
                          <button
                            type="button"
                            onClick={() => handleCheckStatus(tp.id)}
                            className="rounded-lg bg-sky-600 hover:bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                          >
                            Cek
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Ledger Mutasi */}
          <div className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Mutasi Saldo
            </h3>
            {transactions.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Belum ada transaksi mutasi saldo.</p>
            ) : (
              <div className="divide-y divide-emerald-100 dark:divide-slate-800">
                {transactions.map((tx) => {
                  const isCredit = String(tx.direction || tx.type || '').toLowerCase().includes('credit') ||
                    String(tx.type || '').toUpperCase() === 'TOPUP'
                  const txDate = tx.transacted_at || tx.created_at
                  const txItems = Array.isArray(tx.items) ? tx.items : []
                  return (
                    <div key={tx.id} className="flex items-start justify-between gap-3 py-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${isCredit ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                          {isCredit ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {tx.description || tx.merchant_name || tx.type || 'Transaksi Dompet'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTime(txDate)}
                            {tx.cashier_name ? ` • Kasir: ${tx.cashier_name}` : ''}
                          </p>
                          {txItems.length > 0 && (
                            <div className="mt-1.5 rounded-lg border border-emerald-200/70 bg-[#F2FBF7] px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-emerald-800/50 dark:bg-slate-900/60 dark:text-slate-300 space-y-0.5">
                              {txItems.map((it, idx) => (
                                <div key={`${tx.id}-item-${idx}`} className="flex items-center justify-between gap-3">
                                  <span className="truncate">
                                    • {it.name || it.product_name || 'Item'} ({it.qty ?? it.quantity ?? 1}x)
                                  </span>
                                  <span className="shrink-0 font-bold tabular-nums">
                                    {formatRupiah(it.subtotal ?? (Number(it.qty ?? it.quantity ?? 1) * Number(it.price ?? 0)))}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`shrink-0 text-xs font-black tabular-nums ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isCredit ? '+' : '-'}{formatRupiah(tx.amount)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIMIT HARIAN */}
      {activeTab === 'limit' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSubmitLimitRequest}
            className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-4"
          >
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Ajukan Perubahan Limit Harian</h3>
              <p className="text-xs text-slate-500">
                Batas harian saat ini: <b>{formatRupiah(dailyLimit)}</b>. Pengajuan akan diverifikasi pihak sekolah.
              </p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Nominal Limit Harian Baru</label>
              <IconInput
                type="text"
                inputMode="numeric"
                value={reqDailyLimit}
                onChange={(e) => setReqDailyLimit(e.target.value.replace(/\D/g, ''))}
                placeholder="Contoh: 50000 (Min 5.000, Maks 1.000.000)"
                className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">Alasan (Opsional)</label>
              <IconTextarea
                rows={3}
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="Tuliskan alasan penyesuaian batas belanja..."
                className="w-full rounded-xl border-2 border-[#b6f6d9] bg-white p-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={submittingLimit}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-60"
            >
              {submittingLimit ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span>{submittingLimit ? 'Mengirim...' : 'Ajukan Perubahan Limit'}</span>
            </button>
          </form>

          <div className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Riwayat Pengajuan Limit</h3>
            {limitRequests.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Belum ada pengajuan perubahan limit.</p>
            ) : (
              <div className="space-y-2.5">
                {limitRequests.map((lr) => {
                  const st = String(lr.status || 'PENDING').toUpperCase()
                  return (
                    <div key={lr.id} className="rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3.5 dark:border-emerald-800/60 dark:bg-slate-900/60 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          {formatRupiah(lr.requested_daily_limit)} / hari
                        </span>
                        <Badge color={st === 'APPROVED' ? 'success' : st === 'REJECTED' ? 'error' : 'warning'} size="sm">
                          {st}
                        </Badge>
                      </div>
                      {lr.reason && <p className="text-xs text-slate-600 dark:text-slate-300">{lr.reason}</p>}
                      <p className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {formatDateTime(lr.created_at)}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PIN BELANJA KOPERASI */}
      {activeTab === 'pin' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSavePin}
            className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {summary?.pin_security?.has_pin ? 'Ubah PIN Belanja Koperasi' : 'Atur PIN Belanja Koperasi (6 Digit)'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    PIN digunakan siswa saat bertransaksi di kasir koperasi.
                  </p>
                </div>
              </div>
              <Badge
                color={
                  summary?.pin_security?.is_pin_locked
                    ? 'danger'
                    : summary?.pin_security?.has_pin
                      ? 'success'
                      : 'warning'
                }
                size="sm"
              >
                {summary?.pin_security?.is_pin_locked
                  ? 'PIN Terkunci'
                  : summary?.pin_security?.has_pin
                    ? 'PIN Aktif'
                    : 'Belum Diatur'}
              </Badge>
            </div>

            {summary?.pin_security?.has_pin && mode === 'student' && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  PIN Lama (6 Digit)
                </label>
                <IconInput
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masukkan 6 digit PIN lama"
                  className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold tracking-widest text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  PIN Baru (6 Digit Angka)
                </label>
                <IconInput
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold tracking-widest text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Konfirmasi PIN Baru
                </label>
                <IconInput
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="h-10 w-full rounded-xl border-2 border-[#b6f6d9] bg-white px-3 text-xs font-bold tracking-widest text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-emerald-700/80 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submittingPin}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-60"
            >
              {submittingPin ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              <span>{submittingPin ? 'Menyimpan...' : 'Simpan PIN Belanja'}</span>
            </button>
          </form>

          <div className="rounded-[22px] border-2 border-emerald-200/80 bg-white p-5 sm:p-6 shadow-sm dark:border-emerald-800/60 dark:bg-[#1B2433] space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Kebijakan Keamanan PIN Unit</h3>
            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3 dark:border-emerald-800/60 dark:bg-slate-900/60">
                <span className="font-semibold">Status Kebijakan Unit</span>
                <Badge color={summary?.pin_security?.require_pin ? 'success' : 'secondary'} size="sm">
                  {summary?.pin_security?.require_pin ? 'Wajib PIN' : 'Opsional'}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3 dark:border-emerald-800/60 dark:bg-slate-900/60">
                <span className="font-semibold">Transaksi Bebas PIN</span>
                <span className="font-black text-slate-900 dark:text-white">
                  {summary?.pin_security?.pin_free_max_amount > 0
                    ? `s/d ${formatRupiah(summary.pin_security.pin_free_max_amount)}`
                    : 'Semua Nominal Wajib PIN'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-[#F2FBF7] p-3 dark:border-emerald-800/60 dark:bg-slate-900/60">
                <span className="font-semibold">Batas Salah PIN</span>
                <span className="font-black text-slate-900 dark:text-white">
                  {summary?.pin_security?.max_pin_attempts || 5}× (kunci {summary?.pin_security?.pin_lock_minutes || 15} menit)
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Orang tua dapat mengatur ulang PIN anak kapan saja dari halaman ini jika anak lupa PIN atau PIN terkunci di kasir.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

