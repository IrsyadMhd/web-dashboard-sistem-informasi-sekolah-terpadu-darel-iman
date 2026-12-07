import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import api from '../../services/api'
import { useAuthStore } from '../../stores/authStore'
import {
  getUserRoleLevel,
  isParentRole,
  isStudentRole,
  ROLE_LEVELS,
} from '../../auth/portalResolver'
import PortalGateLockBanner from './PortalGateLockBanner'
import { isNisMissingGate, isPortalTabAllowed } from '../../utils/portalGate'

/**
 * Route guard for shared student spiritual modules (Al-Qur'an & Doa Dzikir Harian).
 * - Staff/Teachers and Parents bypass immediately (locking only applies to Student menus).
 * - Students are blocked when NIS is missing in SIPDEI, or when the module is locked in Pengaturan.
 */
export default function PortalGateRouteGuard({ children }) {
  const user = useAuthStore((state) => state.user)
  const location = useLocation()

  const roles = user?.roles || (user?.role ? [user.role] : [])
  const userLevel = getUserRoleLevel(roles)
  const portalGroup = user?.access_policy?.portal_group || user?.portal_group || null
  const isStaffOrTeacher = portalGroup
    ? !['parent', 'student', 'alumni'].includes(portalGroup)
    : userLevel <= ROLE_LEVELS.MUSYRIF
  const isPureStudent = portalGroup
    ? portalGroup === 'student'
    : (userLevel === ROLE_LEVELS.SISWA || (isStudentRole(roles) && !isStaffOrTeacher))

  const needsCheck = isPureStudent
  const [checking, setChecking] = useState(needsCheck)
  const [gate, setGate] = useState(null)

  const checkGate = () => {
    if (!needsCheck) {
      setChecking(false)
      return
    }
    setChecking(true)
    api
      .get('/portal/access-status')
      .then((res) => {
        setGate(res.data?.data || null)
      })
      .catch(() => {
        setGate(null)
      })
      .finally(() => {
        setChecking(false)
      })
  }

  useEffect(() => {
    checkGate()
  }, [needsCheck, location.pathname])

  if (!needsCheck) {
    return children
  }

  if (checking) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    )
  }

  const moduleKey = location.pathname.includes('master-doa') || location.pathname.includes('tahfizh/doa')
    ? 'doa'
    : 'quran'

  if (isNisMissingGate(gate) || !isPortalTabAllowed(moduleKey, gate)) {
    return (
      <div className="mx-auto max-w-4xl p-4 sm:p-6">
        <PortalGateLockBanner
          gate={gate}
          onRefresh={checkGate}
        />
      </div>
    )
  }

  return children
}
