import { useState } from 'react'
import { DoorClosed, Play, QrCode, Users, WifiOff } from 'lucide-react'
import { AppFooter } from '../../components/AppFooter'
import { Button } from '../../components/Button'
import { CardBoard } from '../../components/CardBoard'
import { Modal } from '../../components/Modal'
import { ScoreBoard } from '../../components/ScoreBoard'
import { TurnBanner } from '../../components/TurnBanner'
import { DifficultyPicker } from '../game/DifficultyPicker'
import { FinishCard } from '../game/FinishCard'
import { GameTopBar } from '../game/GameTopBar'
import { GridBackdrop } from '../game/GridBackdrop'
import { PlayersList } from '../game/PlayersList'
import { RoomQR } from '../game/RoomQR'
import { closeHostRoom } from '../game/roomSession'
import { hostConnectionInfo } from '../game/connectionState'
import { useGameFeedback } from '../../hooks/useGameFeedback'
import { useHostConnection } from '../../hooks/useHostConnection'
import { useWakeLock } from '../../hooks/useWakeLock'
import { speechService } from '../../services/audio/speech'
import { unlockAudio } from '../../services/audio/sounds'
import { hostService, type HostStatus } from '../../services/connection/hostService'
import { useAppStore } from '../../stores/appStore'
import { useGameStore } from '../../stores/gameStore'
import { DIFFICULTIES } from '../../types/game'

export function HostScreen() {
  useHostConnection(true)
  useWakeLock(true)
  const snapshot = useGameStore((state) => state.snapshot)
  const roomId = useGameStore((state) => state.roomId)
  const hostPlayerId = useGameStore((state) => state.playerId)
  const status = useGameStore((state) => state.status)
  useGameFeedback(snapshot)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [revealedKey, setRevealedKey] = useState<number | null>(null)

  if (!snapshot || !roomId || !hostPlayerId) {
    return (
      <main className="safe-top safe-bottom grid min-h-svh place-items-center px-4">
        <p className="text-lg font-black text-berry">Preparando la sala…</p>
      </main>
    )
  }

  const connection = hostConnectionInfo(status as HostStatus)
  const lobby = snapshot.status === 'lobby'
  const playing = snapshot.status === 'playing'
  const canFlip = playing && !snapshot.resolving && snapshot.turnPlayerId === hostPlayerId
  const finishedKey = snapshot.status === 'finished' ? (snapshot.finishedAt ?? 0) : null
  const showBoard = finishedKey !== null && revealedKey === finishedKey
  const toggleBoard = () =>
    setRevealedKey((current) => (current === finishedKey ? null : finishedKey))

  return (
    <main className="app-screen safe-top safe-bottom mx-auto flex min-h-svh w-full max-w-5xl flex-col gap-2.5 px-3 pt-2 sm:gap-3 sm:px-5 sm:pt-4">
      <GameTopBar
        title="Sala de juego"
        subtitle={`Código ${roomId}`}
        onLeave={() => setConfirmLeave(true)}
        connection={connection}
      />

      {lobby ? (
        <div className="mx-auto grid w-full flex-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-4">
          <section className="rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-[0_8px_0_var(--color-shade)] sm:p-5">
            <h2 className="flex items-center justify-center gap-2 text-2xl font-black text-berry">
              <QrCode size={24} aria-hidden="true" />
              ¡Sala lista!
            </h2>
            <p className="mt-1 text-center text-sm font-bold text-ink-soft">
              Tus amigos entran con el código, el QR o el enlace desde su celular.
            </p>
            <RoomQR roomId={roomId} className="mt-3" />
          </section>

          <div className="grid gap-3">
            <section className="rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-[0_8px_0_var(--color-shade)] sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xl font-black text-berry">
                  <Users size={20} aria-hidden="true" />
                  En la sala
                </h2>
                <span className="rounded-full bg-mint px-3 py-1 text-sm font-black text-[#236d48]">
                  {snapshot.players.length}{' '}
                  {snapshot.players.length === 1 ? 'jugador' : 'jugadores'}
                </span>
              </div>
              <PlayersList players={snapshot.players} meId={hostPlayerId} showOrder />
              <p className="mt-2 rounded-2xl bg-cream px-3 py-2 text-center text-sm font-bold text-ink-soft">
                {snapshot.players.length === 1
                  ? 'Aún estás solo en la sala. Comparte el código para que se unan tus amigos o empieza cuando quieras.'
                  : 'Los turnos siguen el orden de la lista. Si alguien falla una pareja, le toca al siguiente.'}
              </p>
              {status !== 'online' && (
                <p className="mt-2 flex items-center justify-center gap-1.5 rounded-2xl bg-butter/80 px-3 py-2 text-center text-sm font-black text-[#7a5a16]">
                  <WifiOff size={16} className="shrink-0" aria-hidden="true" />
                  Estamos reconectando la sala. Tus amigos volverán solos en un momento.
                </p>
              )}
            </section>

            <section className="rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-[0_8px_0_var(--color-shade)] sm:p-5">
              <DifficultyPicker
                value={snapshot.difficulty}
                onChange={(difficulty) => useAppStore.getState().setDifficulty(difficulty)}
                disabled={status !== 'online'}
                label="Nivel de la partida"
              />
              <Button
                variant="green"
                size="xl"
                block
                className="mt-3"
                onClick={() => {
                  unlockAudio()
                  speechService.unlock()
                  hostService.startGame(snapshot.difficulty)
                }}
                icon={<Play size={26} />}
              >
                {snapshot.players.length > 1
                  ? `¡Empezar con ${snapshot.players.length} jugadores!`
                  : '¡Empezar a jugar!'}
              </Button>
              <p className="mt-2 text-center text-xs font-bold text-ink-soft">
                Se reparten {DIFFICULTIES[snapshot.difficulty].pairs * 2} cartas boca abajo.
              </p>
            </section>
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full flex-1 flex-col gap-2.5">
          {playing && (
            <>
              <TurnBanner snapshot={snapshot} meId={hostPlayerId} />
              <ScoreBoard snapshot={snapshot} meId={hostPlayerId} />
              <div className="relative flex flex-1 flex-col justify-center py-1">
                <GridBackdrop />
                <CardBoard
                  snapshot={snapshot}
                  canFlip={canFlip}
                  onFlip={(cardId) => {
                    unlockAudio()
                    hostService.flip(cardId)
                  }}
                  className="relative"
                />
              </div>
            </>
          )}

          {snapshot.status === 'finished' && (
            <div className="flex flex-1 flex-col justify-center gap-3 py-1">
              <FinishCard
                snapshot={snapshot}
                meId={hostPlayerId}
                mode="host"
                boardVisible={showBoard}
                onToggleBoard={toggleBoard}
                onRematch={() => {
                  setRevealedKey(null)
                  unlockAudio()
                  speechService.unlock()
                  hostService.rematch(snapshot.difficulty)
                }}
                onLobby={() => {
                  setRevealedKey(null)
                  hostService.backToLobby()
                }}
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
        title="¿Cerrar la sala?"
        size="sm"
      >
        <p className="text-center text-sm font-bold text-ink-soft">
          Si cierras la sala, tus amigos se desconectarán y se perderá esta partida. Podrás crear
          una sala nueva cuando quieras.
        </p>
        <div className="mt-4 grid gap-2">
          <Button
            variant="danger"
            size="lg"
            block
            onClick={() => {
              setConfirmLeave(false)
              closeHostRoom()
            }}
            icon={<DoorClosed size={20} />}
          >
            Sí, cerrar la sala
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
