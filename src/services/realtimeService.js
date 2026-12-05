import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import api from './api'

let echoInstance = null
let activeSignature = ''

if (typeof window !== 'undefined') {
  window.Pusher = Pusher
}

export function disconnectRealtime() {
  if (echoInstance) {
    try {
      echoInstance.disconnect()
    } catch {
      // ignore disconnect errors
    }
    echoInstance = null
    activeSignature = ''
  }
}

export async function initRealtime({ user, token, queryClient }) {
  if (!user?.id || !token) {
    disconnectRealtime()
    return null
  }

  try {
    const { data: cfg } = await api.get('/realtime/config')
    if (!cfg?.enabled || !cfg?.key) {
      disconnectRealtime()
      return null
    }

    const baseUrl = String(api.defaults.baseURL || '/api').replace(/\/+$/, '')
    const authEndpoint = `${baseUrl}/broadcasting/auth`
    const signature = `${user.id}:${user.unit_id || ''}:${cfg.key}:${cfg.ws_host}:${cfg.ws_port}:${token.slice(-12)}`

    if (echoInstance && activeSignature === signature) {
      return echoInstance
    }

    disconnectRealtime()

    const forceTLS = cfg.scheme === 'https'
    echoInstance = new Echo({
      broadcaster: 'reverb',
      key: cfg.key,
      wsHost: cfg.ws_host || window.location.hostname,
      wsPort: Number(cfg.ws_port || 8080),
      wssPort: Number(cfg.ws_port || 443),
      forceTLS,
      enabledTransports: forceTLS ? ['ws', 'wss'] : ['ws'],
      authEndpoint,
      auth: {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      },
    })

    const handleEvent = (event) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('simsit:realtime', { detail: event }))
      }
      if (queryClient) {
        queryClient.invalidateQueries()
      }
    }

    echoInstance.private(`user.${user.id}`).listen('.school.updated', handleEvent)
    if (user.unit_id) {
      echoInstance.private(`unit.${user.unit_id}`).listen('.school.updated', handleEvent)
    }

    activeSignature = signature
    return echoInstance
  } catch {
    // Non-blocking: jika Reverb belum aktif, aplikasi tetap berjalan normal
    return null
  }
}
