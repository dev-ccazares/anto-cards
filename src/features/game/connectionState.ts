import type { ConnectionTone } from '../../components/ConnectionBadge'
import type { ClientStatus } from '../../services/connection/clientService'
import type { HostStatus } from '../../services/connection/hostService'

export interface ConnectionInfo {
  tone: ConnectionTone
  label: string
}

/** Maps the host transport status to the visual connection badge. */
export function hostConnectionInfo(status: HostStatus): ConnectionInfo {
  switch (status) {
    case 'online':
      return { tone: 'online', label: 'Sala en línea' }
    case 'connecting':
      return { tone: 'connecting', label: 'Conectando…' }
    case 'offline':
      return { tone: 'offline', label: 'Sin conexión' }
    case 'error':
      return { tone: 'error', label: 'Revisa la conexión' }
    default:
      return { tone: 'connecting', label: 'Preparando…' }
  }
}

/** Maps the guest transport status to the visual connection badge. */
export function clientConnectionInfo(status: ClientStatus): ConnectionInfo {
  switch (status) {
    case 'connected':
      return { tone: 'online', label: 'En la sala' }
    case 'connecting':
      return { tone: 'connecting', label: 'Conectando…' }
    case 'reconnecting':
      return { tone: 'connecting', label: 'Reconectando…' }
    case 'offline':
      return { tone: 'offline', label: 'Sin internet' }
    case 'rejected':
      return { tone: 'error', label: 'No se pudo entrar' }
    case 'closed':
      return { tone: 'closed', label: 'Sala cerrada' }
    default:
      return { tone: 'connecting', label: 'Conectando…' }
  }
}
