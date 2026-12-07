import React from 'react'
import { Sun, Moon, School } from 'lucide-react'
import { cn } from '../../lib/utils'

/**
 * Canonical Single Source of Truth — Education Unit Category Colors (SIMSIT Design System)
 * Reconciled with Yayasan Dar el-Iman official branding:
 * - TKIT   : Deep Pine Green   (#065F46)
 * - TAUD   : Dark Forest Green (#047857)
 * - SDIT   : Electric Blue     (#2563EB)
 * - MIT    : Vivid Amber       (#F59E0B)
 * - SMPIT  : Vivid Sky/Cyan    (#0284C7)
 * - SMAIT  : Vibrant Purple    (#9333EA)
 * - PONPES : Deep Hunter Green (#064E3B)
 * - MAHAD  : Dark Slate/Navy   (#334155)
 */
export const UNIT_CATEGORY_MAP = {
  TKIT: {
    key: 'TKIT',
    hex: '#065F46',
    bg: 'bg-[#065F46]',
    text: 'text-white',
    border: 'border-[#065F46]',
    soft: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
    iconClass: 'text-[#065F46] dark:text-emerald-400',
    dotClass: 'bg-[#065F46]',
    label: 'TKIT',
  },
  TAUD: {
    key: 'TAUD',
    hex: '#047857',
    bg: 'bg-[#047857]',
    text: 'text-white',
    border: 'border-[#047857]',
    soft: 'bg-teal-50 text-teal-800 border-teal-200/90 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800/70',
    iconClass: 'text-[#047857] dark:text-teal-400',
    dotClass: 'bg-[#047857]',
    label: 'TAUD',
  },
  SDIT: {
    key: 'SDIT',
    hex: '#2563EB',
    bg: 'bg-[#2563EB]',
    text: 'text-white',
    border: 'border-[#2563EB]',
    soft: 'bg-blue-50 text-blue-800 border-blue-200/90 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/70',
    iconClass: 'text-[#2563EB] dark:text-blue-400',
    dotClass: 'bg-[#2563EB]',
    label: 'SDIT',
  },
  MIT: {
    key: 'MIT',
    hex: '#F59E0B',
    bg: 'bg-[#F59E0B]',
    text: 'text-white',
    border: 'border-[#F59E0B]',
    soft: 'bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
    iconClass: 'text-[#D97706] dark:text-amber-400',
    dotClass: 'bg-[#F59E0B]',
    label: 'MIT',
  },
  SMPIT: {
    key: 'SMPIT',
    hex: '#0284C7',
    bg: 'bg-[#0284C7]',
    text: 'text-white',
    border: 'border-[#0284C7]',
    soft: 'bg-sky-50 text-sky-800 border-sky-200/90 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/70',
    iconClass: 'text-[#0284C7] dark:text-sky-400',
    dotClass: 'bg-[#0284C7]',
    label: 'SMPIT',
  },
  SMAIT: {
    key: 'SMAIT',
    hex: '#9333EA',
    bg: 'bg-[#9333EA]',
    text: 'text-white',
    border: 'border-[#9333EA]',
    soft: 'bg-purple-50 text-purple-800 border-purple-200/90 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/70',
    iconClass: 'text-[#9333EA] dark:text-purple-400',
    dotClass: 'bg-[#9333EA]',
    label: 'SMAIT',
  },
  PONPES: {
    key: 'PONPES',
    hex: '#064E3B',
    bg: 'bg-[#064E3B]',
    text: 'text-white',
    border: 'border-[#064E3B]',
    soft: 'bg-emerald-100/80 text-emerald-950 border-emerald-300/90 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-700/80',
    iconClass: 'text-[#064E3B] dark:text-emerald-300',
    dotClass: 'bg-[#064E3B]',
    label: 'PONPES',
  },
  PESANTREN: {
    key: 'PONPES',
    hex: '#064E3B',
    bg: 'bg-[#064E3B]',
    text: 'text-white',
    border: 'border-[#064E3B]',
    soft: 'bg-emerald-100/80 text-emerald-950 border-emerald-300/90 dark:bg-emerald-950/80 dark:text-emerald-200 dark:border-emerald-700/80',
    iconClass: 'text-[#064E3B] dark:text-emerald-300',
    dotClass: 'bg-[#064E3B]',
    label: 'PONPES',
  },
  MAHAD: {
    key: 'MAHAD',
    hex: '#334155',
    bg: 'bg-[#334155]',
    text: 'text-white',
    border: 'border-[#334155]',
    soft: 'bg-slate-100 text-slate-800 border-slate-300/90 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-600/80',
    iconClass: 'text-[#334155] dark:text-slate-300',
    dotClass: 'bg-[#334155]',
    label: 'MAHAD',
  },
}

