import { GameAuthority } from '../game/engine'
import type { Difficulty, GameSnapshot } from '../types/game'
import { saveSoloResult } from './storage/identity'
import { Emitter } from './connection/emitter'

export const SOLO_PLAYER_ID = 'solo'

export interface SoloServiceConfig {
  playerName: string
  difficulty: Difficulty
}

class SoloService {
  private readonly emitter = new Emitter<GameSnapshot>()
  private authority: GameAuthority | null = null
  private lastStatus: GameSnapshot['status'] = 'lobby'

  on(listener: (snapshot: GameSnapshot) => void): () => void {
    return this.emitter.on(listener)
  }

  start(config: SoloServiceConfig): void {
    this.stop()
    this.lastStatus = 'lobby'
    const authority = new GameAuthority({
      onSnapshot: (snapshot) => this.handleSnapshot(snapshot),
    })
    this.authority = authority
    authority.addPlayer({
      id: SOLO_PLAYER_ID,
      name: config.playerName.trim().slice(0, 40) || 'Amiguito',
      isHost: true,
      connected: true,
    })
    authority.startGame(config.difficulty)
  }

  restart(difficulty: Difficulty): boolean {
    if (!this.authority) return false
    return this.authority.rematch(difficulty)
  }

  flip(cardId: string): boolean {
    return this.authority?.flip(SOLO_PLAYER_ID, cardId).ok ?? false
  }

  getSnapshot(): GameSnapshot | null {
    return this.authority?.getSnapshot() ?? null
  }

  stop(): void {
    this.authority?.dispose()
    this.authority = null
  }

  private handleSnapshot(snapshot: GameSnapshot): void {
    if (
      snapshot.status === 'finished' &&
      this.lastStatus !== 'finished' &&
      snapshot.startedAt !== null &&
      snapshot.finishedAt !== null
    ) {
      saveSoloResult(snapshot.difficulty, {
        misses: snapshot.misses,
        timeMs: Math.max(0, snapshot.finishedAt - snapshot.startedAt),
      })
    }
    this.lastStatus = snapshot.status
    this.emitter.emit(snapshot)
  }
}

export const soloService = new SoloService()
