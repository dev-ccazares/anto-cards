import { Check, Crown, WifiOff } from 'lucide-react'
import type { PlayerState } from '../../types/game'
import { PLAYER_COLOR_STYLES } from '../../utils/playerColors'
import { cn } from '../../utils/cn'

interface PlayersListProps {
  players: PlayerState[]
  meId: string | null
  showOrder?: boolean
  className?: string
}

/** Lobby roster: who is in the room and in which order turns will rotate. */
export function PlayersList({ players, meId, showOrder = false, className }: PlayersListProps) {
  if (players.length === 0) return null

  return (
    <ul aria-label="Jugadores en la sala" className={cn('grid gap-2', className)}>
      {players.map((player, index) => {
        const colors = PLAYER_COLOR_STYLES[player.color]
        const isMe = player.id === meId
        return (
          <li
            key={player.id}
            className={cn(
              'flex items-center gap-3 rounded-2xl border-2 border-white bg-white/80 px-3 py-2',
              !player.connected && 'opacity-60',
            )}
          >
            {showOrder && (
              <span
                className="grid size-7 shrink-0 place-items-center rounded-full bg-cream text-xs font-black text-ink-soft"
                aria-label={`Orden ${index + 1}`}
              >
                {index + 1}
              </span>
            )}
            <span
              className="relative grid size-11 shrink-0 place-items-center rounded-full text-lg font-black text-white shadow-[0_3px_0_rgba(87,54,78,0.12)]"
              style={{ backgroundColor: colors.main }}
              aria-hidden="true"
            >
              {player.name.slice(0, 1).toUpperCase()}
              {player.isHost && (
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-butter text-[#7a5a16]">
                  <Crown size={12} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-base font-black text-ink">{player.name}</span>
                {isMe && (
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-black uppercase tracking-wide"
                    style={{ backgroundColor: colors.soft, color: colors.ink }}
                  >
                    Tú
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1 text-xs font-extrabold text-ink-soft">
                {player.connected ? (
                  <>
                    <Check size={13} strokeWidth={3} aria-hidden="true" />
                    {player.isHost ? 'Anfitrión · en la sala' : 'En la sala'}
                  </>
                ) : (
                  <>
                    <WifiOff size={13} aria-hidden="true" />
                    Sin conexión
                  </>
                )}
              </span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
