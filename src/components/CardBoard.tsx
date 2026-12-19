import type { GameSnapshot } from '../types/game'
import { cn } from '../utils/cn'
import { PlayingCard } from './PlayingCard'

interface CardBoardProps {
  snapshot: GameSnapshot
  canFlip: boolean
  onFlip: (cardId: string) => void
  className?: string
  id?: string
}

const GRID_CLASSES: Record<GameSnapshot['difficulty'], string> = {
  easy: 'max-w-md grid-cols-3',
  normal: 'max-w-lg grid-cols-4',
  hard: 'max-w-xl grid-cols-4 sm:grid-cols-5',
}

export function CardBoard({ snapshot, canFlip, onFlip, className, id }: CardBoardProps) {
  const disabled = !canFlip || snapshot.resolving || snapshot.status !== 'playing'
  const flipped = new Set(snapshot.flippedCardIds)
  const playersById = new Map(snapshot.players.map((player) => [player.id, player]))

  return (
    <div
      id={id}
      role="group"
      aria-label="Tablero de cartas"
      className={cn(
        'mx-auto grid w-full gap-2 sm:gap-3',
        GRID_CLASSES[snapshot.difficulty],
        className,
      )}
    >
      {snapshot.cards.map((card) => (
        <PlayingCard
          key={card.id}
          card={card}
          disabled={disabled}
          highlighted={flipped.has(card.id)}
          matchedByPlayer={card.matchedBy ? playersById.get(card.matchedBy) : undefined}
          onClick={onFlip}
        />
      ))}
    </div>
  )
}
