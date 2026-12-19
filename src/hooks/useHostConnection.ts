import { useEffect } from 'react'
import { hostService } from '../services/connection/hostService'
import { useAppStore } from '../stores/appStore'
import { useGameStore } from '../stores/gameStore'
import { useToastStore } from '../stores/toastStore'

/**
 * Connects the host screen to the framework-independent host service. The
 * service is a singleton, so StrictMode renders cannot create duplicate peers.
 */
export function useHostConnection(active: boolean): void {
  const roomId = useGameStore((state) => state.roomId)
  const hostPlayerId = useGameStore((state) => state.playerId)

  useEffect(() => {
    if (!active || !roomId || !hostPlayerId) return
    const app = useAppStore.getState()

    const unsubscribe = hostService.on((event) => {
      const store = useGameStore.getState()
      switch (event.type) {
        case 'status':
          store.setStatus(event.status, event.status === 'online' ? null : undefined)
          break
        case 'state':
          store.setSnapshot(event.snapshot)
          break
        case 'error':
          store.setError(event.message)
          if (event.code !== 'network' && event.code !== 'id_busy') {
            useToastStore.getState().showToast(event.message)
          }
          break
        default:
          break
      }
    })

    hostService.start({
      roomId,
      hostPlayerId,
      hostName: app.playerName || 'Amiguito',
      difficulty: app.difficulty,
      restore: true,
    })
    const snapshot = hostService.getSnapshot()
    if (snapshot) useGameStore.getState().setSnapshot(snapshot)

    const unsubscribeApp = useAppStore.subscribe((state, previous) => {
      if (state.playerName !== previous.playerName) {
        hostService.renameHost(state.playerName || 'Amiguito')
      }
      if (state.difficulty !== previous.difficulty) {
        hostService.setDifficulty(state.difficulty)
      }
    })

    return () => {
      unsubscribe()
      unsubscribeApp()
      // StrictMode remounts effects while the screen is still "host". Only
      // stop the room when the user really leaves the host screen.
      setTimeout(() => {
        if (useAppStore.getState().screen !== 'host') hostService.stop()
      }, 350)
    }
  }, [active, roomId, hostPlayerId])
}
