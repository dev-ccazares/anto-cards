import { Sparkles } from 'lucide-react'
import type { GameSnapshot } from '../types/game'
import { playerColor, playerName } from '../types/game'
import { PLAYER_COLOR_STYLES } from '../utils/playerColors'

interface TurnBannerProps {
  snapshot: GameSnapshot
  meId: string | null
  className?: string
}

/** Tells everybody whose turn it is, or that the mismatched cards are hiding. */
export function TurnBanner({ snapshot, meId, className }: TurnBannerProps) {
  if (snapshot.status !== 'playing') return null

  const isMyTurn = snapshot.turnPlayerId !== null && snapshot.turnPlayerId === meId
  const colors = PLAYER_COLOR_STYLES[playerColor(snapshot.players, snapshot.turnPlayerId)]
  const currentName = playerName(snapshot.players, snapshot.turnPlayerId)
  const resolving = snapshot.resolving
  const title = resolving
    ? 'Casi… mira bien las cartas.'
    : isMyTurn
      ? '¡Tu turno!'
      : `Turno de ${currentName}`
  const subtitle = resolving
    ? 'En un momento se voltean y sigue el siguiente jugador.'
    : isMyTurn
      ? 'Elige dos cartas para buscar una pareja.'
      : 'Mira el tablero y espera tu turno.'

  return (
    <div role="status" aria-live="polite" className={className}>
      <div
        className="mx-auto flex w-full max-w-xl items-center gap-3 rounded-2xl border-2 px-3 py-2.5 sm:px-4"
        style={{
          backgroundColor: resolving ? 'rgba(255,255,255,0.8)' : colors.soft,
          borderColor: resolving ? 'rgba(255,255,255,0.9)' : colors.main,
        }}
      >
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full text-white"
          style={{ backgroundColor: resolving ? '#b8a9b4' : colors.main }}
          aria-hidden="true"
        >
          <Sparkles size={20} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-base font-black text-ink sm:text-lg">{title}</span>
          <span className="block text-xs font-extrabold text-ink-soft sm:text-sm">{subtitle}</span>
        </span>
      </div>
    </div>
  )
}
