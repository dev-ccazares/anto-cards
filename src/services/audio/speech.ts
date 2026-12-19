/**
 * Spanish speech using the device default voice. No voice is selected by name
 * or gender and no external TTS service is used. If the browser has no speech
 * synthesis the rest of the app keeps working visually.
 *
 * Safari/iOS notes:
 * - The first `speak()` must happen synchronously inside a user gesture, so
 *   `unlock()` speaks a silent primer instead of only resuming the engine.
 * - `cancel()` followed immediately by `speak()` can drop the new utterance,
 *   so interrupts are processed on the next tick.
 * - Safari may leave the engine stuck after the tab was hidden; we resume on
 *   visibility and keep a watchdog so the queue never blocks forever.
 */
class SpeechService {
  private enabled = true
  private unlocked = false
  private queue: string[] = []
  private speaking = false
  private current: SpeechSynthesisUtterance | null = null
  private synth: SpeechSynthesis | null = null
  private processTimer: ReturnType<typeof setTimeout> | null = null
  private watchdog: ReturnType<typeof setTimeout> | null = null
  private primerTimer: ReturnType<typeof setTimeout> | null = null
  private priming = false
  /**
   * A message that arrived before the first user gesture. iOS silently drops
   * speech that was not unlocked, so we keep the newest message and speak it
   * inside the gesture that unlocks the engine (typical QR/customer flow).
   */
  private pending: string | null = null

  constructor() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    this.synth = window.speechSynthesis
    // Safari populates the voice list asynchronously. Calling getVoices()
    // starts that work without choosing a voice manually.
    try {
      this.synth.getVoices()
    } catch {
      // Ignore engines without getVoices.
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') this.resume()
      })
    }
    window.addEventListener('pageshow', () => this.resume())
  }

  isSupported(): boolean {
    return this.synth !== null && typeof SpeechSynthesisUtterance !== 'undefined'
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (!enabled) this.cancel()
  }

  /** Must be called from a user gesture at least once on iOS. */
  unlock(): void {
    if (this.unlocked) {
      this.resume()
      return
    }
    this.unlocked = true
    if (!this.synth) return
    this.resume()
    try {
      this.synth.getVoices()
    } catch {
      // Ignore engines without getVoices.
    }

    const pending = this.pending
    this.pending = null
    if (pending) {
      // Speak the queued message synchronously inside the gesture. This both
      // unlocks Safari and delivers the welcome/order that arrived before the
      // customer touched the screen (for example after opening a QR link).
      this.queue = [pending]
      this.processQueue()
      return
    }

    try {
      // A silent utterance inside the gesture unlocks Safari speech. Without
      // it, the first automatic message (a remote order, a welcome) is
      // silently ignored on iPhone/iPad. A real word is used because some
      // engines ignore a whitespace-only utterance.
      const primer = new SpeechSynthesisUtterance('Hola')
      primer.volume = 0
      primer.rate = 1
      primer.lang = 'es'
      const finishPriming = () => {
        if (!this.priming) return
        this.clearPrimerTimer()
        this.priming = false
        this.processQueue()
      }
      primer.onend = finishPriming
      primer.onerror = finishPriming
      this.priming = true
      // Some engines never fire onend for the silent primer. Release the queue
      // shortly after so speech cannot stay blocked forever.
      this.clearPrimerTimer()
      this.primerTimer = setTimeout(finishPriming, 1_500)
      this.synth.speak(primer)
    } catch {
      this.clearPrimerTimer()
      this.priming = false
    }
  }

  speak(text: string, options: { interrupt?: boolean } = {}): void {
    if (!this.enabled || !text.trim()) return
    if (!this.isSupported()) return
    const clean = text.trim().slice(0, 400)
    if (!this.unlocked) {
      // Keep only the newest message: it is what the customer hears on the
      // first tap after landing on the app from a QR/link.
      this.pending = clean
      return
    }
    if (options.interrupt) {
      this.queue = []
      // Never cancel the silent primer: Safari uses it to unlock the engine.
      if (!this.priming) this.cancelCurrent()
    }
    this.queue.push(clean)
    // Give Safari a tick after cancel() before speaking the replacement.
    this.scheduleProcess(options.interrupt ? 80 : 0)
  }

  cancel(): void {
    this.pending = null
    this.queue = []
    this.clearProcessTimer()
    this.cancelCurrent()
  }

  private resume(): void {
    if (!this.synth) return
    try {
      if (this.synth.paused) this.synth.resume()
    } catch {
      // Some engines do not implement resume.
    }
  }

  private clearProcessTimer(): void {
    if (this.processTimer === null) return
    clearTimeout(this.processTimer)
    this.processTimer = null
  }

  private scheduleProcess(delay: number): void {
    this.clearProcessTimer()
    if (delay <= 0) {
      this.processQueue()
      return
    }
    this.processTimer = setTimeout(() => {
      this.processTimer = null
      this.processQueue()
    }, delay)
  }

  private clearWatchdog(): void {
    if (this.watchdog === null) return
    clearTimeout(this.watchdog)
    this.watchdog = null
  }

  private clearPrimerTimer(): void {
    if (this.primerTimer === null) return
    clearTimeout(this.primerTimer)
    this.primerTimer = null
  }

  private cancelCurrent(): void {
    this.clearWatchdog()
    if (!this.synth) return
    if (!this.priming) {
      try {
        this.synth.cancel()
      } catch {
        // Ignore cancel errors.
      }
    }
    this.speaking = false
    this.current = null
  }

  private processQueue(): void {
    if (!this.synth || this.speaking || this.priming) return
    const next = this.queue.shift()
    if (!next) return
    this.resume()
    const utterance = new SpeechSynthesisUtterance(next)
    // Use the device default Spanish voice; never pick a voice manually.
    utterance.lang = 'es'
    utterance.rate = 0.95
    utterance.pitch = 1
    this.current = utterance
    this.speaking = true

    const finish = () => {
      if (this.current !== utterance) return
      this.clearWatchdog()
      this.speaking = false
      this.current = null
      this.processQueue()
    }
    utterance.onend = finish
    utterance.onerror = finish

    try {
      this.synth.speak(utterance)
    } catch {
      finish()
      return
    }

    // Safari can leave `speaking` true forever after backgrounding. Allow
    // enough time for the text, then recover the queue.
    const timeout = Math.max(15_000, Math.min(60_000, next.length * 200 + 5_000))
    this.watchdog = setTimeout(() => {
      this.watchdog = null
      if (this.current !== utterance) return
      this.cancelCurrent()
      this.processQueue()
    }, timeout)
  }
}

export const speechService = new SpeechService()
