import React from 'react'
import PropTypes from 'prop-types'
import HeroUiFilterSelect from './HeroUiFilterSelect'

/**
 * HeroUiModalSelect - Canonical HeroUI select for modals, forms, and cards.
 * Delegates rendering to HeroUiFilterSelect so popover lists always use createPortal
 * and never get clipped by parent overflow-hidden cards or dialogs.
 */
export default function HeroUiModalSelect({
  id = undefined,
  value,
  onChange,
  options = [],
  placeholder = 'Pilih...',
  label = null,
  required = false,
  helperText = '',
  icon = null,
  hideIcon = false,
  disabled = false,
  searchable = false,
  allowClear = false,
  ariaLabel = '',
  popoverWidth = 'w-full',
  className = '',
}) {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
        >
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      <HeroUiFilterSelect
        id={id}
        value={value}
        onChange={onChange}
        options={options}
        placeholder={placeholder}
        label={typeof label === 'string' ? label : placeholder}
        icon={icon}
        hideIcon={hideIcon}
        disabled={disabled}
        searchable={searchable}
        allowClear={allowClear}
        ariaLabel={ariaLabel || (typeof label === 'string' ? label : placeholder)}
        popoverWidth={popoverWidth}
        widthClass="w-full"
      />

      {helperText && (
        <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  )
}

HeroUiModalSelect.propTypes = {
  id: PropTypes.string,
  value: PropTypes.any,
  onChange: PropTypes.func.isRequired,
  options: PropTypes.array,
  placeholder: PropTypes.string,
  label: PropTypes.node,
  required: PropTypes.bool,
  helperText: PropTypes.node,
  icon: PropTypes.elementType,
  hideIcon: PropTypes.bool,
  disabled: PropTypes.bool,
  searchable: PropTypes.bool,
  allowClear: PropTypes.bool,
  ariaLabel: PropTypes.string,
  popoverWidth: PropTypes.string,
  className: PropTypes.string,
}

