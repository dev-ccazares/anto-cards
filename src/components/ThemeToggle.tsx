import { Button, type ButtonSize } from './Button'
import type { ThemeChoice } from '../stores/appStore'
import { cn } from '../utils/cn'

function GirlFace({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('size-7 shrink-0', className)} aria-hidden="true">
      <circle cx="24" cy="26.5" r="13.5" fill="#ffe0c9" />
      <path
        d="M9.5 24.5c0-8.7 6.5-15 14.5-15s14.5 6.3 14.5 15c0 2-.5 3.9-1.4 5.4-.5-6.2-5.6-9.4-13.1-9.4S11.4 23.7 10.9 29.9c-.9-1.5-1.4-3.4-1.4-5.4Z"
        fill="#7b4a2f"
      />
      <circle cx="9.8" cy="28.5" r="4.6" fill="#7b4a2f" />
      <circle cx="38.2" cy="28.5" r="4.6" fill="#7b4a2f" />
      <path d="M24 10.2c-2.9-2.8-6.6-1.8-5.7 1.4.9 3.1 4 2.8 5.7.6Z" fill="#e84b65" />
      <path d="M24 10.2c2.9-2.8 6.6-1.8 5.7 1.4-.9 3.1-4 2.8-5.7.6Z" fill="#e84b65" />
      <circle cx="24" cy="10.2" r="1.7" fill="#c93a52" />
      <circle cx="19.3" cy="27.2" r="1.7" fill="#57364e" />
      <circle cx="28.7" cy="27.2" r="1.7" fill="#57364e" />
      <circle cx="15.6" cy="31.5" r="2.2" fill="#ffb3c6" opacity=".85" />
      <circle cx="32.4" cy="31.5" r="2.2" fill="#ffb3c6" opacity=".85" />
      <path
        d="M20.4 32.2q3.6 3.2 7.2 0"
        fill="none"
        stroke="#c25a6b"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function BoyFace({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn('size-7 shrink-0', className)} aria-hidden="true">
      <circle cx="24" cy="26.5" r="13.5" fill="#ffe0c9" />
      <path
        d="M10.4 24.2c0-8.5 6.1-14.7 13.6-14.7s13.6 6.2 13.6 14.7c0 1-.1 2-.4 2.9-.9-5.8-5.9-9-13.2-9s-12.3 3.2-13.2 9c-.3-.9-.4-1.9-.4-2.9Z"
        fill="#3f5a72"
      />
      <path
        d="M27.5 11.2q3.1-1.7 3.9 1.9"
        fill="none"
        stroke="#3f5a72"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="19.3" cy="27.2" r="1.7" fill="#57364e" />
      <circle cx="28.7" cy="27.2" r="1.7" fill="#57364e" />
      <circle cx="15.8" cy="31.5" r="2" fill="#9ec9e8" opacity=".7" />
      <circle cx="32.2" cy="31.5" r="2" fill="#9ec9e8" opacity=".7" />
      <path
        d="M20.4 32.2q3.6 3.2 7.2 0"
        fill="none"
        stroke="#c25a6b"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ThemeToggle({
  value,
  onChange,
  className,
  size = 'md',
}: {
  value: ThemeChoice | null
  onChange: (theme: ThemeChoice) => void
  className?: string
  size?: ButtonSize
}) {
  return (
    <div role="radiogroup" aria-label="Colores de la app" className={cn('flex gap-2', className)}>
      <Button
        role="radio"
        aria-checked={value === 'girl'}
        variant="pink"
        size={size}
        block
        disabled={value === 'girl'}
        onClick={() => onChange('girl')}
        icon={<GirlFace />}
      >
        Niña
      </Button>
      <Button
        role="radio"
        aria-checked={value === 'boy'}
        variant="sky"
        size={size}
        block
        disabled={value === 'boy'}
        onClick={() => onChange('boy')}
        icon={<BoyFace />}
      >
        Niño
      </Button>
    </div>
  )
}
