import React, { useState } from 'react'
import PropTypes from 'prop-types'
import { cn } from '../../lib/utils'

export function Tooltip({ text, content, label, children, position = 'top', className = '' }) {
  const [visible, setVisible] = useState(false)
  const displayText = content || text || label
  if (!displayText) return children

  const posClass =
    position === 'bottom'
      ? 'top-full left-1/2 -translate-x-1/2 mt-1.5'
      : position === 'left'
        ? 'right-full top-1/2 -translate-y-1/2 mr-1.5'
        : position === 'right'
          ? 'left-full top-1/2 -translate-y-1/2 ml-1.5'
          : 'bottom-full left-1/2 -translate-x-1/2 mb-1.5'

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocusCapture={() => setVisible(true)}
      onBlurCapture={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md dark:bg-emerald-950 dark:text-emerald-100 dark:border dark:border-emerald-800/60',
            posClass,
            className
          )}
        >
          {displayText}
        </span>
      )}
    </span>
  )
}

Tooltip.propTypes = {
  text: PropTypes.node,
  content: PropTypes.node,
  label: PropTypes.node,
  children: PropTypes.node.isRequired,
  position: PropTypes.oneOf(['top', 'bottom', 'left', 'right']),
  className: PropTypes.string,
}

