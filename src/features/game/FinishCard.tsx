import { Clock, Eye, EyeOff, Home, Layers, RotateCcw, Star, Trophy, Users } from 'lucide-react'
import { Button } from '../../components/Button'
import type { GameSnapshot } from '../../types/game'
import { DIFFICULTIES, sortedRanking } from '../../types/game'
import { PLAYER_COLOR_STYLES, formatTime } from '../../utils/playerColors'
import { cn } from '../../utils/cn'

export type FinishMode = 'solo' | 'host' | 'guest'

interface FinishCardProps {
  snapshot: GameSnapshot
  meId: string | null
  mode: FinishMode
  onRematch?: () => void
  onLobby?: () => void
  onHome?: () => void
  /** Whether the finished board is currently revealed under the result. */
  boardVisible?: boolean
  /** Shows the optional "Ver cartas" / "Ocultar cartas" toggle when provided. */
  onToggleBoard?: () => void
  className?: string
}

/** Final celebration: winner or tie plus the pair count for every player. */
export function FinishCard({
  snapshot,
  meId,
  mode,
  onRematch,
  onLobby,
  onHome,
  boardVisible = false,
  onToggleBoard,
  className,
}: FinishCardProps) {
  const best = Math.max(0, ...snapshot.players.map((player) => player.pairs))
  const winners = snapshot.players.filter((player) => best > 0 && player.pairs === best)
  const ranking = sortedRanking(snapshot.players)
  const totalPairs = DIFFICULTIES[snapshot.difficulty].pairs
  const timeMs =
    snapshot.startedAt !== null && snapshot.finishedAt !== null
      ? Math.max(0, snapshot.finishedAt - snapshot.startedAt)
      : 0

  const title =
    mode === 'solo'
      ? '¡Lo lograste!'
      : winners.length === 0
        ? '¡Partida terminada!'
        : winners.length === 1
          ? `¡Ganó ${winners[0]?.name ?? 'un amiguito'}!`
          : '¡Empate!'

  const subtitle =
    mode === 'solo'
      ? `Encontraste las ${totalPairs} parejas en ${snapshot.moves} ${snapshot.moves === 1 ? 'intento' : 'intentos'}.`
      : winners.length > 1
        ? `¡${winners.map((player) => player.name).join(' y ')} encontraron ${best} parejas!`
        : `Se encontraron las ${totalPairs} parejas.`

  return (
    <section
      aria-label="Resultado de la partida"
      className={cn(
        'mx-auto w-full max-w-xl animate-fade-up rounded-[2rem] border-4 border-white bg-white/90 p-4 text-center shadow-[0_8px_0_var(--color-shade)] sm:p-6',
        className,
      )}
    >
      <div className="mx-auto grid size-20 place-items-center rounded-full bg-gradient-to-b from-butter to-[#ffe2a0] text-[#7a5a16] shadow-[0_5px_0_#e7d49b]">
        <Trophy size={44} strokeWidth={2.4} aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-balance text-3xl font-black leading-tight text-berry sm:text-4xl">
        {title}
      </h2>
      <p className="mt-1 text-balance text-base font-extrabold text-ink-soft">{subtitle}</p>

      {mode === 'solo' ? (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-mint/70 px-2 py-2">
            <Layers size={18} className="mx-auto text-[#236d48]" aria-hidden="true" />
            <p className="text-2xl font-black leading-tight text-[#236d48]">{totalPairs}</p>
            <p className="text-xs font-extrabold text-[#3d7a58]">parejas</p>
          </div>
          <div className="rounded-2xl bg-blush/70 px-2 py-2">
            <Clock size={18} className="mx-auto text-berry" aria-hidden="true" />
            <p className="text-2xl font-black leading-tight text-berry">{formatTime(timeMs)}</p>
            <p className="text-xs font-extrabold text-berry/80">tiempo</p>
          </div>
          <div className="rounded-2xl bg-lilac/80 px-2 py-2">
            <Star size={18} className="mx-auto text-[#5b3f8a]" aria-hidden="true" />
            <p className="text-2xl font-black leading-tight text-[#5b3f8a]">{snapshot.misses}</p>
            <p className="text-xs font-extrabold text-[#5b3f8a]/80">
              {snapshot.misses === 1 ? 'fallo' : 'fallos'}
            </p>
          </div>
        </div>
      ) : (
        <ul aria-label="Clasificación final" className="mt-4 grid gap-2 text-left">
          {ranking.map((player, index) => {
            const colors = PLAYER_COLOR_STYLES[player.color]
            const isWinner = best > 0 && player.pairs === best
            const isMe = player.id === meId
            return (
              <li
                key={player.id}
                className={cn(
                  'flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2',
                  isWinner ? 'border-[#e7d49b] bg-butter/80' : 'border-white bg-cream/80',
                  isMe && !isWinner && 'border-blush-deep bg-blush-soft/60',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full text-sm font-black',
                    isWinner ? 'bg-white text-[#7a5a16]' : 'bg-white/80 text-ink-soft',
                  )}
                  aria-label={`Puesto ${index + 1}`}
                >
                  {isWinner ? <Trophy size={16} strokeWidth={2.8} aria-hidden="true" /> : index + 1}
                </span>
                <span
                  className="grid size-10 shrink-0 place-items-center rounded-full text-base font-black text-white"
                  style={{ backgroundColor: colors.main }}
                  aria-hidden="true"
                >
                  {player.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-base font-black text-ink">{player.name}</span>
                    {isMe && (
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-wide"
                        style={{ backgroundColor: colors.soft, color: colors.ink }}
                      >
                        Tú
                      </span>
                    )}
                  </span>
                  {!player.connected && (
                    <span className="block text-xs font-bold text-ink-soft">Sin conexión</span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-2xl font-black leading-none text-berry">
                    {player.pairs}
                  </span>
                  <span className="block text-[0.65rem] font-extrabold text-ink-soft">
                    {player.pairs === 1 ? 'pareja' : 'parejas'}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {mode === 'solo' && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button variant="green" size="lg" block onClick={onRematch} icon={<RotateCcw size={22} />}>
            Jugar otra vez
          </Button>
          <Button variant="soft" size="lg" block onClick={onHome} icon={<Home size={22} />}>
            Volver al inicio
          </Button>
        </div>
      )}

      {mode === 'host' && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button variant="green" size="lg" block onClick={onRematch} icon={<RotateCcw size={22} />}>
            Jugar otra vez
          </Button>
          <Button variant="lilac" size="lg" block onClick={onLobby} icon={<Users size={22} />}>
            Volver a la sala
          </Button>
        </div>
      )}

      {mode === 'guest' && (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-2xl bg-lilac/70 px-3 py-2.5 text-sm font-black text-[#5b3f8a]"
        >
          Esperando que el anfitrión decida si jugamos otra vez…
        </p>
      )}

      {onToggleBoard && (
        <Button
          variant="soft"
          size="lg"
          block
          className="mt-2"
          onClick={onToggleBoard}
          aria-expanded={boardVisible}
          aria-controls={boardVisible ? 'finished-board' : undefined}
          icon={boardVisible ? <EyeOff size={22} /> : <Eye size={22} />}
        >
          {boardVisible ? 'Ocultar cartas' : 'Ver cartas'}
        </Button>
      )}
    </section>
  )
}
