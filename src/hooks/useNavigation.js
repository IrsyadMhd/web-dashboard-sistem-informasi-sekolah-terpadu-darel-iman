import { useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Database,
  BookOpen,
  FileText,
  Settings,
  Sparkles,
  CalendarCheck,
  BookHeart,
  BookMarked,
  Users,
  Building2,
  CalendarDays,
  CalendarClock,
  ShieldCheck,
  CreditCard,
  Layers,
  Calendar,
  User,
  Briefcase,
  GraduationCap,
  Activity,
  Compass,
  UserCheck,
  Heart,
  Clock,
  CheckSquare,
  Info,
  Home,
  Target,
  FileSpreadsheet,
  FileQuestion,
  Award,
  BookOpenCheck,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  Megaphone,
  MessageCircle,
  Receipt,
  UserRound,
  Tag,
  ClipboardCheck,
  Sliders,
  Menu,
  DoorOpen,
  Laptop,
  Wallet,
  Bell,
  BarChart3,
  PieChart,
  TrendingUp,
  School,
  Book,
  Folder,
  Mail,
  Phone,
  MapPin,
  Key,
  Lock,
  List,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { navigationService } from '../services/navigationService'
import { useAuthStore } from '../stores/authStore'

const ICON_MAP = {
  LayoutDashboard,
  Database,
  BookOpen,
  FileText,
  Settings,
  Sparkles,
  CalendarCheck,
  BookHeart,
  BookMarked,
  Users,
  Building2,
  CalendarDays,
  CalendarClock,
  ShieldCheck,
  CreditCard,
  Layers,
  Calendar,
  User,
  Briefcase,
  GraduationCap,
  Activity,
  Compass,
  UserCheck,
  Heart,
  Clock,
  CheckSquare,
  Info,
  Home,
  Target,
  FileSpreadsheet,
  FileQuestion,
  Award,
  BookOpenCheck,
  ClipboardList,
  FileCheck2,
  HeartHandshake,
  Megaphone,
  MessageCircle,
  Receipt,
  UserRound,
  Tag,
  ClipboardCheck,
  Sliders,
  Menu,
  DoorOpen,
  Laptop,
  Wallet,
  Bell,
  BarChart3,
  PieChart,
  TrendingUp,
  School,
  Book,
  Folder,
  Mail,
  Phone,
  MapPin,
  Key,
  Lock,
  List,
  CheckCircle2,
  AlertCircle,
}

const NORMALIZED_ICON_MAP = Object.fromEntries(
  Object.entries(ICON_MAP).map(([k, v]) => [k.toLowerCase(), v])
)

/**
 * Helper untuk me-resolve komponen Lucide Icon berdasarkan string icon name dari database
 * atau komponen Icon langsung. Jika nama icon tidak ditemukan, fallback ke Layers.
 *
 * @param {string|import('react').ComponentType} iconName
 * @returns {import('react').ComponentType}
 */
export function resolveSidebarIcon(iconName) {
  if (!iconName) return Layers
  // Jika sudah merupakan komponen React (function atau object forwardRef dari lucide-react)
  if (typeof iconName === 'function' || (typeof iconName === 'object' && iconName !== null)) {
    return iconName
  }
  // Cek pada ICON_MAP terlebih dahulu (exact & normalized case-insensitive tanpa dash)
  if (ICON_MAP[iconName]) {
    return ICON_MAP[iconName]
  }
  if (typeof iconName === 'string') {
    const normalized = iconName.replace(/[-_\s]+/g, '').toLowerCase()
    if (NORMALIZED_ICON_MAP[normalized]) return NORMALIZED_ICON_MAP[normalized]
  }
  return Layers
}

/**
 * Hook TanStack React Query untuk memuat data dynamic navigation modules.
 * Menggunakan platform 'web' secara eksplisit.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{ user: object, modules: Array }>}
 */
export function useNavigationModules() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: ['navigation-modules', 'web', user?.id || 'guest'],
    queryFn: () => navigationService.getModules('web'),
    enabled: Boolean(isAuthenticated && token),
    staleTime: 5 * 60 * 1000, // 5 menit
    retry: 1,
  })
}

export default useNavigationModules
