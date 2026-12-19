import { create } from 'zustand'
import { speechService } from '../services/audio/speech'
import { readPlayerName, savePlayerName } from '../services/storage/identity'
import {
  readString,
  STORAGE_KEYS,
  writeString,
} from '../utils/localStore'
import { DIFFICULTY_ORDER, type Difficulty } from '../types/game'

export type AppScreen = 'home' | 'solo' | 'host' | 'join' | 'guest'
export type ThemeChoice = 'girl' | 'boy'

interface AppState {
  screen: AppScreen
  theme: ThemeChoice | null
  soundEnabled: boolean
  playerName: string
  difficulty: Difficulty
  setScreen: (screen: AppScreen) => void
  setTheme: (theme: ThemeChoice) => void
  setSoundEnabled: (enabled: boolean) => void
  toggleSound: () => void
  setPlayerName: (name: string) => void
  setDifficulty: (difficulty: Difficulty) => void
}

function readTheme(): ThemeChoice | null {
  const value = readString(STORAGE_KEYS.theme)
  return value === 'girl' || value === 'boy' ? value : null
}

function readDifficulty(): Difficulty {
  const value = readString(STORAGE_KEYS.difficulty)
  return value && (DIFFICULTY_ORDER as readonly string[]).includes(value)
    ? (value as Difficulty)
    : 'normal'
}

/** Applies the palette on <html> so every Tailwind token follows the choice. */
export function applyTheme(theme: ThemeChoice | null): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (theme) root.dataset.theme = theme
  else delete root.dataset.theme
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'boy' ? '#cfe8ff' : '#ffd0e5')
}

const initialTheme = readTheme()
applyTheme(initialTheme)
const initialSound = readString(STORAGE_KEYS.soundEnabled) !== 'false'
speechService.setEnabled(initialSound)

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'home',
  theme: initialTheme,
  soundEnabled: initialSound,
  playerName: readPlayerName(),
  difficulty: readDifficulty(),
  setScreen: (screen) => set({ screen }),
  setTheme: (theme) => {
    writeString(STORAGE_KEYS.theme, theme)
    applyTheme(theme)
    set({ theme })
  },
  setSoundEnabled: (enabled) => {
    speechService.setEnabled(enabled)
    writeString(STORAGE_KEYS.soundEnabled, String(enabled))
    set({ soundEnabled: enabled })
  },
  toggleSound: () => {
    const next = !get().soundEnabled
    get().setSoundEnabled(next)
  },
  setPlayerName: (name) => {
    const clean = name.slice(0, 40)
    savePlayerName(clean)
    set({ playerName: clean })
  },
  setDifficulty: (difficulty) => {
    writeString(STORAGE_KEYS.difficulty, difficulty)
    set({ difficulty })
  },
}))
