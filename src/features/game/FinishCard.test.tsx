import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { GameSnapshot } from '../../types/game'
import { FinishCard } from './FinishCard'

const finishedSnapshot: GameSnapshot = {
  status: 'finished',
  difficulty: 'easy',
  cards: [],
  players: [
    {
      id: 'solo',
      name: 'Anto',
      isHost: true,
      connected: true,
      pairs: 6,
      color: 'rose',
    },
  ],
  turnPlayerId: null,
  flippedCardIds: [],
  moves: 10,
  misses: 2,
  totalPairs: 6,
  resolving: false,
  lastEvent: null,
  startedAt: 1_000,
  finishedAt: 61_000,
  winnerIds: ['solo'],
  version: 3,
}

describe('FinishCard', () => {
  it('offers a "Ver cartas" toggle when the board can be revealed', () => {
    const hidden = renderToStaticMarkup(
      <FinishCard snapshot={finishedSnapshot} meId="solo" mode="solo" onToggleBoard={() => undefined} />,
    )
    expect(hidden).toContain('Ver cartas')
    expect(hidden).toContain('aria-expanded="false"')
    expect(hidden).not.toContain('Ocultar cartas')

    const visible = renderToStaticMarkup(
      <FinishCard
        snapshot={finishedSnapshot}
        meId="solo"
        mode="solo"
        boardVisible
        onToggleBoard={() => undefined}
      />,
    )
    expect(visible).toContain('Ocultar cartas')
    expect(visible).toContain('aria-expanded="true"')
    expect(visible).toContain('aria-controls="finished-board"')
  })

  it('hides the cards toggle when no board handler is provided', () => {
    const html = renderToStaticMarkup(
      <FinishCard snapshot={finishedSnapshot} meId="solo" mode="guest" />,
    )
    expect(html).not.toContain('Ver cartas')
    expect(html).not.toContain('Ocultar cartas')
  })
})
