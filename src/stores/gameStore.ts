import { create } from 'zustand'
import type { GameSnapshot } from '../types/game'

export type GameMode = 'solo' | 'host' | 'guest'

export type GameConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'reconnecting'
  | 'connected'
  | 'online'
  | 'offline'
  | 'error'
  | 'rejected'
  | 'closed'

interface GameState {
  mode: GameMode | null
  roomId: string | null
  playerId: string | null
  hostName: string | null
  snapshot: GameSnapshot | null
  status: GameConnectionStatus
  error: string | null
  setMode: (mode: GameMode | null) => void
  setRoom: (room: {
    roomId: string
    playerId: string
    playerName?: string
    hostName?: string
  }) => void
  setHostName: (hostName: string) => void
  setSnapshot: (snapshot: GameSnapshot) => void
  setStatus: (status: GameConnectionStatus, error?: string | null) => void
  setError: (error: string | null) => void
  reset: () => void
}

const initialState = {
  mode: null,
  roomId: null,
  playerId: null,
  hostName: null,
  snapshot: null,
  status: 'idle' as GameConnectionStatus,
  error: null,
}

export const useGameStore = create<GameState>((set) => ({
  ...initialState,
  setMode: (mode) => set({ mode }),
  setRoom: ({ roomId, playerId, hostName }) =>
    set((state) => ({
      roomId,
      playerId,
      hostName: hostName ?? state.hostName,
    })),
  setHostName: (hostName) => set({ hostName }),
  setSnapshot: (snapshot) => set({ snapshot }),
  setStatus: (status, error) =>
    set((state) => ({ status, error: error === undefined ? state.error : error })),
  setError: (error) => set({ error }),
  reset: () => set({ ...initialState }),
}))
