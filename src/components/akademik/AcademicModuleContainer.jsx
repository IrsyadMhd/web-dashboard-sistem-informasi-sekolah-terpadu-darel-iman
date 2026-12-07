import { HeroUiHeader } from "../ui/HeroUiHeader"
import React, { useMemo, useRef, useEffect } from 'react'
import { NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { GraduationCap, Sparkles } from 'lucide-react'
import AppBreadcrumb from '../app/AppBreadcrumb'
import PageContainer from '../app/PageContainer'

export default function AcademicModuleContainer({ title, description, tabs, hideHeader = false, tabsBelowKpi = false, breadcrumbItems = [], children }) {
 const location = useLocation()
 const [searchParams] = useSearchParams()
 const activeTab = searchParams.get('tab')
 const activeTabRef = useRef(null)

 const tabLinks = useMemo(() => tabs.map((tab) => {
 const params = new URLSearchParams(searchParams)
 params.set('tab', tab.key)
 return { ...tab, to: `${location.pathname}?${params.toString()}` }
 }), [location.pathname, searchParams, tabs])

 // Tab menu dibuat stabil (wrap) tanpa pergeseran horizontal kiri-kanan
 const renderNav = (extraActions = null) => (
 <nav
 aria-label={`Tab ${title}`}
 className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/50 p-3 shadow-xs dark:bg-[#13221f] flex flex-col gap-3 w-full"
 >
 <div className="w-full">
 <div
 role="tablist"
 className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 w-full"
 >
 {tabLinks.map((tab) => {
 const Icon = tab.icon
 const isSelected = activeTab === tab.key
 return (
 <NavLink
 key={tab.key}
 to={tab.to}
 ref={isSelected ? activeTabRef : null}
 role="tab"
 aria-selected={isSelected}
 className={`group relative flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 min-h-[48px] w-full transition-all duration-200 ${
 isSelected
 ? 'border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-600 dark:text-white shadow-sm'
 : 'border-emerald-200/80 bg-white hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-[#111827] dark:hover:bg-slate-800/80'
 }`}
 >
 {Icon && (
 <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-xs ${
 isSelected ? 'bg-white/20' : (tab.squircleStyle || 'bg-emerald-100 text-emerald-600')
 }`}>
 <Icon className="h-4 w-4" />
 </div>
 )}
 <div className="flex flex-col pr-0.5 min-w-0 flex-1 overflow-hidden">
 <span className={`text-xs font-extrabold tracking-tight truncate transition-colors ${
 isSelected ? 'text-white' : 'text-slate-700 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300'
 }`}>
 {tab.label}
 </span>
 {tab.description && (
 <span className={`text-[10px] font-medium leading-none mt-0.5 truncate ${
 isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
 }`}>
 {tab.description}
 </span>
 )}
 </div>
 </NavLink>
 )
 })}
 </div>
 </div>
 {extraActions && (
 <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-200/80 dark:border-emerald-800/60">
 {extraActions}
 </div>
 )}
 </nav>
 )

 const tabNavElement = renderNav()

 const containerVariants = {
 hidden: { opacity: 0 },
 visible: {
 opacity: 1,
 transition: { staggerChildren: 0.05, delayChildren: 0.02 },
 },
 }

 const itemVariants = {
 hidden: { opacity: 0, y: 10 },
 visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
 }

 return (
 <PageContainer maxW="7xl" className="pb-12">
 <motion.section initial="hidden" animate="visible" variants={containerVariants} className="space-y-6">
 {breadcrumbItems && breadcrumbItems.length > 0 && (
 <motion.div variants={itemVariants}>
 <AppBreadcrumb items={breadcrumbItems} />
 </motion.div>
 )}
      {!hideHeader && (
        <div className="mb-6">
          <HeroUiHeader
            title={title}
            subtitle={description}
            badge="Akademik & LMS"
            icon={GraduationCap}
          />
        </div>
      )}

 {!tabsBelowKpi && <motion.div variants={itemVariants}>{tabNavElement}</motion.div>}

 <motion.div variants={itemVariants} className="academic-module-content">
 {tabsBelowKpi && React.isValidElement(children)
 ? React.cloneElement(children, { tabNav: renderNav })
 : children}
 </motion.div>
 </motion.section>
 </PageContainer>
 )
}
