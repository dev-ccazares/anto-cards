import { useEffect, useState } from 'react'
import { Clock, Layers, MousePointerClick } from 'lucide-react'
import { AppFooter } from '../../components/AppFooter'
import { CardBoard } from '../../components/CardBoard'
import { TurnBanner } from '../../components/TurnBanner'
import { GridBackdrop } from '../game/GridBackdrop'
import { FinishCard } from '../game/FinishCard'
import { GameTopBar } from '../game/GameTopBar'
import { useGameFeedback } from '../../hooks/useGameFeedback'
import { useSoloGame } from '../../hooks/useSoloGame'
import { unlockAudio } from '../../services/audio/sounds'
import { SOLO_PLAYER_ID, soloService } from '../../services/soloService'
import { useAppStore } from '../../stores/appStore'
import { useGameStore } from '../../stores/gameStore'
import { DIFFICULTIES } from '../../types/game'
import { formatTime } from '../../utils/playerColors'

/** Wall-clock elapsed time, refreshed twice a second while the clock runs. */
function useElapsed(startedAt: number | null, finishedAt: number | null, running: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!running) return
    // oxlint-disable-next-line react/set-state-in-effect
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [running, startedAt])

  if (startedAt === null) return 0
  return Math.max(0, (finishedAt ?? now) - startedAt)
}

export function SoloScreen() {
  useSoloGame(true)
  const snapshot = useGameStore((state) => state.snapshot)
  const [revealedKey, setRevealedKey] = useState<number | null>(null)
  useGameFeedback(snapshot)
  const elapsed = useElapsed(
    snapshot?.startedAt ?? null,
    snapshot?.finishedAt ?? null,
    snapshot?.status === 'playing',
  )

  const goHome = () => {
    // Clear the playing snapshot so PWA updates are not blocked after leaving
    // a game midway.
    useGameStore.getState().reset()
    useAppStore.getState().setScreen('home')
  }

  if (!snapshot) {
    return (
      <main className="safe-top safe-bottom grid min-h-svh place-items-center px-4">
        <p className="text-lg font-black text-berry">Preparando las cartas…</p>
      </main>
    )
  }

  const playing = snapshot.status === 'playing'
  const totalPairs = DIFFICULTIES[snapshot.difficulty].pairs
  const pairsFound = snapshot.players.reduce((total, player) => total + player.pairs, 0)
  const finishedKey = snapshot.status === 'finished' ? (snapshot.finishedAt ?? 0) : null
  const showBoard = finishedKey !== null && revealedKey === finishedKey
  const toggleBoard = () =>
    setRevealedKey((current) => (current === finishedKey ? null : finishedKey))

  return (
    <main className="app-screen safe-top safe-bottom mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-2.5 px-3 pt-2 sm:gap-3 sm:px-5 sm:pt-4">
      <GameTopBar
        title="Jugar solo"
        subtitle={`Nivel ${DIFFICULTIES[snapshot.difficulty].label} · ${totalPairs} parejas`}
        onLeave={goHome}
        leaveLabel="Inicio"
      />

      {playing && <TurnBanner snapshot={snapshot} meId={SOLO_PLAYER_ID} />}

      {snapshot.status === 'finished' && (
        <div className="flex flex-1 flex-col justify-center gap-3 py-1">
          <FinishCard
            snapshot={snapshot}
            meId={SOLO_PLAYER_ID}
            mode="solo"
            boardVisible={showBoard}
            onToggleBoard={toggleBoard}
            onRematch={() => {
              setRevealedKey(null)
              unlockAudio()
              soloService.restart(snapshot.difficulty)
            }}
            onHome={goHome}
          />
          {showBoard && (
            <CardBoard
              id="finished-board"
              snapshot={snapshot}
              canFlip={false}
              onFlip={() => undefined}
              className="relative"
            />
          )}
        </div>
      )}

      {playing && (
        <>
          <div className="mx-auto grid w-full max-w-md grid-cols-3 gap-2">
            <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-white bg-white/80 px-2 py-1.5">
              <Layers size={18} className="shrink-0 text-[#236d48]" aria-hidden="true" />
              <span>
                <span className="block text-lg font-black leading-none text-[#236d48]">
                  {pairsFound}/{totalPairs}
                </span>
                <span className="block text-[0.65rem] font-extrabold text-ink-soft">parejas</span>
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-white bg-white/80 px-2 py-1.5">
              <MousePointerClick size={18} className="shrink-0 text-berry" aria-hidden="true" />
              <span>
                <span className="block text-lg font-black leading-none text-berry">
                  {snapshot.moves}
                </span>
                <span className="block text-[0.65rem] font-extrabold text-ink-soft">
                  {snapshot.moves === 1 ? 'intento' : 'intentos'}
                </span>
              </span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-white bg-white/80 px-2 py-1.5">
              <Clock size={18} className="shrink-0 text-[#5b3f8a]" aria-hidden="true" />
              <span>
                <span className="block text-lg font-black leading-none text-[#5b3f8a]">
                  {formatTime(elapsed)}
                </span>
                <span className="block text-[0.65rem] font-extrabold text-ink-soft">tiempo</span>
              </span>
            </div>
          </div>

          <div className="relative flex flex-1 flex-col justify-center py-1">
            <GridBackdrop />
            <CardBoard
              snapshot={snapshot}
              canFlip={!snapshot.resolving}
              onFlip={(cardId) => {
                unlockAudio()
                soloService.flip(cardId)
              }}
              className="relative"
            />
          </div>
        </>
      )}

      <AppFooter className="mt-2" />
    </main>
  )
}
