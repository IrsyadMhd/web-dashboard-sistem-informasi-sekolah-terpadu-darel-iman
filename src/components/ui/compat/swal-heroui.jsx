import React from 'react'
import CustomSelect from '@/components/ui/CustomSelect'
import { createRoot } from 'react-dom/client'
import { Modal as HeroModal } from '@heroui/react'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { globalToast as toast } from '../../app/ToastProvider'
import { Button } from '../button'
import { IconInput } from '@/components/ui/IconField'

/**
 * HeroUI Canonical SweetAlert2 Compatibility Bridge
 * Provides full SweetAlert2 interface compatibility using standard HeroUI components.
 */

let validationMessageSetter = null
let loadingStateSetter = null
let activeLoadingState = false
let activeRoot = null

export const Swal = {
 DismissReason: {
 cancel: 'cancel',
 backdrop: 'backdrop',
 close: 'close',
 esc: 'esc',
 timer: 'timer',
 },

 isVisible: () => {
 return Boolean(document.getElementById('heroui-swal-container'))
 },

 isLoading: () => {
 return activeLoadingState
 },

 showLoading: () => {
 activeLoadingState = true
 if (loadingStateSetter) {
 loadingStateSetter(true)
 }
 },

 hideLoading: () => {
 activeLoadingState = false
 if (loadingStateSetter) {
 loadingStateSetter(false)
 }
 },

 showValidationMessage: (msg) => {
 if (validationMessageSetter) {
 validationMessageSetter(msg)
 }
 },

 resetValidationMessage: () => {
 if (validationMessageSetter) {
 validationMessageSetter('')
 }
 },

 getConfirmButton: () => {
 return document.querySelector('#heroui-swal-container button[data-action="confirm"]')
 },

 getCancelButton: () => {
 return document.querySelector('#heroui-swal-container button[data-action="cancel"]')
 },

 close: () => {
 if (activeRoot) {
 try {
 activeRoot.unmount()
 } catch {
 // Ignore
 }
 activeRoot = null
 }
 const container = document.getElementById('heroui-swal-container')
 if (container) {
 container.remove()
 }
 validationMessageSetter = null
 loadingStateSetter = null
 activeLoadingState = false
 },

 fire: (...args) => {
 let options = {}

 if (args.length === 1 && typeof args[0] === 'object') {
 options = args[0] || {}
 } else if (args.length >= 1) {
 options = {
 title: args[0] || '',
 text: args[1] || '',
 icon: args[2] || 'info',
 }
 }

 const {
 title = '',
 text = '',
 html = null,
 icon = 'info',
 toast: isToast = false,
 showCancelButton = false,
 confirmButtonText = showCancelButton ? 'Ya, Lanjutkan' : 'OK',
 cancelButtonText = 'Batal',
 isDestructive = false,
 input = null,
 inputPlaceholder = '',
 inputOptions = {},
 inputValue: initialInputValue = '',
 preConfirm = null,
 didOpen = null,
 allowOutsideClick = true,
 } = options

 if (isToast) {
 const displayTitle = title ? String(title) : ''
 const displayText = text ? String(text) : (html ? String(html).replace(/<[^>]*>?/gm, '') : '')

 if (icon === 'success') {
 toast.success(displayTitle || 'Berhasil', { description: displayText || undefined })
 } else if (icon === 'error') {
 toast.error(displayTitle || 'Terjadi Kesalahan', { description: displayText || undefined })
 } else if (icon === 'warning') {
 toast.warning(displayTitle || 'Peringatan', { description: displayText || undefined })
 } else {
 toast.info(displayTitle || 'Informasi', { description: displayText || undefined })
 }

 return Promise.resolve({
 isConfirmed: true,
 isDenied: false,
 isDismissed: false,
 value: true,
 })
 }

 return new Promise((resolve) => {
 let hostEl = document.getElementById('heroui-swal-container')
 if (!hostEl) {
 hostEl = document.createElement('div')
 hostEl.id = 'heroui-swal-container'
 document.body.appendChild(hostEl)
 }

 const root = createRoot(hostEl)
 activeRoot = root

 const cleanup = () => {
 try {
 root.unmount()
 } catch {
 // Ignore
 }
 if (hostEl && hostEl.parentNode) {
 hostEl.parentNode.removeChild(hostEl)
 }
 activeRoot = null
 validationMessageSetter = null
 loadingStateSetter = null
 activeLoadingState = false
 }

 function DialogWrapper() {
 const [inputValue, setInputValue] = React.useState(() => {
 if (initialInputValue !== undefined && initialInputValue !== '') {
 return String(initialInputValue)
 }
 if (input === 'select' && inputOptions && Object.keys(inputOptions).length > 0) {
 return Object.keys(inputOptions)[0]
 }
 return ''
 })
 const [validationMsg, setValidationMsg] = React.useState('')
 const [isSubmitting, setIsSubmitting] = React.useState(activeLoadingState)

 React.useEffect(() => {
 validationMessageSetter = setValidationMsg
 loadingStateSetter = setIsSubmitting
 if (typeof didOpen === 'function') {
 try {
 didOpen(hostEl)
 } catch (err) {
 console.warn('[Swal.didOpen error]', err)
 }
 }
 return () => {
 validationMessageSetter = null
 loadingStateSetter = null
 }
 }, [])

 const handleConfirm = async () => {
 setIsSubmitting(true)
 setValidationMsg('')

 try {
 let resultVal = input
 ? (inputValue || (input === 'select' && inputOptions ? Object.keys(inputOptions)[0] : ''))
 : true
 if (preConfirm) {
 const res = await preConfirm(resultVal)
 if (res === false) {
 setIsSubmitting(false)
 return
 }
 if (res !== undefined) {
 resultVal = res
 }
 }

 cleanup()
 resolve({
 isConfirmed: true,
 isDenied: false,
 isDismissed: false,
 value: resultVal,
 })
 } catch (err) {
 setValidationMsg(err?.message || 'Validasi gagal.')
 setIsSubmitting(false)
 }
 }

 const handleCancel = () => {
 cleanup()
 resolve({
 isConfirmed: false,
 isDenied: false,
 isDismissed: true,
 dismiss: Swal.DismissReason.cancel,
 })
 }

 const handleBackdropClose = () => {
 if (!allowOutsideClick) return
 cleanup()
 resolve({
 isConfirmed: false,
 isDenied: false,
 isDismissed: true,
 dismiss: Swal.DismissReason.backdrop,
 })
 }

 const isDanger = isDestructive || icon === 'error' || (confirmButtonText && /hapus|delete|keluar|reset/i.test(confirmButtonText))
 const isWarning = !isDanger && icon === 'warning'
 const isSuccess = !isDanger && !isWarning && icon === 'success'

 const accentBarClass = isDanger
   ? 'from-rose-500 via-rose-600 to-red-700'
   : isWarning
     ? 'from-amber-400 via-amber-500 to-orange-600'
     : 'from-emerald-500 via-teal-400 to-emerald-600'

 const headerGradientClass = isDanger
   ? 'from-rose-600 via-rose-600 to-red-700'
   : isWarning
     ? 'from-amber-500 via-amber-600 to-orange-600'
     : 'from-emerald-600 via-teal-600 to-emerald-700'

 const containerBorderClass = isDanger
   ? 'border-rose-300 dark:border-rose-700/80 shadow-rose-950/20'
   : isWarning
     ? 'border-amber-300 dark:border-amber-700/80 shadow-amber-950/20'
     : 'border-emerald-300 dark:border-emerald-700/80 shadow-emerald-950/20'

 const confirmBtnClass = isDanger
   ? 'h-9.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs border-2 border-rose-600 shadow-md shadow-rose-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-60'
   : isWarning
     ? 'h-9.5 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs border-2 border-amber-600 shadow-md shadow-amber-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-60'
     : 'h-9.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs border-2 border-emerald-600 shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-60'

 const HeaderIcon = isDanger ? XCircle : isWarning ? AlertTriangle : isSuccess ? CheckCircle2 : Info

 return (
 <HeroModal
 isOpen={true}
 onOpenChange={(open) => {
 if (!open) handleBackdropClose()
 }}
 >
 <HeroModal.Backdrop className="bg-slate-950/70 backdrop-blur-md fixed inset-0 z-[100] flex items-center justify-center p-4">
 <HeroModal.Container className="w-full flex items-center justify-center min-h-full">
 <HeroModal.Dialog className={`relative w-full max-w-md overflow-hidden rounded-3xl border-2 ${containerBorderClass} bg-white dark:bg-[#1B2433] shadow-2xl text-slate-800 dark:text-slate-100 p-0`}>
 <div className={`h-1.5 w-full bg-gradient-to-r ${accentBarClass} shrink-0`} />

 <div className={`bg-gradient-to-r ${headerGradientClass} px-5 py-4 text-white flex items-center justify-between gap-3`}>
 <div className="flex items-center gap-3 min-w-0">
 <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-sm">
 <HeaderIcon className="h-5 w-5" />
 </div>
 <h3 className="text-base font-black text-white leading-snug truncate">
 {title || (showCancelButton ? 'Konfirmasi Tindakan' : 'Informasi')}
 </h3>
 </div>
 <button
 type="button"
 onClick={handleCancel}
 aria-label="Tutup dialog"
 className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/20 hover:bg-rose-500 text-white border border-white/25 shadow-xs active:scale-95 transition-all cursor-pointer"
 >
 <X className="h-4 w-4" />
 </button>
 </div>

 <div className="p-5 space-y-4">
 {(text || html) && (
 <div className="text-sm font-medium text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
 {text || String(html || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n').replace(/<[^>]+>/g, '').trim()}
 </div>
 )}

 {input === 'select' && (
 <div className="space-y-2">
 <CustomSelect
 autoFocus
 value={inputValue}
 onChange={(e) => setInputValue(e.target.value)}
 className="w-full h-10 px-3.5 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer"
 >
 {Object.entries(inputOptions || {}).map(([val, label]) => (
 <option key={val} value={val}>
 {label}
 </option>
 ))}
 </CustomSelect>
 </div>
 )}

 {input === 'password' && (
 <div className="space-y-2">
 <IconInput
 type="password"
 autoFocus
 value={inputValue}
 placeholder={inputPlaceholder}
 onChange={(e) => setInputValue(e.target.value)}
 className="w-full h-10 px-3 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
 />
 </div>
 )}

 {input === 'text' && (
 <div className="space-y-2">
 <IconInput
 type="text"
 autoFocus
 value={inputValue}
 placeholder={inputPlaceholder}
 onChange={(e) => setInputValue(e.target.value)}
 className="w-full h-10 px-3 rounded-xl border-2 border-[#b6f6d9] dark:border-emerald-700/80 bg-white dark:bg-slate-900 text-xs font-bold focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
 />
 </div>
 )}

 {validationMsg && (
 <p className="text-xs font-semibold text-rose-500">{validationMsg}</p>
 )}
 </div>

 <div className="flex items-center justify-end gap-2.5 bg-slate-100/90 dark:bg-slate-900/80 border-t border-emerald-200/80 dark:border-emerald-800/60 px-5 py-3.5">
 {showCancelButton && (
 <button
 type="button"
 data-action="cancel"
 disabled={isSubmitting}
 onClick={handleCancel}
 className="h-9.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-black text-xs border border-slate-300 dark:border-slate-700 active:scale-95 transition-all cursor-pointer disabled:opacity-60"
 >
 {cancelButtonText}
 </button>
 )}
 <button
 type="button"
 data-action="confirm"
 disabled={isSubmitting}
 onClick={handleConfirm}
 className={confirmBtnClass}
 >
 {confirmButtonText}
 </button>
 </div>
 </HeroModal.Dialog>
 </HeroModal.Container>
 </HeroModal.Backdrop>
 </HeroModal>
 )
 }

 root.render(<DialogWrapper />)
 })
 },
}

export default Swal
