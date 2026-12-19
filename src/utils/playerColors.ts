import type { PlayerColorKey } from '../types/game'

export interface PlayerColorStyle {
  main: string
  soft: string
  ink: string
  border: string
}

export const PLAYER_COLOR_STYLES: Record<PlayerColorKey, PlayerColorStyle> = {
  rose: { main: '#f48eaa', soft: '#ffe1ee', ink: '#a33270', border: '#f3b6d1' },
  sky: { main: '#6db6e8', soft: '#e3f3ff', ink: '#1d618f', border: '#a3cfef' },
  mint: { main: '#6fc68c', soft: '#d9f4e7', ink: '#236d48', border: '#86c99b' },
  butter: { main: '#e7c96b', soft: '#fff0bc', ink: '#7a5a16', border: '#e7d49b' },
  lilac: { main: '#b79be8', soft: '#eae1ff', ink: '#5b3f8a', border: '#d6c8f2' },
  peach: { main: '#f2a47c', soft: '#ffe2cc', ink: '#8a4a22', border: '#f5c6a6' },
  teal: { main: '#5fbcb4', soft: '#d7f5f2', ink: '#1f6560', border: '#9edbd6' },
  plum: { main: '#c27bb5', soft: '#f6def0', ink: '#6d2f61', border: '#dcb0d2' },
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
