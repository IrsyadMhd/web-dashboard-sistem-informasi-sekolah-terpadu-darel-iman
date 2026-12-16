import React from 'react'
import { EmptyState } from '../ui/empty-state'

/**
 * AppEmptyState - canonical empty state.
 * Wajib dipakai untuk mencegah halaman blank ketika data kosong.
 * @param {Object} props
 * @param {any} [props.icon]
 * @param {string} [props.title]
 * @param {string} [props.description]
 * @param {any} [props.action]
 * @param {string} [props.actionLabel]
 * @param {Function} [props.onAction]
 * @param {string} [props.className]
 */
export default function AppEmptyState({
 icon = undefined,
 title = 'Belum Ada Data',
 description = '',
 action = undefined,
 actionLabel = undefined,
 onAction = undefined,
 className = '',
}) {
 let resolvedIcon = icon
 if (
 icon &&
 !React.isValidElement(icon) &&
 (typeof icon === 'function' || (typeof icon === 'object' && icon.$$typeof))
 ) {
 const IconComponent = icon
 resolvedIcon = <IconComponent className="h-6 w-6" />
 }

 return (
 <div className={className}>
 <EmptyState
 icon={resolvedIcon}
 title={title}
 description={description}
 action={action}
 actionLabel={actionLabel}
 onAction={onAction}
 />
 </div>
 )
}
