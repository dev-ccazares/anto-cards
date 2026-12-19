import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { GameSnapshot, PublicCard } from '../types/game'
import { CardBoard } from './CardBoard'
import { PlayingCard } from './PlayingCard'

const hiddenCard: PublicCard = { id: 'card-1', art: null, faceUp: false, matchedBy: null }
const bearCard: PublicCard = { id: 'card-2', art: 'bear', faceUp: true, matchedBy: null }
const matchedCard: PublicCard = { id: 'card-3', art: 'cat', faceUp: true, matchedBy: 'bea' }

const activePlayer = {
  id: 'bea',
  name: 'Bea',
  isHost: false,
  connected: true,
  pairs: 1,
  color: 'sky' as const,
}

describe('PlayingCard', () => {
  it('shows only the back pattern and logo while a card is face down', () => {
    const html = renderToStaticMarkup(
      <PlayingCard card={hiddenCard} disabled={false} onClick={() => undefined} />,
    )
    expect(html).toContain('Carta boca abajo')
    expect(html).toContain('card-back-pattern')
    expect(html).not.toContain('Osito')
    expect(html).not.toContain('data-art')
    expect(html).not.toMatch(/<button[^>]*disabled/)
  })

  it('never leaks artwork if a hidden card still carries an art id', () => {
    const html = renderToStaticMarkup(
      <PlayingCard
        card={{ ...hiddenCard, art: 'bear' }}
        disabled={false}
        onClick={() => undefined}
      />,
    )
    expect(html).toContain('Carta boca abajo')
    expect(html).not.toContain('Osito')
  })

  it('shows the animal label and disables a face-up card', () => {
    const html = renderToStaticMarkup(
      <PlayingCard card={bearCard} disabled={false} highlighted onClick={() => undefined} />,
    )
    expect(html).toContain('Osito, carta volteada')
    expect(html).toContain('animate-pop')
    expect(html).toMatch(/<button[^>]*disabled/)
  })

  it('marks matched cards with the owner name and color', () => {
    const html = renderToStaticMarkup(
      <PlayingCard
        card={matchedCard}
        disabled={false}
        matchedByPlayer={activePlayer}
        onClick={() => undefined}
      />,
    )
    expect(html).toContain('Gatito, pareja de Bea')
    expect(html).toMatch(/<button[^>]*disabled/)
    expect(html).toContain('border-color:')
  })
})

function snapshot(overrides: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    status: 'playing',
    difficulty: 'easy',
    cards: [
      hiddenCard,
      bearCard,
      matchedCard,
      { id: 'card-4', art: null, faceUp: false, matchedBy: null },
      { id: 'card-5', art: null, faceUp: false, matchedBy: null },
      { id: 'card-6', art: null, faceUp: false, matchedBy: null },
      { id: 'card-7', art: null, faceUp: false, matchedBy: null },
      { id: 'card-8', art: null, faceUp: false, matchedBy: null },
      { id: 'card-9', art: null, faceUp: false, matchedBy: null },
      { id: 'card-10', art: null, faceUp: false, matchedBy: null },
      { id: 'card-11', art: null, faceUp: false, matchedBy: null },
      { id: 'card-12', art: null, faceUp: false, matchedBy: null },
    ],
    players: [activePlayer, { ...activePlayer, id: 'ana', name: 'Ana', isHost: true }],
    turnPlayerId: 'ana',
    flippedCardIds: ['card-1'],
    moves: 2,
    misses: 0,
    totalPairs: 6,
    resolving: false,
    lastEvent: null,
    startedAt: 1_000,
    finishedAt: null,
    winnerIds: [],
    version: 3,
    ...overrides,
  }
}

describe('CardBoard', () => {
  it('renders one button per card and hides face-down artwork', () => {
    const html = renderToStaticMarkup(
      <CardBoard snapshot={snapshot()} canFlip={false} onFlip={() => undefined} />,
    )
    expect(html.match(/<button/g)).toHaveLength(12)
    expect(html).toContain('Tablero de cartas')
    expect(html).toContain('Osito, carta volteada')
    expect(html).toContain('Gatito, pareja de Bea')
    expect(html.match(/Carta boca abajo/g)).toHaveLength(10)
    // Every card is disabled when it is not this device's turn.
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(12)
  })

  it('enables only face-down cards on this device turn', () => {
    const html = renderToStaticMarkup(
      <CardBoard snapshot={snapshot()} canFlip onFlip={() => undefined} />,
    )
    const buttons = html.match(/<button[^>]*>/g) ?? []
    expect(buttons).toHaveLength(12)
    expect(buttons.filter((button) => !button.includes('disabled'))).toHaveLength(10)
  })
})
