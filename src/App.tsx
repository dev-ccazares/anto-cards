import { useEffect, useState } from 'react'
import { BrandMark } from './components/Brand'
import { Modal } from './components/Modal'
import { ThemeToggle } from './components/ThemeToggle'
import { Toast } from './components/Toast'
import { GuestScreen } from './features/guest/GuestScreen'
import { JoinScreen } from './features/guest/JoinScreen'
import { HomeScreen } from './features/home/HomeScreen'
import { HostScreen } from './features/host/HostScreen'
import { SoloScreen } from './features/solo/SoloScreen'
import { useAudioUnlock } from './hooks/useAudioUnlock'
import { useBootstrap } from './hooks/useBootstrap'
import { useHasActiveGame } from './hooks/useHasActiveGame'
import { applyPwaUpdate, updateAlreadyAttempted } from './services/pwa/register'
import { useAppStore } from './stores/appStore'
import { usePwaStore } from './stores/pwaStore'

export default function App() {
  const ready = useBootstrap()
  const screen = useAppStore((state) => state.screen)
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const initializePwa = usePwaStore((state) => state.initialize)
  const needRefresh = usePwaStore((state) => state.needRefresh)
  const offlineReady = usePwaStore((state) => state.offlineReady)
  const retryToken = usePwaStore((state) => state.retryToken)
  const hasActiveGame = useHasActiveGame()
  const [showOfflineReady, setShowOfflineReady] = useState(false)
  const [updating, setUpdating] = useState(false)
  const updateBlocked = needRefresh && !hasActiveGame && updateAlreadyAttempted()

  useAudioUnlock()

  useEffect(() => {
    initializePwa()
  }, [initializePwa])

  useEffect(() => {
    if (!offlineReady) return
    // oxlint-disable-next-line react/set-state-in-effect
    setShowOfflineReady(true)
    const timer = window.setTimeout(() => setShowOfflineReady(false), 6000)
    return () => window.clearTimeout(timer)
  }, [offlineReady])

  /**
   * Applies a detected update on its own. While a game is being played the
   * reload waits, and it runs automatically as soon as the game ends or the
   * players return to the lobby. The short delay lets "Actualizando…" paint
   * before the page reloads.
   */
  useEffect(() => {
    if (!needRefresh || hasActiveGame || updateAlreadyAttempted()) {
      if (needRefresh) {
        // oxlint-disable-next-line react/set-state-in-effect
        setUpdating(false)
      }
      return
    }

    // oxlint-disable-next-line react/set-state-in-effect
    setUpdating(true)
    const timer = window.setTimeout(() => applyPwaUpdate(), 500)
    return () => window.clearTimeout(timer)
  }, [needRefresh, hasActiveGame, retryToken])

  if (!ready) {
    return (
      <main className="safe-top safe-bottom flex min-h-svh flex-col items-center justify-center gap-4 px-4">
        <BrandMark size="lg" className="animate-float" />
        <p className="text-xl font-black text-berry">Preparando las cartas…</p>
        <div className="h-3 w-48 overflow-hidden rounded-full bg-white">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-rose" />
        </div>
      </main>
    )
  }

  return (
    <>
      {screen === 'home' && <HomeScreen />}
      {screen === 'solo' && <SoloScreen />}
      {screen === 'host' && <HostScreen />}
      {screen === 'join' && <JoinScreen />}
      {screen === 'guest' && <GuestScreen />}
      <Toast />

      {theme === null && (
        <Modal
          open
          onClose={() => undefined}
          title="¿Cómo quieres los colores?"
          hideClose
          size="sm"
        >
          <p className="mb-4 text-center text-sm font-bold text-ink-soft">
            Elige el estilo que más te guste. Podrás cambiarlo cuando quieras desde el inicio.
          </p>
          <ThemeToggle value={theme} onChange={setTheme} />
        </Modal>
      )}

      {updating && (
        <div
          role="status"
          aria-live="polite"
          className="safe-top safe-bottom fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-cream px-4"
        >
          <BrandMark size="lg" className="animate-float" />
          <p className="text-xl font-black text-berry">Actualizando…</p>
          <div className="h-3 w-48 overflow-hidden rounded-full bg-white">
            <div className="h-full w-full animate-pulse rounded-full bg-rose" />
          </div>
        </div>
      )}

      {(showOfflineReady || (needRefresh && hasActiveGame) || updateBlocked) && (
        <div className="fixed bottom-3 left-1/2 z-50 flex w-[min(94vw,560px)] -translate-x-1/2 flex-col gap-2">
          {needRefresh && hasActiveGame && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border-2 border-white bg-white/95 px-3 py-2 text-center text-sm font-black text-ink shadow-[0_8px_30px_rgba(87,54,78,0.25)] backdrop-blur"
            >
              Hay una versión nueva. Actualizaremos cuando termine la partida.
            </div>
          )}

          {updateBlocked && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border-2 border-white bg-white/95 px-3 py-2 text-center text-sm font-black text-ink shadow-[0_8px_30px_rgba(87,54,78,0.25)] backdrop-blur"
            >
              No se pudo completar la actualización. Cierra la app y vuelve a abrirla.
            </div>
          )}

          {showOfflineReady && (
            <div className="rounded-2xl border-2 border-white bg-white/95 px-3 py-2 text-center text-sm font-black text-ink shadow-[0_8px_30px_rgba(87,54,78,0.25)] backdrop-blur">
              ¡Lista para jugar sin internet!
            </div>
          )}
        </div>
      )}
    </>
  )
}
