import { useGameStore } from '../stores/gameStore'

/** True while a game is being played, so PWA reloads can wait for it to end. */
export function useHasActiveGame(): boolean {
  return useGameStore((state) => state.snapshot?.status === 'playing')
}