const FALLBACK_UNIT_STYLE = {
  key: 'UNIT',
  hex: '#059669',
  bg: 'bg-[#059669]',
  text: 'text-white',
  border: 'border-[#059669]',
  soft: 'bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
  iconClass: 'text-emerald-600 dark:text-emerald-400',
  dotClass: 'bg-[#059669]',
  label: 'UNIT',
}

/**
 * Resolve canonical unit category style from any unit name, code, or jenjang string
 * (e.g. "SDIT 1 Dar el-Iman", "TKIT-02", "TK - Tkt TAUD-A", "PONPES-PA", "Ma'had Abu Ja'far").
 */
export function getEducationUnitCategoryStyle(unitType) {
  if (!unitType) {
    return {
      ...FALLBACK_UNIT_STYLE,
      bg: 'bg-slate-600',
      border: 'border-slate-600',
      soft: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      iconClass: 'text-slate-500 dark:text-slate-400',
      dotClass: 'bg-slate-500',
      label: '—',
    }
  }
  const clean = String(unitType).trim().toUpperCase()
  if (clean.includes('TAUD') || clean.includes('PAUD') || clean.includes('PLAYHOUSE')) return UNIT_CATEGORY_MAP.TAUD
  if (clean.includes('TKIT') || /\bTK\b/.test(clean) || clean.startsWith('TK')) return UNIT_CATEGORY_MAP.TKIT
  if (clean.includes('PONPES') || clean.includes('PESANTREN') || clean.includes('PONDOK')) return UNIT_CATEGORY_MAP.PONPES
  if (clean.includes('MAHAD') || clean.includes("MA'HAD")) return UNIT_CATEGORY_MAP.MAHAD
  if (clean.includes('SMAIT') || /\bSMA\b/.test(clean) || clean.startsWith('SMA')) return UNIT_CATEGORY_MAP.SMAIT
  if (clean.includes('SMPIT') || /\bSMP\b/.test(clean) || clean.startsWith('SMP')) return UNIT_CATEGORY_MAP.SMPIT
  if (clean.includes('MIT') || /\bMI\b/.test(clean) || clean.startsWith('MI')) return UNIT_CATEGORY_MAP.MIT
  if (clean.includes('SDIT') || /\bSD\b/.test(clean) || clean.startsWith('SD')) return UNIT_CATEGORY_MAP.SDIT

  return { ...FALLBACK_UNIT_STYLE, label: String(unitType).trim() }
}

/**
 * EducationUnitBadge - Canonical badge for education units across all SIMSIT modules.
 * @param {string} unitType - Unit code, category, or full name (used to resolve canonical color)
 * @param {string} [label] - Optional display text (defaults to unitType or category label)
 * @param {'solid'|'soft'} [variant='solid'] - 'solid' for compact category chips, 'soft' for full unit names in tables/cards
 * @param {boolean} [showIcon=false] - Show School icon in 'soft' variant
 * @param {boolean} [showDot=false] - Show colored category dot in 'soft' variant
 */
export function EducationUnitBadge({
  unitType,
  label,
  variant = 'solid',
  showIcon = false,
  showDot = false,
  className = '',
}) {
  const style = getEducationUnitCategoryStyle(unitType)
  const displayLabel = label || unitType || style.label || '—'

  if (variant === 'soft') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold leading-none max-w-full select-none',
          style.soft,
          className
        )}
      >
        {showDot && <span className={cn('size-2 rounded-full shrink-0', style.dotClass)} />}
        {showIcon && <School className={cn('size-3.5 shrink-0', style.iconClass)} />}
        <span className="truncate">{displayLabel}</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-extrabold shadow-2xs tracking-wide uppercase select-none',
        style.bg,
        style.text,
        className
      )}
    >
      {label || style.label || unitType || '—'}
    </span>
  )
}

/**
 * ProgramTypeBadge - Canonical badge for Fullday (16:00) / Boarding (21:00)
 */
export function ProgramTypeBadge({ programType, jamPulang, className = '' }) {
  const isBoarding = String(programType || '').trim().toLowerCase() === 'boarding'
  const timeStr = isBoarding ? '(21:00)' : jamPulang ? `(${jamPulang})` : '(16:00)'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border border-emerald-300 dark:border-emerald-700 bg-emerald-50/90 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 shadow-2xs select-none',
        className
      )}
    >
      {isBoarding ? (
        <Moon className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={2.2} />
      ) : (
        <Sun className="size-3 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={2.2} />
      )}
      <span>{isBoarding ? 'Boarding' : 'Fullday'}</span>
      <span className="opacity-80 font-semibold">{timeStr}</span>
    </span>
  )
}

/**
 * EducationUnitWithProgramCell - Combined column cell for datatables
 */
export default function EducationUnitWithProgramCell({ unitType, programType, jamPulang, className = '' }) {
  return (
    <div className={cn('flex flex-col gap-1 items-start', className)}>
      <EducationUnitBadge unitType={unitType} />
      <ProgramTypeBadge programType={programType} jamPulang={jamPulang} />
    </div>
  )
}
