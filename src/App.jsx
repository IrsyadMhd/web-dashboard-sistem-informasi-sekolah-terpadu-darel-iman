import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import AppRouter from './routes'
import { ToastProvider } from './components/app'
import { ConnectionStatusBanner } from './components/common'
import { useAuthStore } from './stores/authStore'
import { disconnectRealtime, initRealtime } from './services/realtimeService'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes cache
      gcTime: 1000 * 60 * 15, // 15 minutes memory retention
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
})

function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth)
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  useEffect(() => {
    if (user?.id && token) {
      initRealtime({ user, token, queryClient })
    } else {
      disconnectRealtime()
    }
    return () => {
      disconnectRealtime()
    }
  }, [user?.id, user?.unit_id, token])

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConnectionStatusBanner />
        <AppRouter />
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
