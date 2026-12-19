import { cn } from '../utils/cn'

export function LogoArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-full', className)} aria-hidden="true">
      <g transform="rotate(-14 27 34)">
        <rect
          x="12"
          y="18"
          width="27"
          height="37"
          rx="6.5"
          fill="var(--color-lilac)"
          stroke="var(--color-focus)"
          strokeWidth="3"
        />
        <path
          d="M19 28h13M19 34h9"
          stroke="var(--color-focus)"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".55"
        />
      </g>
      <g transform="rotate(9 39 33)">
        <rect
          x="25"
          y="13"
          width="28"
          height="39"
          rx="6.5"
          fill="#ffffff"
          stroke="var(--color-rose)"
          strokeWidth="3"
        />
        <path
          d="M39 44.5c-7.2-4.8-10.5-8.3-10.5-12.4a5.8 5.8 0 0 1 10.5-3.2 5.8 5.8 0 0 1 10.5 3.2c0 4.1-3.3 7.6-10.5 12.4Z"
          fill="var(--color-rose)"
        />
      </g>
    </svg>
  )
}

export function BrandMark({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-white/85 p-[14%] shadow-[0_6px_0_var(--color-shade)]',
        size === 'sm' && 'size-10 sm:size-14',
        size === 'md' && 'size-16 sm:size-20',
        size === 'lg' && 'size-28',
        className,
      )}
    >
      <LogoArt />
    </div>
  )
}

export function BrandTitle({ compact = false }: { compact?: boolean }) {
  return (
    <div className="text-center">
      <h1
        className={cn(
          'text-balance font-black leading-none tracking-tight text-berry drop-shadow-[0_2px_0_#fff]',
          compact
            ? 'text-[clamp(1.5rem,5vw,1.875rem)]'
            : 'text-[clamp(2rem,9vw,4.5rem)]',
        )}
      >
        Anto Cards
      </h1>
      <p
        className={cn(
          'mt-1 font-extrabold text-ink-soft',
          compact
            ? 'text-[clamp(0.8rem,2.4vw,1rem)]'
            : 'text-[clamp(0.85rem,2.6vw,1.5rem)]',
        )}
      >
        ¡Encuentra las parejas!
      </p>
    </div>
  )
}
