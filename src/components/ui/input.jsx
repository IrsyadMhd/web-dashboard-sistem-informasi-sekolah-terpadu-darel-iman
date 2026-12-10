import * as React from 'react'
import PropTypes from 'prop-types'
import { Input as HeroInput } from '@heroui/react'
import { cn } from '../../lib/utils'
import {
  resolveFieldIcon,
  hasManualLeftIconPadding,
  extractWrapperLayoutClasses,
} from '../../utils/fieldIconResolver'

import { DatePicker } from './date-picker'
import { TimePicker } from './time-picker'

const SKIP_ICON_TYPES = new Set(['hidden', 'checkbox', 'radio', 'range', 'color', 'button', 'submit', 'reset'])

export const Input = React.forwardRef(
  (
    {
      className,
      type = 'text',
      isError = false,
      disabled = false,
      isDisabled = false,
      useNative = false,
      icon: ExplicitIcon = null,
      leftIcon: LeftIcon = null,
      hideIcon = false,
      wrapperClassName = '',
      ...props
    },
    ref
  ) => {
    const isInputDisabled = Boolean(disabled || isDisabled)

    if (!useNative && type === 'date') {
      return <DatePicker ref={ref} isError={isError} disabled={isInputDisabled} className={className} {...props} />
    }

    if (!useNative && type === 'time') {
      return <TimePicker ref={ref} isError={isError} disabled={isInputDisabled} className={className} {...props} />
    }

    const normalizedType = String(type || 'text').toLowerCase()
    const ProvidedIcon = ExplicitIcon || LeftIcon
    const shouldSkipIcon =
      hideIcon ||
      SKIP_ICON_TYPES.has(normalizedType) ||
      (!ProvidedIcon && hasManualLeftIconPadding(className))

    const hasExplicitHeight = /\bh-(?:\d+(?:\.\d+)?|full|auto)\b/.test(className || '')
    const baseClasses = cn(
      'flex min-h-10 w-full rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 dark:bg-[#111827] dark:text-slate-100 dark:placeholder:text-slate-500 shadow-xs',
      (!hasExplicitHeight || /\bh-10\b/.test(className || '')) && '!h-10',
      isError
        ? 'border-rose-400 bg-rose-50/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:border-rose-600 dark:focus:ring-rose-500/20'
        : 'border-[#b6f6d9] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-700/80 dark:focus:border-emerald-500',
      className,
      !shouldSkipIcon && '!pl-9'
    )

    if (shouldSkipIcon) {
      return <HeroInput type={type} ref={ref} disabled={isInputDisabled} aria-label={props['aria-label'] || props.placeholder || props.name || 'Input'} className={baseClasses} {...props} />
    }

    const IconComp =
      ProvidedIcon ||
      resolveFieldIcon({
        type: normalizedType,
        name: props.name,
        id: props.id,
        placeholder: props.placeholder,
        ariaLabel: props['aria-label'],
        tag: 'input',
      })

    const layoutClasses = extractWrapperLayoutClasses(className)

    return (
      <div className={cn('relative flex items-center', layoutClasses, wrapperClassName)}>
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute left-3 inset-y-0 z-10 flex items-center',
            isError ? 'text-rose-500' : 'text-[#159B68] dark:text-emerald-400',
            isInputDisabled && 'opacity-50'
          )}
        >
          <IconComp className="size-4 shrink-0" strokeWidth={2} />
        </span>
        <HeroInput type={type} ref={ref} disabled={isInputDisabled} aria-label={props['aria-label'] || props.placeholder || props.name || 'Input'} className={baseClasses} {...props} />
      </div>
    )
  }
)

Input.displayName = 'Input'

Input.propTypes = {
  className: PropTypes.string,
  type: PropTypes.string,
  isError: PropTypes.bool,
  hideIcon: PropTypes.bool,
}

export default Input

