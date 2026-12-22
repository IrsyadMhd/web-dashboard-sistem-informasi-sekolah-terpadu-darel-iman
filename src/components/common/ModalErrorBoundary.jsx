import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export class ModalErrorBoundary extends Component {
 constructor(props) {
 super(props)
 this.state = { hasError: false, error: null }
 }

 static getDerivedStateFromError(error) {
 return { hasError: true, error }
 }

 componentDidCatch(error, errorInfo) {
 console.error('Modal Error Caught by ModalErrorBoundary:', error, errorInfo)
 }

 handleRetry = () => {
 this.setState({ hasError: false, error: null })
 }

 handleClose = () => {
 this.setState({ hasError: false, error: null })
 this.props.onClose?.()
 }

 render() {
 if (this.state.hasError) {
 return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md">
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border-2 border-rose-300 dark:border-rose-800/80 dark:bg-[#1B2433] text-center">
            <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 via-rose-600 to-red-700" />
            <div className="p-6 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2FBF7] text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/60">
                <AlertTriangle className="h-6 w-6 stroke-[2]" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Data detail tidak dapat dimuat
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {this.state.error?.message || 'Terjadi kesalahan saat merender detail data KPI.'}
                </p>
              </div>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={this.handleRetry}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black hover:bg-emerald-700 transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Coba Lagi
                </button>
                {this.props.onClose && (
                  <button
                    type="button"
                    onClick={this.handleClose}
                    className="px-4 py-2 rounded-xl bg-slate-200 text-slate-700 text-xs font-black hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition cursor-pointer"
                  >
                    Tutup
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
 )
 }

 return this.props.children
 }
}

ModalErrorBoundary.propTypes = {
 children: PropTypes.node.isRequired,
 onClose: PropTypes.func,
}

export default ModalErrorBoundary
