import React, { useMemo } from 'react'
import { ListFilter } from 'lucide-react'
import { Pagination } from '../ui/pagination'
import HeroUiFilterSelect from '../ui/HeroUiFilterSelect'

export const STANDARD_PER_PAGE_OPTIONS = [10, 20, 50, 100, 'all']

/**
 * AppPagination - canonical pagination dengan selector jumlah data seragam (10, 20, 50, 100, Semua).
 * Menerima meta Laravel `{ current_page, last_page, total, per_page, from, to }`
 * atau prop manual.
 */
export default function AppPagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems = 0,
  itemsPerPage = 10,
  onItemsPerPageChange,
  onPerPageChange,
  perPageOptions = STANDARD_PER_PAGE_OPTIONS,
  allowShowAll = true,
  sideLayout = 'full',
  variant = 'default',
  meta,
}) {
  const handlePerPageChange = onItemsPerPageChange || onPerPageChange
  const isShowAll = String(itemsPerPage).toLowerCase() === 'all' || Number(itemsPerPage) >= 9999
  const resolvedTotalItems = meta?.total ?? totalItems ?? 0
  const resolvedPerPage = isShowAll
    ? Math.max(1, resolvedTotalItems)
    : Number(meta?.per_page ?? itemsPerPage ?? 10) || 10
  const resolvedCurrent = isShowAll ? 1 : (meta?.current_page ?? currentPage ?? 1)
  const resolvedTotal = isShowAll
    ? 1
    : (meta?.last_page ?? totalPages ?? Math.max(1, Math.ceil(resolvedTotalItems / resolvedPerPage)))

  const selectOptions = useMemo(() => {
    const rawOpts = Array.isArray(perPageOptions) && perPageOptions.length > 0
      ? [...perPageOptions]
      : [...STANDARD_PER_PAGE_OPTIONS]
    if (!isShowAll && resolvedPerPage > 0 && !rawOpts.some((opt) => String(opt) === String(resolvedPerPage))) {
      const hasAll = rawOpts.some((opt) => String(opt).toLowerCase() === 'all')
      const numericOpts = rawOpts.filter((opt) => String(opt).toLowerCase() !== 'all')
      numericOpts.push(resolvedPerPage)
      numericOpts.sort((a, b) => Number(a) - Number(b))
      rawOpts.splice(0, rawOpts.length, ...numericOpts, ...(hasAll ? ['all'] : []))
    }
    return rawOpts
      .filter((opt) => allowShowAll || String(opt).toLowerCase() !== 'all')
      .map((opt) => {
        const isAll = String(opt).toLowerCase() === 'all'
        return {
          value: isAll ? 'all' : String(opt),
          label: isAll ? 'Semua' : `${opt} Data`,
        }
      })
  }, [perPageOptions, allowShowAll, isShowAll, resolvedPerPage])

  if (resolvedTotalItems === 0) return null

  const startItem = isShowAll ? 1 : (resolvedCurrent - 1) * resolvedPerPage + 1
  const endItem = isShowAll ? resolvedTotalItems : Math.min(resolvedCurrent * resolvedPerPage, resolvedTotalItems)

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <div className="flex flex-wrap items-center gap-3">
        {typeof handlePerPageChange === 'function' && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Tampilkan
            </span>
            <HeroUiFilterSelect
              value={isShowAll ? 'all' : String(resolvedPerPage)}
              onChange={(val) => {
                const nextVal = val === 'all' ? 'all' : Number(val)
                handlePerPageChange(nextVal)
              }}
              options={selectOptions}
              icon={ListFilter}
              ariaLabel="Jumlah data per halaman"
              className="w-[126px]"
              placement="top-start"
            />
          </div>
        )}
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
          Menampilkan{' '}
          <span className="font-extrabold text-slate-800 dark:text-white tabular-nums">{startItem}</span> -{' '}
          <span className="font-extrabold text-slate-800 dark:text-white tabular-nums">{endItem}</span> dari{' '}
          <span className="font-extrabold text-slate-800 dark:text-white tabular-nums">{resolvedTotalItems}</span> data
        </p>
      </div>

      {resolvedTotal > 1 && (
        <Pagination
          currentPage={resolvedCurrent}
          totalPages={resolvedTotal}
          sideLayout={sideLayout}
          variant={variant}
          onPageChange={onPageChange}
        />
      )}
    </div>
  )
}

