import React from 'react'
import { Badge } from '../ui/badge'
import { cn } from '../../lib/utils'

const badgeVariants = {
	primary: 'bg-emerald-600 text-white border-emerald-700 font-extrabold shadow-2xs dark:bg-emerald-600 dark:text-white dark:border-emerald-500',
	secondary: 'bg-teal-600 text-white border-teal-700 font-extrabold shadow-2xs dark:bg-teal-600 dark:text-white dark:border-teal-500',
	gray: 'bg-slate-600 text-white border-slate-700 font-bold shadow-2xs dark:bg-slate-700 dark:text-white dark:border-slate-600',
	success: 'bg-emerald-600 text-white border-emerald-700 font-extrabold shadow-2xs dark:bg-emerald-600 dark:text-white dark:border-emerald-500',
	warning: 'bg-amber-500 text-white border-amber-600 font-extrabold shadow-2xs dark:bg-amber-500 dark:text-white dark:border-amber-400',
	danger: 'bg-rose-600 text-white border-rose-700 font-extrabold shadow-2xs dark:bg-rose-600 dark:text-white dark:border-rose-500',
	info: 'bg-sky-600 text-white border-sky-700 font-extrabold shadow-2xs dark:bg-sky-600 dark:text-white dark:border-sky-500',
	purple: 'bg-violet-600 text-white border-violet-700 font-extrabold shadow-2xs dark:bg-violet-600 dark:text-white dark:border-violet-500',
	neutral: 'bg-slate-700 text-white border-slate-800 font-bold shadow-2xs dark:bg-slate-700 dark:text-white dark:border-slate-600',
	outline: 'bg-white text-emerald-800 border-emerald-400 font-extrabold dark:bg-slate-900 dark:text-emerald-300 dark:border-emerald-600',
}

const dotColors = {
 primary: 'bg-white',
 secondary: 'bg-white',
 gray: 'bg-white',
 success: 'bg-white',
 warning: 'bg-white',
 danger: 'bg-white',
 info: 'bg-white',
 purple: 'bg-white',
 neutral: 'bg-white',
 outline: 'bg-emerald-600 dark:bg-emerald-400',
}

export function getStatusVariant(status) {
 const normalized = String(status ?? '').toLowerCase().replace(/[_-]/g, ' ').trim()
 if (['active', 'aktif', 'success', 'paid', 'lunas', 'hadir', 'tepat waktu', 'hadir dalam toleransi', 'approved', 'disetujui'].includes(normalized)) return 'success'
 if (['pending', 'menunggu', 'proses', 'in progress', 'draft', 'terlambat'].includes(normalized)) return 'warning'
 if (['inactive', 'nonaktif', 'failed', 'gagal', 'rejected', 'ditolak', 'absent', 'alpa', 'alpha'].includes(normalized)) return 'danger'
 if (['info', 'informasi', 'izin', 'sakit', 'pulang', 'sudah pulang'].includes(normalized)) return 'info'
 return 'secondary'
}

/**
 * AppBadge - canonical badge.
 * @param {Object} props
 * @param {'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral' | 'outline'} [props.variant]
 * @param {string} [props.status]
 * @param {boolean} [props.dot]
 * @param {string} [props.className]
 * @param {React.ReactNode} [props.children]
 * @param {string} [props.size]
 */
export default function AppBadge({ variant = undefined, status = undefined, dot = false, className = '', children = null, ...props }) {
 const resolvedVariant = variant || (status ? getStatusVariant(status) : 'secondary')
 return (
 <Badge className={cn(badgeVariants[resolvedVariant], className)} {...props}>
 {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotColors[resolvedVariant] || dotColors.secondary)} />}
 {children}
 </Badge>
 )
}
