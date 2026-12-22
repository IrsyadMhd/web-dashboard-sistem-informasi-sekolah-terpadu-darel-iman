import React from 'react'
import PropTypes from 'prop-types'
import { EmptyState as HeroEmptyState, Button as HeroButton } from '@heroui/react'
import { FaInbox } from 'react-icons/fa'
import { RefreshCcw } from 'lucide-react'

export function EmptyState({
 icon = <FaInbox className="text-2xl text-white" />,
 title = 'Belum Ada Data',
 description = 'Data yang Anda cari saat ini belum tersedia atau belum diinputkan ke sistem.',
 action,
 actionLabel,
 onAction,
}) {
 const isReset = typeof actionLabel === 'string' && actionLabel.toLowerCase().includes('reset')

 return (
 <HeroEmptyState className="flex flex-col items-center justify-center p-8 text-center rounded-2xl border-2 border-dashed border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-b from-emerald-50/70 via-white to-white my-4 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900 shadow-2xs">
 <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/20">
 {icon}
 </div>
 <h4 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">{title}</h4>
 <p className="mt-1 text-xs font-medium text-slate-600 max-w-sm dark:text-slate-300">{description}</p>
 {action || (actionLabel && onAction && (
 <HeroButton
 size="sm"
 onPress={onAction}
 className={`mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shadow-sm ${
 isReset
 ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-purple-600/20'
 : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'
 }`}
 >
 {isReset && <RefreshCcw className="h-4 w-4" />}
 <span>{actionLabel}</span>
 </HeroButton>
 ))}
 </HeroEmptyState>
 )
}

EmptyState.propTypes = {
 icon: PropTypes.node,
 title: PropTypes.node,
 description: PropTypes.node,
 action: PropTypes.node,
 actionLabel: PropTypes.node,
 onAction: PropTypes.func,
}
