import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
	LayoutDashboard,
	FileSpreadsheet,
	CalendarDays,
	FileCode2,
	BookmarkPlus,
	UserCheck,
	ShieldCheck,
} from 'lucide-react'

import { useAuthStore } from '../../stores/authStore'
import { StandardSubTabs } from '../app/StandardSubTabs'

export function MutabaahSubNav() {
	const { pathname } = useLocation()
	const navigate = useNavigate()
	const user = useAuthStore((state) => state.user)
	const roles = (user?.roles || []).map((r) => (typeof r === 'string' ? r : r?.name || ''))
	const permissions = Array.isArray(user?.permissions) ? user.permissions : []

	const isFoundationOrDivisiOnly =
		roles.some((r) => /yayasan|divisi|kepala\s*bidang/i.test(r)) &&
		!roles.some((r) => /super\s*admin|^admin$|admin\s*unit|kepala\s*sekolah|kepsek|tata\s*usaha|\btu\b|operator/i.test(r))

	const canManageMasterMutabaah =
		!isFoundationOrDivisiOnly &&
		(roles.some((r) => /super\s*admin|admin|kepala\s*sekolah|kepsek|tata\s*usaha|\btu\b|operator/i.test(r)) ||
			permissions.some((p) =>
				[
					'mutabaah.agenda.create',
					'mutabaah.agenda.manage',
					'mutabaah.template.create',
					'mutabaah.template.manage',
					'mutabaah.supervisor.manage',
					'mutabaah.create',
					'sistem.master_data',
				].includes(p)
			))

	const navItems = [
		{
			id: '/dashboard/mutabaah',
			label: 'Dashboard',
			icon: LayoutDashboard,
			end: true,
		},
		{
			id: '/dashboard/mutabaah/rekap',
			label: 'Rekap',
			icon: FileSpreadsheet,
		},
		...(canManageMasterMutabaah
			? [
					{
						id: '/dashboard/mutabaah/rincian-agenda',
						label: 'Item Agenda',
						icon: CalendarDays,
					},
					{
						id: '/dashboard/mutabaah/template-agenda',
						label: 'Template Agenda',
						icon: FileCode2,
					},
					{
						id: '/dashboard/mutabaah/assign-template',
						label: 'Assign Template',
						icon: BookmarkPlus,
					},
					{
						id: '/dashboard/mutabaah/assign-pembimbing',
						label: 'Assign Pembimbing',
						icon: UserCheck,
					},
			  ]
			: []),
		{
			id: '/dashboard/mutabaah/monitoring-orang-tua',
			label: 'Monitoring Ortu',
			icon: ShieldCheck,
		},
	]

	const activeItem = navItems.find((item) =>
		item.end ? pathname === item.id : pathname === item.id || pathname.startsWith(`${item.id}/`)
	) || navItems[0]

	return (
		<nav className="mb-5" aria-label="Navigasi Kontekstual Mutaba'ah">
			<StandardSubTabs
				tabs={navItems}
				activeTab={activeItem.id}
				onChange={(path) => navigate(path)}
				className="w-full sm:w-auto"
			/>
		</nav>
	)
}

export default MutabaahSubNav
