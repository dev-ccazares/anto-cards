import { create } from 'zustand'
import {
  checkForPwaUpdateNow,
  hasPendingPwaUpdate,
  subscribePwa,
  type ManualUpdateResult,
} from '../services/pwa/register'

interface PwaState {
  needRefresh: boolean
  offlineReady: boolean
  checking: boolean
  checkResult: ManualUpdateResult | null
  retryToken: number
  initialize: () => void
  checkNow: () => Promise<ManualUpdateResult>
  resetCheckResult: () => void
}

let initialized = false

export const usePwaStore = create<PwaState>((set, get) => ({
  needRefresh: false,
  offlineReady: false,
  checking: false,
  checkResult: null,
  retryToken: 0,

  initialize: () => {
    if (initialized) return
    initialized = true
    subscribePwa((event) => {
      if (event.type === 'need-refresh') set({ needRefresh: true })
      if (event.type === 'offline-ready') set({ offlineReady: true })
    })
    // A worker may already be waiting when the page loads.
    if (hasPendingPwaUpdate()) set({ needRefresh: true })
  },

  checkNow: async () => {
    if (get().checking) {
      return { status: 'error', message: 'Ya estamos buscando actualizaciones.' }
    }

    set({ checking: true, checkResult: null })

    let result: ManualUpdateResult
    try {
      result = await checkForPwaUpdateNow()
    } catch {
      result = {
        status: 'error',
        message: 'No pudimos comprobar la actualización. Inténtalo de nuevo.',
      }
    }

    if (result.status === 'update-available') {
      // The App applies it automatically unless a game is still being played. The
      // token makes it retry even when needRefresh was already true.
      set((state) => ({
        checking: false,
        checkResult: result,
        needRefresh: true,
        retryToken: state.retryToken + 1,
      }))
    } else {
      set({ checking: false, checkResult: result })
    }

    return result
  },

  resetCheckResult: () => set({ checkResult: null }),
}))
