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
	variant = 'auto', // 'auto' | 'button' | 'full'
	className,
	...props
}) {
	const isButtonMode = variant === 'button' || (variant === 'auto' && tabs.length > 0 && tabs.length <= 3)

	return (
		<div
			role="tablist"
			aria-label="Navigasi Sub-Tab"
			className={cn(
				isButtonMode
					? 'inline-flex items-center gap-1.5 p-1 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border-2 border-emerald-200/80 dark:border-emerald-800/60 shadow-2xs overflow-x-auto no-scrollbar max-w-full shrink-0'
					: 'flex w-full items-center gap-1.5 p-1.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border-2 border-emerald-300 dark:border-emerald-700/80 shadow-xs overflow-x-auto no-scrollbar max-w-full',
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
							'flex items-center justify-center text-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap active:scale-95',
							isButtonMode ? 'shrink-0 border' : 'flex-1 min-w-fit',
							isActive
								? 'bg-emerald-600 text-white shadow-sm border-emerald-700'
								: isButtonMode
									? 'bg-emerald-100/50 text-slate-700 border-emerald-200/80 hover:bg-emerald-200/60 hover:text-emerald-900 dark:bg-slate-800/80 dark:text-slate-200 dark:border-emerald-800/60 dark:hover:bg-emerald-900/40'
									: 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-100/60 dark:text-slate-300 dark:hover:bg-slate-800'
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
