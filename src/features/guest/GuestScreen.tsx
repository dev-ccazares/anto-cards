import { useState } from 'react'
import {
  DoorClosed,
  Home,
  LogOut,
  PartyPopper,
  Play,
  RefreshCw,
  WifiOff,
} from 'lucide-react'
import { AppFooter } from '../../components/AppFooter'
import { Button } from '../../components/Button'
import { CardBoard } from '../../components/CardBoard'
import { Modal } from '../../components/Modal'
import { ScoreBoard } from '../../components/ScoreBoard'
import { TurnBanner } from '../../components/TurnBanner'
import { FinishCard } from '../game/FinishCard'
import { GameTopBar } from '../game/GameTopBar'
import { GridBackdrop } from '../game/GridBackdrop'
import { PlayersList } from '../game/PlayersList'
import { clientConnectionInfo } from '../game/connectionState'
import { leaveGuestRoom } from '../game/roomSession'
import { useGameFeedback } from '../../hooks/useGameFeedback'
import { useGuestConnection } from '../../hooks/useGuestConnection'
import { useWakeLock } from '../../hooks/useWakeLock'
import { clientService, type ClientStatus } from '../../services/connection/clientService'
import { useGameStore } from '../../stores/gameStore'
import { DIFFICULTIES } from '../../types/game'

