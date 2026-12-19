import { Brain, Flame, Sparkles, type LucideIcon } from 'lucide-react'
import { DIFFICULTIES, DIFFICULTY_ORDER, type Difficulty } from '../../types/game'
import { cn } from '../../utils/cn'

const ICONS: Record<Difficulty, LucideIcon> = {
  easy: Sparkles,
  normal: Brain,
  hard: Flame,
}

const TONES: Record<
  Difficulty,
  { selected: string; icon: string }
> = {
  easy: {
    selected: 'border-[#86c99b] bg-[#d9f4e7] text-[#236d48] shadow-[0_5px_0_#86c99b]',
    icon: 'bg-white/80 text-[#236d48]',
  },
  normal: {
    selected: 'border-[#f3b6d1] bg-[#ffe1ee] text-[#a33270] shadow-[0_5px_0_#f3b6d1]',
    icon: 'bg-white/80 text-[#a33270]',
  },
  hard: {
    selected: 'border-[#d6c8f2] bg-[#eae1ff] text-[#5b3f8a] shadow-[0_5px_0_#d6c8f2]',
    icon: 'bg-white/80 text-[#5b3f8a]',
  },
}

interface DifficultyPickerProps {
  value: Difficulty
  onChange: (difficulty: Difficulty) => void
  disabled?: boolean
  className?: string
  label?: string
}

/** Three large level cards. Each one shows how many pairs the deck holds. */
export function DifficultyPicker({
  value,
  onChange,
  disabled = false,
  className,
  label = 'Elige el nivel',
}: DifficultyPickerProps) {
  return (
    <div className={className}>
      <p className="mb-1.5 text-sm font-black text-ink-soft">{label}</p>
      <div role="group" aria-label={label} className="grid grid-cols-3 gap-2">
        {DIFFICULTY_ORDER.map((difficulty) => {
          const info = DIFFICULTIES[difficulty]
          const Icon = ICONS[difficulty]
          const tone = TONES[difficulty]
          const selected = value === difficulty
          return (
            <button
              key={difficulty}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() => onChange(difficulty)}
              className={cn(
                'flex min-h-[5.25rem] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1.5 py-2 text-center transition-[transform,box-shadow,background-color,border-color] duration-150 active:translate-y-[3px] active:shadow-none disabled:opacity-60',
                selected
                  ? tone.selected
                  : 'border-white bg-white/70 text-ink shadow-[0_4px_0_var(--color-shade)] hover:bg-white',
              )}
            >
              <span
                className={cn(
                  'grid size-8 place-items-center rounded-full',
                  selected ? tone.icon : 'bg-cream text-ink-soft',
                )}
                aria-hidden="true"
              >
                <Icon size={18} strokeWidth={2.6} />
              </span>
              <span className="text-base font-black leading-tight sm:text-lg">
                {info.shortLabel}
              </span>
              <span
                className={cn(
                  'text-[0.65rem] font-extrabold leading-tight sm:text-xs',
                  selected ? 'opacity-80' : 'text-ink-soft',
                )}
              >
                {info.pairs} parejas
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
