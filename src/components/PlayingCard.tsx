import { Check } from 'lucide-react'
import type { PlayerState, PublicCard } from '../types/game'
import { CARD_ART_LABELS } from '../types/game'
import { PLAYER_COLOR_STYLES } from '../utils/playerColors'
import { cn } from '../utils/cn'
import { CardArt } from './CardArt'
import { LogoArt } from './Brand'

interface PlayingCardProps {
  card: PublicCard
  disabled: boolean
  highlighted?: boolean
  matchedByPlayer?: PlayerState
  onClick: (cardId: string) => void
}

export function PlayingCard({
  card,
  disabled,
  highlighted = false,
  matchedByPlayer,
  onClick,
}: PlayingCardProps) {
  const matched = Boolean(card.matchedBy)
  const faceUp = card.faceUp || matched
  const art = faceUp ? card.art : null
  const label = art ? CARD_ART_LABELS[art] : ''
  const colorStyle = matchedByPlayer
    ? PLAYER_COLOR_STYLES[matchedByPlayer.color]
    : null
  const ariaLabel = matched
    ? `${label}, pareja de ${matchedByPlayer?.name ?? 'un jugador'}`
    : faceUp
      ? `${label}, carta volteada`
      : 'Carta boca abajo'

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled || matched || faceUp}
      onClick={() => onClick(card.id)}
      className={cn(
        'relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-4 transition-[transform,box-shadow,filter] duration-150 sm:rounded-[1.35rem]',
        faceUp
          ? 'card-shadow bg-white'
          : 'card-back-pattern card-shadow border-white',
        !disabled && !matched && !faceUp && 'hover:brightness-[1.04] active:translate-y-1 active:shadow-none',
        matched && colorStyle && 'border-white',
        highlighted && 'animate-pop',
        highlighted && !faceUp && 'animate-wiggle',
      )}
      style={
        matched && colorStyle
          ? { borderColor: colorStyle.main, backgroundColor: colorStyle.soft }
          : undefined
      }
    >
      {!faceUp && (
        <>
          <span
            className="pointer-events-none absolute inset-1.5 rounded-xl border-2 border-dashed border-white/75 sm:rounded-2xl"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 grid aspect-square w-[58%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/80 p-[12%] shadow-[0_3px_0_rgba(87,54,78,0.12)]"
            aria-hidden="true"
          >
            <LogoArt />
          </span>
        </>
      )}

      {faceUp && art && (
        <span className="flex size-full flex-col items-center justify-center gap-0.5 p-1.5 sm:p-2">
          <span className="flex min-h-0 w-full flex-1 items-center justify-center">
            <CardArt art={art} className="max-h-full w-[86%] drop-shadow-[0_2px_0_rgba(87,54,78,0.08)]" />
          </span>
          <span className="max-w-full truncate text-[clamp(0.55rem,1.7vw,0.78rem)] font-black leading-none text-ink-soft">
            {label}
          </span>
        </span>
      )}

      {matched && colorStyle && (
        <span
          className="absolute right-1 top-1 grid size-6 place-items-center rounded-full text-white shadow-[0_2px_0_rgba(0,0,0,0.12)] sm:size-7"
          style={{ backgroundColor: colorStyle.main }}
          aria-hidden="true"
        >
          <Check size={16} strokeWidth={3.4} />
        </span>
      )}
    </button>
  )
}
