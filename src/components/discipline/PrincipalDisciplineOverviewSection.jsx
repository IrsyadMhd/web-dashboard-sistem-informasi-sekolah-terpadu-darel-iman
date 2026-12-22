import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
	ShieldAlert,
	ShieldCheck,
	AlertTriangle,
	FileText,
	Users,
	Scale,
	Sparkles,
	Layers,
	ChevronRight,
	TrendingDown,
	RefreshCw,
	Clock,
	CheckCircle2,
	AlertCircle,
	Eye,
} from 'lucide-react'
import { AppBadge, AppEmptyState, KpiStatCard, PersonAvatar } from '../app'
import { disciplineService } from '../../services/disciplineService'

export default function PrincipalDisciplineOverviewSection({ unitId, onOpenStudentSummary }) {
	const [loading, setLoading] = useState(true)
	const [data, setData] = useState(null)
	const [error, setError] = useState(null)

	const fetchOverview = async () => {
		setLoading(true)
		setError(null)
		try {
			const res = await disciplineService.getPrincipalOverview(unitId ? { unit_id: unitId } : undefined)
			if (res.success && res.data) {
				setData(res.data)
			} else {
				setError(res.message || 'Gagal memuat radar kedisiplinan unit.')
			}
		} catch (err) {
			console.error('Failed to fetch principal discipline overview:', err)
			setError(err?.response?.data?.message || 'Gagal memuat radar kedisiplinan unit.')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		fetchOverview()
	}, [unitId])

	if (loading) {
		return (
			<div className="flex flex-col items-center justify-center p-12 rounded-[22px] bg-white border-2 border-emerald-300 shadow-md shadow-emerald-500/10 dark:bg-card-dark dark:border-emerald-700/80 gap-2">
				<RefreshCw className="size-7 text-emerald-600 animate-spin" />
				<p className="text-xs font-bold text-slate-600 dark:text-slate-300">Menghubungkan ke Radar Kedisiplinan Unit...</p>
			</div>
		)
	}

	if (error || !data) {
		return (
			<div className="p-6 rounded-[22px] bg-white border-2 border-rose-300 dark:border-rose-800 text-rose-700 dark:bg-card-dark dark:text-rose-300 text-center shadow-md">
				<div className="flex size-11 mx-auto items-center justify-center rounded-2xl bg-rose-600 text-white mb-2 shadow-xs">
					<AlertCircle className="w-6 h-6 text-white" />
				</div>
				<p className="font-bold text-sm">{error || 'Data kedisiplinan unit tidak tersedia.'}</p>
				<button
					type="button"
					onClick={fetchOverview}
					className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-xs transition-all cursor-pointer"
				>
					<RefreshCw className="h-3.5 w-3.5" />
					<span>Coba Lagi</span>
				</button>
			</div>
		)
	}

	const { kpi, early_warning_students, warning_letters, violations_by_class, violations_by_cluster, unit } = data

	return (
		<div className="space-y-6">
			{/* ── 1. MODERN HERO CARD (HEROUI + HERO UI GLOW) ── */}
			<div className="relative overflow-hidden rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-emerald-600/15 p-5 sm:p-6 shadow-md shadow-emerald-500/10 dark:border-emerald-600/40 dark:bg-gradient-to-r dark:from-emerald-950/70 dark:via-teal-950/50 dark:to-slate-900">
				{/* Ambient Glows */}
				<div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
				<div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-teal-500/15 blur-3xl" />

				<div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
					<div className="flex items-start gap-4">
						<div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-500/20 border-2 border-emerald-300/40">
							<Scale className="h-7 w-7 text-white" />
						</div>
						<div>
							<div className="flex flex-wrap items-center gap-2">
								<span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-0.5 text-[10.5px] font-black uppercase tracking-wider text-white shadow-xs">
									<Sparkles className="h-3 w-3" /> Radar Kedisiplinan &amp; Otorisasi SP
								</span>
								<AppBadge variant="primary">
									Unit: {unit?.name || 'Satuan Pendidikan'}
								</AppBadge>
							</div>
							<h2 className="mt-1.5 text-lg sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
								Pengawasan Tata Tertib &amp; Buku Poin Siswa
							</h2>
							<p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
								Deteksi dini siswa berisiko sanksi, monitoring akumulasi pelanggaran harian, dan tindak lanjut Surat Peringatan (SP).
							</p>
						</div>
					</div>

					<div className="flex items-center gap-2 self-start md:self-auto shrink-0">
						<button
							type="button"
							onClick={fetchOverview}
							className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs shadow-sm transition-all border-2 border-emerald-600 cursor-pointer"
						>
							<RefreshCw className="h-3.5 w-3.5 shrink-0" />
							<span>Segarkan Data</span>
						</button>
					</div>
				</div>
			</div>

			{/* ── 2. MASTER STATS GRID (4 KARTU KPI UNIT) ── */}
			<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
				<KpiStatCard
					icon={ShieldCheck}
					title="Tingkat Kepatuhan Unit"
					value={`${kpi.compliance_rate}%`}
					description={`${kpi.clean_students} dari ${kpi.total_students} Santri Tertib`}
					badge="0 Poin Bersih"
					tone="emerald"
				/>
				<KpiStatCard
					icon={AlertTriangle}
					title="Siswa Rawan (≥100 Poin)"
					value={kpi.critical_students_count ?? kpi.high_risk_count ?? 0}
					description="Ambang Sanksi ST/SP"
					badge="Perlu Perhatian"
					tone="rose"
				/>
				<KpiStatCard
					icon={FileText}
					title="Surat Peringatan (SP)"
					value={kpi.total_sp_count}
					description="Surat Resmi Tercatat di Sistem"
					badge="ST / SP1 / SP2"
					tone="amber"
				/>
				<KpiStatCard
					icon={TrendingDown}
					title="Poin Pelanggaran Unit"
					value={kpi.total_violation_points ?? 0}
					description="Ambang batas 250 poin"
					badge="Skala Tata Tertib"
					tone="indigo"
				/>
			</div>

			{/* ── 3. DUA KOLOM: RADAR EARLY WARNING & RIWAYAT SP ── */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
				{/* Col 1: Radar Early Warning Siswa Kritis */}
				<div className="flex flex-col rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-card-dark overflow-hidden">
					<div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent">
						<div className="flex items-center gap-2.5">
							<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm shrink-0">
								<AlertTriangle className="h-4 w-4 text-white" />
							</div>
							<div>
								<h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
									Radar Siswa Rawan &amp; Kritis
								</h3>
								<p className="text-xs text-slate-500 dark:text-slate-400">Akumulasi poin mendekati atau melewati ambang sanksi</p>
							</div>
						</div>
						<AppBadge variant="danger">{early_warning_students.length} Siswa Terdeteksi</AppBadge>
					</div>

					<div className="flex-1 p-5 divide-y divide-emerald-200/60 dark:divide-emerald-900/40 overflow-y-auto max-h-[420px]">
						{early_warning_students.length === 0 ? (
							<AppEmptyState
								icon={ShieldCheck}
								title="Alhamdulillah, Nihil Siswa Berstatus Rawan di Unit Ini"
								description="Seluruh santri menjaga adab dan kedisiplinan dengan sangat baik."
							/>
						) : (
							early_warning_students.map((st) => (
								<div key={st.id} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
									<PersonAvatar
										src={st.photo_url || st.avatar_url || st.foto}
										name={st.full_name}
										gender={st.gender || st.jenis_kelamin}
										category="student"
										size="sm"
										className="shrink-0"
									/>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<h4 className="text-xs font-black text-slate-900 dark:text-white">
												{st.full_name}
											</h4>
											<AppBadge
												variant={st.total_points >= 150 ? 'danger' : st.total_points >= 100 ? 'warning' : 'neutral'}
											>
												{st.stage_name}
											</AppBadge>
										</div>
										<p className="text-xs text-slate-500 mt-0.5">
											NIS: <b className="text-slate-700 dark:text-slate-300">{st.nis}</b> • Rombel: <b className="text-slate-700 dark:text-slate-300">{st.kelas}</b>
										</p>
										{/* Mini Speedometer Progress Bar */}
										<div className="mt-1.5 flex items-center gap-2">
											<div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
												<div
													className={`h-full rounded-full ${
														st.total_points >= 150
															? 'bg-rose-600'
															: st.total_points >= 100
															? 'bg-amber-500'
															: 'bg-emerald-500'
													}`}
													style={{ width: `${Math.min(100, (st.total_points / 250) * 100)}%` }}
												/>
											</div>
											<span className="text-[10px] font-black text-slate-700 dark:text-slate-300 shrink-0">
												{st.total_points}/250
											</span>
										</div>
									</div>

									<div className="shrink-0 flex items-center gap-1.5">
										{onOpenStudentSummary && (
											<button
												type="button"
												className="flex size-8 items-center justify-center rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all cursor-pointer shadow-xs"
												onClick={() => onOpenStudentSummary(st.id)}
												title="Lihat Lembar Skor Santri"
												aria-label="Lihat Lembar Skor Santri"
											>
												<Eye className="h-4 w-4" />
											</button>
										)}
									</div>
								</div>
							))
						)}
					</div>
				</div>

				{/* Col 2: Surat Peringatan Terbitan & Pemanggilan Ortu */}
				<div className="flex flex-col rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white shadow-md shadow-emerald-500/10 dark:bg-card-dark overflow-hidden">
					<div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent">
						<div className="flex items-center gap-2.5">
							<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm shrink-0">
								<FileText className="h-4 w-4 text-white" />
							</div>
							<div>
								<h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
									Surat Peringatan &amp; Respon Ortu
								</h3>
								<p className="text-xs text-slate-500 dark:text-slate-400">Status tindak lanjut dan konseling orang tua</p>
							</div>
						</div>
						<AppBadge variant="warning">{warning_letters.length} Terdaftar</AppBadge>
					</div>

					<div className="flex-1 p-5 divide-y divide-emerald-200/60 dark:divide-emerald-900/40 overflow-y-auto max-h-[420px]">
						{warning_letters.length === 0 ? (
							<AppEmptyState
								icon={CheckCircle2}
								title="Nihil Surat Peringatan di Unit Ini."
								description="Tidak ada santri yang membutuhkan penerbitan ST atau SP resmi."
							/>
						) : (
							warning_letters.map((wl) => (
								<div key={wl.id} className="py-3 flex items-start justify-between gap-3 first:pt-0 last:pb-0">
									<PersonAvatar
										src={wl.student?.photo_url || wl.student?.avatar_url || wl.student?.foto}
										name={wl.student?.full_name || 'Santri'}
										gender={wl.student?.gender || wl.student?.jenis_kelamin}
										category="student"
										size="sm"
										className="shrink-0"
									/>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<span className="font-black text-xs text-slate-900 dark:text-white">
												{wl.student?.full_name || 'Santri'}
											</span>
											<AppBadge variant="danger">{wl.letter_type?.toUpperCase()}</AppBadge>
										</div>
										<p className="text-xs text-slate-500 mt-0.5">
											No: <b className="text-slate-700 dark:text-slate-300">{wl.letter_number}</b> • Rombel: <b className="text-slate-700 dark:text-slate-300">{wl.student?.kelas?.nama_kelas || '-'}</b>
										</p>
										<p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1.5">
											<Clock className="h-3 w-3" /> Tanggal Terbit: {wl.issue_date} • Akumulasi: <b className="text-rose-600 dark:text-rose-400">{wl.cumulative_points} Poin</b>
										</p>
									</div>
									<div className="shrink-0 text-right">
										<AppBadge
											variant={wl.parent_summon_status === 'selesai_konseling' ? 'success' : 'warning'}
										>
											{wl.parent_summon_status === 'selesai_konseling' ? 'Konseling Selesai' : 'Menunggu Ortu'}
										</AppBadge>
									</div>
								</div>
							))
						)}
					</div>
				</div>
			</div>

			{/* ── 4. ANALISIS KELAS & KLUSTER PELANGGARAN ── */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* Kasus per Rombel */}
				<div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 shadow-md shadow-emerald-500/10 dark:bg-card-dark">
					<h4 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-3 flex items-center gap-2">
						<Layers className="h-4 w-4 text-emerald-600" /> Pelanggaran Berdasarkan Rombel/Kelas
					</h4>
					<div className="space-y-2">
						{violations_by_class.length === 0 ? (
							<div className="p-4 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-800/60 bg-[#F2FBF7] dark:bg-emerald-950/20 text-center">
								<p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">Nihil catatan pelanggaran di seluruh kelas.</p>
							</div>
						) : (
							violations_by_class.map((c, i) => (
								<div key={i} className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-[#F2FBF7] dark:bg-slate-900/60 text-xs font-medium">
									<span className="font-bold text-slate-800 dark:text-slate-200">{c.class_name}</span>
									<div className="flex items-center gap-3">
										<span className="text-xs text-slate-500 dark:text-slate-400">{c.count} Kasus</span>
										<AppBadge variant="danger">+{c.total_points} Poin</AppBadge>
									</div>
								</div>
							))
						)}
					</div>
				</div>

				{/* Kasus per Kluster */}
				<div className="rounded-[22px] border-2 border-emerald-300 dark:border-emerald-700/80 bg-white p-5 shadow-md shadow-emerald-500/10 dark:bg-card-dark">
					<h4 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-3 flex items-center gap-2">
						<Scale className="h-4 w-4 text-emerald-600" /> Distribusi Kluster Tata Tertib
					</h4>
					<div className="space-y-2">
						{violations_by_cluster.length === 0 ? (
							<div className="p-4 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-800/60 bg-[#F2FBF7] dark:bg-emerald-950/20 text-center">
								<p className="text-xs text-slate-600 dark:text-slate-300 font-semibold">Nihil catatan pelanggaran kluster.</p>
							</div>
						) : (
							violations_by_cluster.map((cl, i) => (
								<div key={i} className="flex items-center justify-between p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-[#F2FBF7] dark:bg-slate-900/60 text-xs font-medium">
									<span className="font-bold text-slate-800 dark:text-slate-200 uppercase text-xs">
										{cl.cluster?.replace('_', ' ')}
									</span>
									<div className="flex items-center gap-3">
										<span className="text-xs text-slate-500 dark:text-slate-400">{cl.count} Kasus</span>
										<AppBadge variant="warning">+{cl.total_points} Poin</AppBadge>
									</div>
								</div>
							))
						)}
					</div>
				</div>
			</div>
		</div>
	)
}