export function GuestScreen() {
  useGuestConnection(true)
  const snapshot = useGameStore((state) => state.snapshot)
  const roomId = useGameStore((state) => state.roomId)
  const playerId = useGameStore((state) => state.playerId)
  const hostName = useGameStore((state) => state.hostName)
  const status = useGameStore((state) => state.status)
  const error = useGameStore((state) => state.error)
  useWakeLock(status === 'connected')
  useGameFeedback(snapshot)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [revealedKey, setRevealedKey] = useState<number | null>(null)

  if (!roomId || !playerId) {
    return (
      <main className="safe-top safe-bottom grid min-h-svh place-items-center px-4">
        <p className="text-lg font-black text-berry">Preparando tu lugar…</p>
      </main>
    )
  }

  // The host closed the room or rejected this seat: there is nothing to watch.
  if (status === 'closed' || status === 'rejected') {
    const title = status === 'closed' ? 'La sala se cerró' : 'No pudimos entrar'
    const fallback =
      status === 'closed'
        ? 'El anfitrión cerró la sala. Vuelve al inicio para jugar otra vez.'
        : 'Tu lugar ya no está disponible. Vuelve al inicio e inténtalo de nuevo.'
    return (
      <main className="safe-top safe-bottom mx-auto flex min-h-svh w-full max-w-xl flex-col items-center justify-center gap-3 px-4 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-lilac text-[#5b3f8a] shadow-[0_5px_0_var(--color-lilac-deep)]">
          <DoorClosed size={42} strokeWidth={2.2} aria-hidden="true" />
        </div>
        <h1 className="text-balance text-3xl font-black text-berry">{title}</h1>
        <p className="text-balance text-base font-bold text-ink-soft">{error || fallback}</p>
        <Button
          variant="green"
          size="lg"
          onClick={() => leaveGuestRoom({ keepBinding: false })}
          icon={<Home size={20} />}
        >
          Volver al inicio
        </Button>
      </main>
    )
  }

  const connection = clientConnectionInfo(status as ClientStatus)
  const reconnecting = status === 'reconnecting' || status === 'offline'
  const playing = snapshot?.status === 'playing'
  const finishedKey = snapshot?.status === 'finished' ? (snapshot.finishedAt ?? 0) : null
  const showBoard = finishedKey !== null && revealedKey === finishedKey
  const toggleBoard = () =>
    setRevealedKey((current) => (current === finishedKey ? null : finishedKey))
  const canFlip =
    status === 'connected' &&
    playing &&
    Boolean(snapshot) &&
    !snapshot?.resolving &&
    snapshot?.turnPlayerId === playerId

  return (
    <main className="app-screen safe-top safe-bottom mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-2.5 px-3 pt-2 sm:gap-3 sm:px-5 sm:pt-4">
      <GameTopBar
        title={hostName ? `Sala de ${hostName}` : 'Sala de juego'}
        subtitle={`Código ${roomId}`}
        onLeave={() => setConfirmLeave(true)}
        connection={connection}
      />

      {reconnecting && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-white bg-butter/90 px-3 py-2 text-sm font-black text-[#7a5a16]"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <WifiOff size={16} className="shrink-0" aria-hidden="true" />
            {status === 'offline'
              ? 'Sin internet. Tu lugar y tus parejas están guardados.'
              : 'Reconectando… Tu lugar y tus parejas están guardados.'}
          </span>
          <Button
            variant="soft"
            size="sm"
            onClick={() => clientService.manualReconnect()}
            icon={<RefreshCw size={16} />}
          >
            Reintentar
          </Button>
        </div>
      )}

      {!snapshot || snapshot.status === 'lobby' ? (
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-2.5">
          <section className="w-full rounded-[2rem] border-4 border-white bg-white/85 p-4 text-center shadow-[0_8px_0_var(--color-shade)] sm:p-6">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-mint/70 text-[#236d48] shadow-[0_4px_0_#9bd8ae]">
              <PartyPopper size={32} strokeWidth={2.3} aria-hidden="true" />
            </div>
            <h1 className="mt-2 text-balance text-2xl font-black text-berry sm:text-3xl">
              {snapshot ? '¡Ya estás en la sala!' : 'Conectando con la sala…'}
            </h1>
            <p className="mt-1 text-balance text-sm font-bold text-ink-soft">
              {snapshot
                ? `Esperando que ${hostName || 'el anfitrión'} empiece la partida. Mientras tanto puedes ver quiénes están en la sala.`
                : 'En un momento verás quiénes están en la sala y el tablero.'}
            </p>
            {snapshot && (
              <>
                <PlayersList
                  players={snapshot.players}
                  meId={playerId}
                  showOrder
                  className="mt-3 text-left"
                />
                <p className="mt-2 rounded-2xl bg-cream px-3 py-2 text-sm font-black text-ink-soft">
                  Nivel {DIFFICULTIES[snapshot.difficulty].label} · {snapshot.totalPairs} parejas ·{' '}
                  {snapshot.totalPairs * 2} cartas
                </p>
              </>
            )}
          </section>
          <p className="text-balance text-center text-xs font-bold text-ink-soft">
            Cuando empiece la partida, el tablero aparecerá aquí mismo. ¡Atento a tu turno!
          </p>
        </div>
      ) : (
        <div className="mx-auto flex w-full flex-1 flex-col gap-2.5">
          {playing && snapshot && (
            <>
              <TurnBanner snapshot={snapshot} meId={playerId} />
              <ScoreBoard snapshot={snapshot} meId={playerId} />
              <div className="relative flex flex-1 flex-col justify-center py-1">
                <GridBackdrop />
                <CardBoard
                  snapshot={snapshot}
                  canFlip={canFlip}
                  onFlip={(cardId) => clientService.flip(cardId)}
                  className="relative"
                />
              </div>
            </>
          )}

          {snapshot.status === 'finished' && (
            <div className="flex flex-1 flex-col justify-center gap-3 py-1">
              <FinishCard
                snapshot={snapshot}
                meId={playerId}
                mode="guest"
                boardVisible={showBoard}
                onToggleBoard={toggleBoard}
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
        </div>
      )}

      <AppFooter className="mt-2" />

      <Modal
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        title="¿Salir de la sala?"
        size="sm"
      >
        <p className="text-center text-sm font-bold text-ink-soft">
          Tu lugar y tus parejas quedan guardados. Si vuelves a entrar con el mismo enlace o
          código, sigues donde ibas.
        </p>
        <div className="mt-4 grid gap-2">
          <Button
            variant="danger"
            size="lg"
            block
            onClick={() => {
              setConfirmLeave(false)
              leaveGuestRoom()
            }}
            icon={<LogOut size={20} />}
          >
            Sí, salir
          </Button>
          <Button
            variant="soft"
            size="lg"
            block
            onClick={() => setConfirmLeave(false)}
            icon={<Play size={20} />}
          >
            Seguir en la sala
          </Button>
        </div>
      </Modal>
    </main>
  )
}
