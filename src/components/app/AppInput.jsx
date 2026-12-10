import * as React from 'react'
import PropTypes from 'prop-types'
import { Input as HeroUiInput } from '../ui/input'
import { cn } from '../../lib/utils'

/**
 * AppInput - Canonical enterprise input field based on HeroUI v3.
 * Menjamin standard radius 8px, semantic focus ring (#059669), dan visual consistency.
 */
export const AppInput = React.forwardRef(({ className, isError, disabled, isDisabled, ...props }, ref) => {
  return (
    <HeroUiInput
      ref={ref}
      isError={isError}
      disabled={disabled || isDisabled}
      className={cn(
        'h-10 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs transition-all duration-200',
        className
      )}
      {...props}
    />
  )
})

AppInput.displayName = 'AppInput'

AppInput.propTypes = {
  className: PropTypes.string,
  isError: PropTypes.bool,
  type: PropTypes.string,
}

export default AppInput

