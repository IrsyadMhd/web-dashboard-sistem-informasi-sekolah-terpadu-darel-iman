import React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../lib/utils'
import {
  resolveFieldIcon,
  hasManualLeftIconPadding,
  extractWrapperLayoutClasses,
} from '../../utils/fieldIconResolver'

const SKIP_ICON_TYPES = new Set(['hidden', 'checkbox', 'radio', 'range', 'color', 'button', 'submit', 'reset'])

/**
 * IconInput — Drop-in forwardRef replacement for native <input> that automatically
 * attaches a contextual 16px Lucide icon on the left side in brand soft-green (#159B68)
 * without breaking React Hook Form register(), refs, validation, or existing custom icons.
 */
export const IconInput = React.forwardRef(function IconInput(
  { icon: ExplicitIcon, hideIcon = false, className = '', type = 'text', wrapperClassName = '', ...props },
  ref
) {
  const normalizedType = String(type || 'text').toLowerCase()
  const shouldSkip =
    hideIcon ||
    SKIP_ICON_TYPES.has(normalizedType) ||
    (!ExplicitIcon && normalizedType === 'number' && /\btext-center\b/.test(className)) ||
    (!ExplicitIcon && hasManualLeftIconPadding(className))

  if (shouldSkip) {
    return <input ref={ref} type={type} className={className} {...props} />
  }

  const IconComp =
    ExplicitIcon ||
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
        className="pointer-events-none absolute left-3 inset-y-0 flex items-center text-[#159B68] dark:text-emerald-400"
      >
        <IconComp className="size-4 shrink-0" strokeWidth={2} />
      </span>
      <input
        ref={ref}
        type={type}
        className={cn(className, '!pl-9', !/\bw-/.test(className) && 'w-full')}
        {...props}
      />
    </div>
  )
})

/**
 * IconTextarea — Drop-in forwardRef replacement for native <textarea> with contextual
 * top-left aligned 16px Lucide icon in brand soft-green (#159B68).
 */
export const IconTextarea = React.forwardRef(function IconTextarea(
  { icon: ExplicitIcon, hideIcon = false, className = '', wrapperClassName = '', ...props },
  ref
) {
  const shouldSkip = hideIcon || (!ExplicitIcon && hasManualLeftIconPadding(className))
  if (shouldSkip) {
    return <textarea ref={ref} className={className} {...props} />
  }

  const IconComp =
    ExplicitIcon ||
    resolveFieldIcon({
      name: props.name,
      id: props.id,
      placeholder: props.placeholder,
      ariaLabel: props['aria-label'],
      tag: 'textarea',
    })

  const layoutClasses = extractWrapperLayoutClasses(className)

  return (
    <div className={cn('relative', layoutClasses, wrapperClassName)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-3 flex items-center text-[#159B68] dark:text-emerald-400"
      >
        <IconComp className="size-4 shrink-0" strokeWidth={2} />
      </span>
      <textarea
        ref={ref}
        className={cn(className, '!pl-9', !/\bw-/.test(className) && 'w-full')}
        {...props}
      />
    </div>
  )
})

/**
 * IconSelect — Drop-in forwardRef replacement for native <select> with contextual
 * left 16px Lucide icon + right ChevronDown indicator.
 */
export const IconSelect = React.forwardRef(function IconSelect(
  { icon: ExplicitIcon, hideIcon = false, className = '', wrapperClassName = '', children, ...props },
  ref
) {
  const shouldSkip = hideIcon || (!ExplicitIcon && hasManualLeftIconPadding(className))
  if (shouldSkip) {
    return (
      <select ref={ref} className={className} {...props}>
        {children}
      </select>
    )
  }

  const IconComp =
    ExplicitIcon ||
    resolveFieldIcon({
      name: props.name,
      id: props.id,
      placeholder: props.placeholder,
      ariaLabel: props['aria-label'],
      tag: 'select',
    })

  const layoutClasses = extractWrapperLayoutClasses(className)

  return (
    <div className={cn('relative flex items-center', layoutClasses, wrapperClassName)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 inset-y-0 flex items-center text-[#159B68] dark:text-emerald-400"
      >
        <IconComp className="size-4 shrink-0" strokeWidth={2} />
      </span>
      <select
        ref={ref}
        className={cn(className, '!pl-9 !pr-8 appearance-none', !/\bw-/.test(className) && 'w-full')}
        {...props}
      >
        {children}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 inset-y-0 flex items-center text-[#159B68] dark:text-emerald-400"
      >
        <ChevronDown className="size-4 shrink-0" strokeWidth={2} />
      </span>
    </div>
  )
})

export default IconInput

