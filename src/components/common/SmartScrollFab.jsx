import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUp } from 'lucide-react'

/**
 * SmartScrollFab (Option A - Smart Floating Scroll Navigator)
 * ─────────────────────────────────────────────────────────────────────────────
 * Tombol melayang cerdas HeroUI Emerald Squircle yang mendeteksi posisi scroll:
 * - Posisi atas (scrollY <= threshold): Ikon panah bawah (scroll ke tabel data target).
 * - Posisi bawah (scrollY > threshold): Otomatis bertransformasi menjadi panah atas (scroll ke puncak).
 * ─────────────────────────────────────────────────────────────────────────────
 */
export default function SmartScrollFab({
    targetId = 'tabel-utama',
    threshold = 350,
    downTooltip = 'Langsung ke Tabel Data',
    upTooltip = 'Kembali ke Paling Atas',
    className = 'fixed right-3 bottom-44 sm:right-6 sm:bottom-40 z-40 print:hidden group',
    isGlobal = false,
}) {
    const [isScrolledDown, setIsScrolledDown] = useState(false)
    const [hasPageFab, setHasPageFab] = useState(false)

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolledDown(window.scrollY > threshold)
        }
        window.addEventListener('scroll', handleScroll, { passive: true })
        return () => window.removeEventListener('scroll', handleScroll)
    }, [threshold])

    useEffect(() => {
        if (!isGlobal || typeof document === 'undefined') return undefined
        const checkPageFab = () => {
            setHasPageFab(Boolean(document.querySelector('[data-scroll-fab="page"]')))
        }
        checkPageFab()
        const observer = new MutationObserver(checkPageFab)
        observer.observe(document.body, { childList: true, subtree: true })
        return () => observer.disconnect()
    }, [isGlobal])

    if (isGlobal && hasPageFab) {
        return null
    }

    const handleQuickScroll = () => {
        if (isScrolledDown) {
            window.scrollTo({ top: 0, behavior: 'smooth' })
        } else {
            const el = document.getElementById(targetId) || (isGlobal ? document.querySelector('.app-data-table, table') : null)
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'start' })
            } else {
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
            }
        }
    }

    const currentTooltip = isScrolledDown ? upTooltip : downTooltip

    return (
        <div className={className} data-scroll-fab={isGlobal ? 'global' : 'page'}>
            {/* Floating Tooltip */}
            <div className="pointer-events-none absolute right-full top-1/2 -translate-y-1/2 mr-3 opacity-0 group-hover:opacity-100 transition-all duration-200 ease-out whitespace-nowrap rounded-xl bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md px-3 py-1.5 text-xs font-extrabold text-white shadow-xl border border-slate-700/60 dark:border-emerald-600/80">
                <div className="absolute left-full top-1/2 -translate-y-1/2 border-4 border-transparent border-l-slate-900/95 dark:border-l-slate-800/95" />
                <span>{currentTooltip}</span>
            </div>

            {/* Squircle Action Button (Solid Emerald - always visible icon) */}
            <button
                type="button"
                onClick={handleQuickScroll}
                aria-label={currentTooltip}
                className="flex size-10 sm:size-12 items-center justify-center rounded-xl bg-[#059669] hover:bg-[#047857] text-white border-2 border-emerald-400/90 shadow-lg shadow-[#059669]/35 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none focus:ring-4 focus:ring-emerald-500/30"
            >
                {isScrolledDown ? (
                    <ArrowUp className="size-4.5 sm:size-5 text-white transition-transform duration-200" strokeWidth={2.5} />
                ) : (
                    <ArrowDown className="size-4.5 sm:size-5 text-white transition-transform duration-200" strokeWidth={2.5} />
                )}
            </button>
        </div>
    )
}
