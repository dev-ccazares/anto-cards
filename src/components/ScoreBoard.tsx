import { Crown, Layers, WifiOff } from 'lucide-react'
import type { GameSnapshot } from '../types/game'
import { PLAYER_COLOR_STYLES } from '../utils/playerColors'
import { cn } from '../utils/cn'

interface ScoreBoardProps {
  snapshot: GameSnapshot
  meId: string | null
  className?: string
}

export function ScoreBoard({ snapshot, meId, className }: ScoreBoardProps) {
  if (snapshot.players.length === 0) return null

  return (
    <ul
      aria-label="Puntuación de jugadores"
      className={cn('flex w-full gap-2 overflow-x-auto pb-1 no-scrollbar', className)}
    >
      {snapshot.players.map((player) => {
        const colors = PLAYER_COLOR_STYLES[player.color]
        const active = snapshot.status === 'playing' && snapshot.turnPlayerId === player.id
        const isMe = player.id === meId
        return (
          <li
            key={player.id}
            className={cn(
              'flex min-w-[8.25rem] flex-1 shrink-0 items-center gap-2 rounded-2xl border-2 px-2.5 py-2 transition-[border-color,background-color,opacity]',
              !player.connected && 'opacity-55',
            )}
            style={{
              backgroundColor: active ? colors.soft : 'rgba(255,255,255,0.78)',
              borderColor: active ? colors.main : 'rgba(255,255,255,0.9)',
            }}
          >
            <span
              className="relative grid size-9 shrink-0 place-items-center rounded-full text-sm font-black text-white"
              style={{ backgroundColor: colors.main }}
              aria-hidden="true"
            >
              {player.name.slice(0, 1).toUpperCase()}
              {player.isHost && (
                <span className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-butter text-[#7a5a16]">
                  <Crown size={10} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1">
                <span className="truncate text-sm font-black text-ink">{player.name}</span>
                {isMe && (
                  <span
                    className="shrink-0 rounded-full px-1.5 py-0.5 text-[0.6rem] font-black uppercase tracking-wide"
                    style={{ backgroundColor: colors.soft, color: colors.ink }}
                  >
                    Tú
                  </span>
                )}
              </span>
              <span className="flex items-center gap-1 text-xs font-extrabold text-ink-soft">
                {player.connected ? (
                  <>
                    <Layers size={12} aria-hidden="true" />
                    {player.pairs} {player.pairs === 1 ? 'pareja' : 'parejas'}
                    {active && (
                      <span className="ml-0.5 font-black" style={{ color: colors.ink }}>
                        · Turno
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <WifiOff size={12} aria-hidden="true" />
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
