import React from 'react'
import { Sparkles } from 'lucide-react'
import { cn } from '../../lib/utils'
import { HeroUiHeader } from '../ui/HeroUiHeader'

/**
 * AppPageHeader - Master canonical page header component matching the Modern Hero Card design on /dashboard.
 *
 * Variants:
 * - 'brand' / 'card' : Modern Vivid Hero Card (rounded-xl, dual ambient glow, vibrant emerald gradient badge)
 * - 'default': Minimal inline header without card wrapper
 */
export default function AppPageHeader({
  variant = 'brand',
  icon: Icon,
  title,
  description,
  actions,
  chips = [],
  className = '',
  eyebrow,
  welcomeName,
}) {
  if (variant === 'default') {
    return (
      <header className={cn('flex flex-col justify-between gap-3 sm:flex-row sm:items-center', className)}>
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <div className="flex h-12 w-12 sm:size-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md border border-emerald-500/40 dark:border-emerald-600/50 dark:bg-emerald-600">
              
            <Icon className="size-6 sm:size-7 text-white" />
            </div>
          )}
          <div className="min-w-0">
            {eyebrow && (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold bg-emerald-600 text-white shadow-xs border border-emerald-500/40 dark:border-emerald-600/50 mb-1">
                <Sparkles className="size-3.5 shrink-0 text-white" />
                {eyebrow}
              </span>
            )}
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
              {title}
            </h1>
            {description && <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 leading-normal">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
    )
  }

  // Modern Vivid Hero Card (brand / card) — delegasi resmi ke HeroUiHeader
  return (
    <HeroUiHeader
      title={title}
      description={
        welcomeName ? (
          <>
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-0.5">Selamat datang, {welcomeName}</span>
            {description}
          </>
        ) : description
      }
      icon={Icon}
      roleBadge={eyebrow ? { text: eyebrow, icon: Sparkles } : undefined}
      chips={chips}
      actions={actions}
      className={className}
    />
  )
}
