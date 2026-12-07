import * as React from 'react'
import PropTypes from 'prop-types'
import { TextArea as HeroTextArea } from '@heroui/react'
import { cn } from '../../lib/utils'
import { resolveFieldIcon, hasManualLeftIconPadding } from '../../utils/fieldIconResolver'

export const TextArea = React.forwardRef(
  ({ className, rows = 4, icon: ExplicitIcon = null, leftIcon: LeftIcon = null, hideIcon = false, ...props }, ref) => {
    const ProvidedIcon = ExplicitIcon || LeftIcon
    const shouldSkipIcon = hideIcon || (!ProvidedIcon && hasManualLeftIconPadding(className))

    const baseClasses = cn(
      'w-full rounded-xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#059669]/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all dark:border-emerald-800/60 dark:bg-[#111827] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#18A972] dark:focus:ring-[#18A972]/20',
      className,
      !shouldSkipIcon && '!pl-9'
    )

    if (shouldSkipIcon) {
      return <HeroTextArea ref={ref} rows={rows} className={baseClasses} {...props} />
    }

    const IconComp =
      ProvidedIcon ||
      resolveFieldIcon({
        name: props.name,
        id: props.id,
        placeholder: props.placeholder,
        ariaLabel: props['aria-label'],
        tag: 'textarea',
      })

    return (
      <div className="relative w-full">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 z-10 flex items-center text-[#159B68] dark:text-emerald-400"
        >
          <IconComp className="size-4 shrink-0" strokeWidth={2} />
        </span>
        <HeroTextArea ref={ref} rows={rows} className={baseClasses} {...props} />
      </div>
    )
  }
)

TextArea.displayName = 'TextArea'

TextArea.propTypes = {
  className: PropTypes.string,
  rows: PropTypes.number,
  hideIcon: PropTypes.bool,
}

export default TextArea
