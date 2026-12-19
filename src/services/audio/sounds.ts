let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  if (!context) {
    try {
      context = new AudioContextClass()
    } catch {
      return null
    }
  }
  return context
}

/** Called on the first user gesture so iOS allows later sounds. */
export function unlockAudio(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    void ctx.resume()
  } catch {
    // Ignore resume errors.
  }
}

function tone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  volume = 0.14,
  type: OscillatorType = 'sine',
): void {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = ctx.currentTime + startOffset
  oscillator.type = type
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

/** Original two-tone bell used when a game starts or the turn changes. */
export function playBell(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    tone(ctx, 660, 0, 0.3)
    tone(ctx, 880, 0.16, 0.3)
  } catch {
    // Sounds are optional.
  }
}

export function playSuccess(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    tone(ctx, 523, 0, 0.2, 0.12)
    tone(ctx, 659, 0.12, 0.2, 0.12)
    tone(ctx, 784, 0.24, 0.35, 0.12)
  } catch {
    // Sounds are optional.
  }
}

export function playPop(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    tone(ctx, 740, 0, 0.12, 0.1, 'triangle')
  } catch {
    // Sounds are optional.
  }
}

/** Soft two-note drop when two cards do not match. */
export function playMiss(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    tone(ctx, 392, 0, 0.18, 0.1, 'triangle')
    tone(ctx, 294, 0.16, 0.26, 0.1, 'triangle')
  } catch {
    // Sounds are optional.
  }
}

/** Short rising fanfare for the end of a game. */
export function playFanfare(): void {
  const ctx = getContext()
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    tone(ctx, 523, 0, 0.18, 0.12)
    tone(ctx, 659, 0.14, 0.18, 0.12)
    tone(ctx, 784, 0.28, 0.2, 0.12)
    tone(ctx, 1046, 0.44, 0.4, 0.12)
  } catch {
    // Sounds are optional.
  }
}
