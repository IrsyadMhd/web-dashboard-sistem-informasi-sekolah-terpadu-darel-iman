import React from 'react'
import PropTypes from 'prop-types'
import PersonAvatar from './PersonAvatar'

export const PersonIdentityCell = React.forwardRef(function PersonIdentityCell({
	src,
	avatarUrl,
	name,
	subtitle,
	size = 'table',
	avatarShape = 'circle',
	gender = null,
	category = null,
	hubungan = null,
	className = '',
	...props
}, ref) {
	return (
		<div ref={ref} className={`flex items-center gap-3 ${className}`} {...props}>
			<PersonAvatar
				src={src || avatarUrl}
				name={name}
				size={size}
				shape={avatarShape}
				gender={gender}
				category={category}
				hubungan={hubungan}
			/>
			<div className="flex flex-col min-w-0">
				<span className="font-semibold text-slate-900 dark:text-slate-100 truncate text-xs" title={typeof name === 'string' ? name : undefined}>
					{name || '-'}
				</span>
				{subtitle && (
					<span className="text-[11px] text-slate-500 dark:text-slate-400 truncate" title={typeof subtitle === 'string' ? subtitle : undefined}>
						{subtitle}
					</span>
				)}
			</div>
		</div>
	)
})

PersonIdentityCell.propTypes = {
	src: PropTypes.string,
	name: PropTypes.string,
	subtitle: PropTypes.node,
	size: PropTypes.string,
	avatarShape: PropTypes.string,
	gender: PropTypes.string,
	category: PropTypes.string,
	hubungan: PropTypes.string,
	className: PropTypes.string,
}

export default PersonIdentityCell
