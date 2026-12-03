import * as React from 'react'
import PropTypes from 'prop-types'
import { cn } from '../../lib/utils'

/**
 * StandardSubTabs - Canonical Sub-Navigation / Tab component.
 * Rule 6: Opacity unselected, changes to green when clicked/active, soft green container border.
 */
export function StandardSubTabs({
	tabs = [],
	activeTab,
	onChange,
	className,
	...props
}) {
	return (
		<div
			role="tablist"
			aria-label="Navigasi Sub-Tab"
			className={cn(
				'inline-flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs overflow-x-auto no-scrollbar max-w-full shrink-0',
				className
			)}
			{...props}
		>
			{tabs.map((tab) => {
				const tabId = tab.id !== undefined ? tab.id : (tab.key !== undefined ? tab.key : tab.value)
				const isActive = String(activeTab) === String(tabId)
				const Icon = tab.icon

				return (
					<button
						key={tabId}
						role="tab"
						type="button"
						aria-selected={isActive}
						disabled={tab.disabled}
						onClick={() => {
							if (!tab.disabled && onChange) onChange(tabId)
						}}
						className={cn(
							'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-all cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:pointer-events-none shrink-0 whitespace-nowrap active:scale-95',
							isActive
								? 'bg-emerald-600 text-white shadow-xs'
								: 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
						)}
					>
						{Icon && (
							<Icon
								className={cn(
									'w-4 h-4 shrink-0 transition-colors',
									isActive
										? 'text-white'
										: 'text-emerald-700 dark:text-emerald-400'
								)}
							/>
						)}
						<span>{tab.label || tab.title || tab.name}</span>

						{/* Optional Count / Badge */}
						{tab.count !== undefined && tab.count !== null && (
							<span
								className={cn(
									'ml-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-black',
									isActive
										? 'bg-white text-emerald-800'
										: 'bg-emerald-200/80 text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200'
								)}
							>
								{tab.count}
							</span>
						)}
					</button>
				)
			})}
		</div>
	)
}

StandardSubTabs.propTypes = {
	tabs: PropTypes.arrayOf(
		PropTypes.shape({
			id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
			key: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
			value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
			label: PropTypes.node,
			title: PropTypes.node,
			name: PropTypes.node,
			icon: PropTypes.elementType,
			count: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
			disabled: PropTypes.bool,
		})
	).isRequired,
	activeTab: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
	onChange: PropTypes.func.isRequired,
	className: PropTypes.string,
}

export default StandardSubTabs
