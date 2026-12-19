import type { ReactNode } from 'react'
import { Crown, Heart, MousePointerClick, QrCode, Repeat, Sparkles } from 'lucide-react'
import { AppFooter } from '../../components/AppFooter'
import { BrandMark } from '../../components/Brand'
import { InstallCard } from '../../components/InstallCard'
import { SoundButton } from '../../components/SoundButton'
import { ThemeToggle } from '../../components/ThemeToggle'
import { DifficultyPicker } from '../game/DifficultyPicker'
import { createHostRoom, enterSolo } from '../game/roomSession'
import { speechService } from '../../services/audio/speech'
import { unlockAudio } from '../../services/audio/sounds'
import { useAppStore } from '../../stores/appStore'
import { useGameStore } from '../../stores/gameStore'
import { cn } from '../../utils/cn'
import { UpdateCheck } from './UpdateCheck'

function ModeCard({
  title,
  subtitle,
  icon,
  onClick,
  className,
  iconClassName,
}: {
  title: string
  subtitle: string
  icon: ReactNode
  onClick: () => void
  className?: string
  iconClassName?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group flex min-h-[9.5rem] flex-col items-center justify-center gap-1.5 rounded-[1.75rem] border-4 border-white px-3 py-4 text-center transition-transform duration-150 active:translate-y-1.5 active:shadow-none sm:min-h-[13rem] sm:gap-2.5 sm:rounded-[2rem] sm:px-5 sm:py-6',
        className,
      )}
    >
      <span
        className={cn(
          'grid aspect-square w-14 shrink-0 place-items-center rounded-full bg-white/85 shadow-[0_4px_0_rgba(87,54,78,0.14)] transition-transform group-hover:scale-105 sm:w-20',
          iconClassName,
        )}
      >
        {icon}
      </span>
      <span className="text-[clamp(1.45rem,5vw,2.25rem)] font-black leading-none">
        {title}
      </span>
      <span className="text-balance text-xs font-extrabold leading-snug opacity-80 sm:text-base">
        {subtitle}
      </span>
    </button>
  )
}

function TipStrip() {
  return (
    <div className="flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-2xl border-2 border-white bg-white/65 px-3 py-2 text-[0.7rem] font-extrabold text-ink-soft sm:gap-x-4 sm:text-sm">
      <span className="inline-flex items-center gap-1.5">
        <MousePointerClick size={15} className="text-berry" aria-hidden="true" />
        Toca dos cartas
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Heart size={14} className="text-rose" aria-hidden="true" />
        Si son iguales, ganas la pareja
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Repeat size={14} className="text-berry" aria-hidden="true" />
        Si fallas, pasa el turno
      </span>
    </div>
  )
}

export function HomeScreen() {
  const setScreen = useAppStore((state) => state.setScreen)
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const playerName = useAppStore((state) => state.playerName)
  const setPlayerName = useAppStore((state) => state.setPlayerName)
  const difficulty = useAppStore((state) => state.difficulty)
  const setDifficulty = useAppStore((state) => state.setDifficulty)

  const unlock = () => {
    speechService.unlock()
    unlockAudio()
  }

  const handleSolo = () => {
    unlock()
    enterSolo()
  }

  const handleHost = () => {
    unlock()
    createHostRoom()
  }

  const handleJoin = () => {
    unlock()
    useGameStore.getState().reset()
    setScreen('join')
  }

  return (
    <main className="app-screen safe-top safe-bottom flex min-h-svh w-full flex-col items-center gap-3 px-3 pt-2 sm:gap-4 sm:px-5 sm:pt-4">
      <header className="flex w-full max-w-5xl items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="animate-float">
            <BrandMark size="md" />
          </div>
          <div className="min-w-0 text-left">
            <h1 className="text-[clamp(1.75rem,7vw,3.25rem)] font-black leading-none tracking-tight text-berry drop-shadow-[0_2px_0_#fff]">
              Anto Cards
            </h1>
            <p className="mt-0.5 text-[clamp(0.8rem,3vw,1.125rem)] font-extrabold leading-tight text-ink-soft">
              ¡Encuentra las parejas!
            </p>
          </div>
        </div>
        <SoundButton />
      </header>

      <div className="grid w-full max-w-5xl grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4">
        <ModeCard
          title="Jugar solo"
          subtitle="Encuentra todas las parejas a tu ritmo."
          icon={<Sparkles className="size-8 sm:size-11" strokeWidth={2.3} aria-hidden="true" />}
          onClick={handleSolo}
          className="col-span-2 min-h-[8.75rem] bg-gradient-to-b from-[#eafff1] to-[#bcebc9] text-[#236d48] shadow-[0_6px_0_#86c99b] sm:col-span-1 sm:min-h-[13rem]"
          iconClassName="text-[#236d48]"
        />
        <ModeCard
          title="Crear sala"
          subtitle="Invita a tus amigos con un código o QR."
          icon={<Crown className="size-7 sm:size-10" strokeWidth={2.3} aria-hidden="true" />}
          onClick={handleHost}
          className="bg-gradient-to-b from-blush-soft to-blush text-berry shadow-[0_6px_0_var(--color-candy)]"
          iconClassName="text-berry"
        />
        <ModeCard
          title="Unirme"
          subtitle="Entra con el código que te compartieron."
          icon={<QrCode className="size-7 sm:size-10" strokeWidth={2.3} aria-hidden="true" />}
          onClick={handleJoin}
          className="bg-gradient-to-b from-[#f3ecff] to-[#d9c9ff] text-[#5b3f8a] shadow-[0_6px_0_#c3aef2]"
          iconClassName="text-[#5b3f8a]"
        />
      </div>

      <TipStrip />

      <section
        aria-label="Ajustes de partida"
        className="w-full max-w-5xl rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-[0_8px_0_var(--color-shade)] sm:p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-6">
          <div>
            <label htmlFor="home-name" className="block text-sm font-black text-ink-soft">
              ¿Cómo te llamas?
            </label>
            <input
              id="home-name"
              value={playerName}
              onChange={(event) => setPlayerName(event.target.value.slice(0, 40))}
              maxLength={40}
              placeholder="Amiguito"
              autoComplete="given-name"
              autoCapitalize="words"
              className="mt-1 min-h-14 w-full rounded-2xl border-2 border-blush-deep bg-cream px-3 py-2 text-lg font-extrabold outline-none placeholder:text-ink-soft/50 focus:border-focus"
            />
            <p className="mt-1 text-xs font-bold text-ink-soft">
              Se usa en tu tablero y en las salas con amigos.
            </p>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-black text-ink-soft">Colores</p>
            <ThemeToggle value={theme} onChange={setTheme} size="sm" />
            <p className="mt-1 text-xs font-bold text-ink-soft">
              Elige el estilo niña o niño cuando quieras.
            </p>
          </div>
        </div>
        <DifficultyPicker
          className="mt-3"
          value={difficulty}
          onChange={setDifficulty}
          label="Nivel de la partida"
        />
      </section>

      <div className="flex w-full max-w-5xl flex-col items-center gap-2">
        <InstallCard />
        <UpdateCheck />
      </div>

      <AppFooter className="mt-1" />
    </main>
  )
}
