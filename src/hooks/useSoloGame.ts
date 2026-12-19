import { useEffect, useRef } from 'react'
import { soloService } from '../services/soloService'
import { useAppStore } from '../stores/appStore'
import { useGameStore } from '../stores/gameStore'

/** Runs the local single-device game with no network involved. */
export function useSoloGame(active: boolean): void {
  const startedRef = useRef(false)

  useEffect(() => {
    if (!active) return
    const app = useAppStore.getState()

    const unsubscribe = soloService.on((snapshot) => {
      const store = useGameStore.getState()
      store.setSnapshot(snapshot)
      store.setStatus('connected')
    })

    if (!startedRef.current) {
      startedRef.current = true
      soloService.start({
        playerName: app.playerName || 'Amiguito',
        difficulty: app.difficulty,
      })
    } else {
      const snapshot = soloService.getSnapshot()
      if (snapshot) useGameStore.getState().setSnapshot(snapshot)
    }

    return () => {
      unsubscribe()
      setTimeout(() => {
        if (useAppStore.getState().screen !== 'solo') {
          soloService.stop()
          startedRef.current = false
        }
      }, 350)
    }
  }, [active])
}
