import { useEffect } from 'react'
import { clientService } from '../services/connection/clientService'
import { getRoomBinding, saveRoomBinding } from '../services/storage/identity'
import { useAppStore } from '../stores/appStore'
import { useGameStore } from '../stores/gameStore'
import { useToastStore } from '../stores/toastStore'

/**
 * Bridges the guest connection singleton with the React store. Reconnecting
 * uses the same player ID and token, so the host restores the seat and score.
 */
export function useGuestConnection(active: boolean): void {
  const roomId = useGameStore((state) => state.roomId)

  useEffect(() => {
    if (!active || !roomId) return
    const binding = getRoomBinding()
    if (!binding || binding.roomId !== roomId) {
      useAppStore.getState().setScreen('join')
      return
    }

    const unsubscribe = clientService.on((event) => {
      const store = useGameStore.getState()
      switch (event.type) {
        case 'status':
          store.setStatus(event.status, event.status === 'connected' ? null : undefined)
          break
        case 'welcome': {
          store.setHostName(event.hostName)
          store.setSnapshot(event.snapshot)
          store.setStatus('connected', null)
          const current = getRoomBinding()
          if (current && current.roomId === roomId && current.name !== event.you.name) {
            saveRoomBinding({ ...current, name: event.you.name })
          }
          break
        }
        case 'state':
          store.setSnapshot(event.snapshot)
          break
        case 'rejected':
          store.setStatus('rejected', event.message)
          store.setError(event.message)
          break
        case 'closed':
          store.setStatus('closed', event.reason)
          store.setError(event.reason)
          break
        case 'error':
          store.setError(event.message)
          if (event.code !== 'room_unavailable') {
            useToastStore.getState().showToast(event.message)
          }
          break
        default:
          break
      }
    })

    clientService.start({
      roomId,
      playerId: binding.playerId,
      token: binding.token,
      name: binding.name,
    })
    clientService.checkNow()

    return () => {
      unsubscribe()
      setTimeout(() => {
        if (useAppStore.getState().screen !== 'guest') clientService.stop()
      }, 350)
    }
  }, [active, roomId])
}
