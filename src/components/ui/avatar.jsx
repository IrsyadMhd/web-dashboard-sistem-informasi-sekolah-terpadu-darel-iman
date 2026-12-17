import * as React from 'react'
import PropTypes from 'prop-types'
import { Avatar as HeroAvatar, AvatarGroup as HeroAvatarGroup } from '@heroui/react'
import { User } from 'lucide-react'
import { cn } from '../../lib/utils'
import IslamicAvatarIcon, { resolveIslamicAvatar } from './IslamicAvatarIcon'

const sizeMap = {
	xs: 'size-6 text-[10px]',
	sm: 'size-8 text-xs',
	md: 'size-10 text-sm',
	lg: 'size-12 text-base',
	xl: 'size-14 text-lg',
	xxl: 'size-16 text-xl',
}

const badgeSizeMap = {
	xs: 'size-2 -bottom-0.5 -right-0.5',
	sm: 'size-2.5 bottom-0 right-0',
	md: 'size-3 bottom-0 right-0',
	lg: 'size-3.5 bottom-0.5 right-0.5',
	xl: 'size-4 bottom-0.5 right-0.5',
	xxl: 'size-4.5 bottom-1 right-1',
}

const FALLBACK_GRADIENTS = [
	'from-emerald-600 to-teal-600',
	'from-sky-600 to-blue-600',
	'from-violet-600 to-purple-600',
	'from-amber-500 to-orange-500',
	'from-rose-600 to-red-600',
	'from-cyan-600 to-teal-600',
]

function getDeterministicGradient(name) {
	if (!name) return FALLBACK_GRADIENTS[0]
	const sum = String(name).split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
	return FALLBACK_GRADIENTS[sum % FALLBACK_GRADIENTS.length]
}

export function getInitialsFromName(name) {
	if (!name) return ''
	const parts = String(name)
		.replace(/^\[[^\]]+\]\s*/, '')
		.replace(/^\([^)]+\)\s*/, '')
		.trim()
		.split(/\s+/)
		.filter(Boolean)
	if (parts.length === 0) return ''
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
	return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function Avatar({ className, size = 'md', src, name, gender = null, category = null, hubungan = null, children, ...props }) {
	const [imgError, setImgError] = React.useState(false)
	React.useEffect(() => {
		setImgError(false)
	}, [src])

	const hasValidSrc = Boolean(src) && !imgError
	const islamicAvatar = React.useMemo(
		() => resolveIslamicAvatar({ gender, category, hubungan }),
		[gender, category, hubungan],
	)
	const toneGrad = islamicAvatar ? islamicAvatar.gradient : getDeterministicGradient(name)
	const initials = getInitialsFromName(name)

	return (
		<div
			className={cn(
				'relative inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-extrabold select-none text-white border border-white/30 dark:border-emerald-700/60 shadow-xs overflow-hidden',
				toneGrad,
				sizeMap[size] || sizeMap.md,
				className
			)}
			data-avatar-variant={!hasValidSrc ? (islamicAvatar?.variant || (initials ? 'initials' : 'generic')) : undefined}
			{...props}
		>
			{hasValidSrc ? (
				<img
					src={src}
					alt={name || 'Avatar'}
					onError={() => setImgError(true)}
					className="h-full w-full object-cover rounded-full overflow-hidden"
				/>
			) : (
				children ||
				(islamicAvatar ? (
					<IslamicAvatarIcon variant={islamicAvatar.variant} className="h-[78%] w-[78%] text-white" />
				) : initials ? (
					<span>{initials}</span>
				) : (
					<User className="size-1/2 text-white" />
				))
			)}
		</div>
	)
}

export function AvatarFallback({ className, children, ...props }) {
	return (
		<span className={cn('flex h-full w-full items-center justify-center font-extrabold uppercase rounded-full overflow-hidden text-white', className)} {...props}>
			{children}
		</span>
	)
}

export function AvatarImage({ className, src, alt = 'Avatar', ...props }) {
	const [broken, setBroken] = React.useState(false)
	React.useEffect(() => {
		setBroken(false)
	}, [src])
	if (!src || broken) return null
	return (
		<img
			src={src}
			alt={alt}
			onError={() => setBroken(true)}
			className={cn('h-full w-full object-cover rounded-full overflow-hidden', className)}
			{...props}
		/>
	)
}

export function AvatarBadge({ className, status = 'online', size = 'md', ...props }) {
	const isOnline = status === 'online' || status === 'login' || status === true
	const isBusy = status === 'busy'
	const statusColor = isOnline
		? 'bg-emerald-500 animate-pulse'
		: isBusy
		? 'bg-amber-500'
		: 'bg-rose-500'
	const sizeClass = badgeSizeMap[size] || 'size-3 bottom-0 right-0'

	return (
		<span
			className={cn(
				'absolute z-20 rounded-full ring-2 ring-white dark:ring-slate-900 shadow-xs pointer-events-none',
				sizeClass,
				statusColor,
				className
			)}
			{...props}
		/>
	)
}

export function AvatarGroup({ className, children, ...props }) {
	return (
		<div className={cn('flex -space-x-2 overflow-hidden items-center', className)} {...props}>
			{children}
		</div>
	)
}

export function AvatarGroupCount({ count, className, ...props }) {
	return (
		<span
			className={cn(
				'relative flex size-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white ring-2 ring-white dark:ring-slate-900 shadow-xs',
				className
			)}
			{...props}
		>
			+{count}
		</span>
	)
}

Avatar.propTypes = {
	className: PropTypes.string,
	size: PropTypes.string,
	src: PropTypes.string,
	name: PropTypes.string,
	gender: PropTypes.string,
	category: PropTypes.string,
	hubungan: PropTypes.string,
	children: PropTypes.node,
}

export default Avatar
