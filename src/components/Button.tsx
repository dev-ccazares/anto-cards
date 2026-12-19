import type { ButtonHTMLAttributes, MouseEvent, ReactElement } from 'react'
import { useToastStore } from '../stores/toastStore'
import { cn } from '../utils/cn'

export type ButtonVariant =
  | 'primary'
  | 'green'
  | 'soft'
  | 'ghost'
  | 'danger'
  | 'yellow'
  | 'lilac'
  | 'pink'
  | 'sky'

export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  block?: boolean
  icon: ReactElement
  successMessage?: string
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-blush text-ink shadow-[0_5px_0_var(--color-candy)] hover:bg-blush-deep',
  green: 'bg-mint text-ink shadow-candy-green hover:bg-[#c8f0d4]',
  soft: 'bg-white text-ink shadow-[0_6px_0_var(--color-shade)] hover:bg-cream',
  ghost: 'bg-white/55 text-ink shadow-none border-2 border-white/80 hover:bg-white/80',
  danger: 'bg-[#ffd7d7] text-[#8a2f2f] shadow-[0_5px_0_#e8a0a0] hover:bg-[#ffe2e2]',
  yellow: 'bg-butter text-ink shadow-[0_5px_0_#e7d49b] hover:bg-[#fff5cf]',
  lilac: 'bg-lilac text-ink shadow-[0_5px_0_var(--color-lilac-deep)] hover:bg-[#f0eaff]',
  pink: 'bg-[#ffd0e5] text-[#a33270] shadow-[0_5px_0_#f3b6d1] hover:bg-[#ffdceb]',
  sky: 'bg-[#cfe8ff] text-[#1d618f] shadow-[0_5px_0_#a3cfef] hover:bg-[#e2f2ff]',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-11 rounded-xl px-3 py-2 text-sm',
  md: 'min-h-14 rounded-2xl px-4 py-3 text-base',
  lg: 'min-h-16 rounded-2xl px-5 py-4 text-lg',
  xl: 'min-h-20 rounded-3xl px-6 py-5 text-xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  icon,
  className,
  children,
  type = 'button',
  onClick,
  successMessage,
  ...props
}: ButtonProps) {
  const handleClick = successMessage
    ? async (event: MouseEvent<HTMLButtonElement>) => {
        await onClick?.(event)
        if (event.defaultPrevented) return
        useToastStore.getState().showToast(successMessage, icon)
      }
    : onClick

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-extrabold transition-[transform,box-shadow,background-color] duration-150 active:translate-y-[3px] active:shadow-none disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none',
        variantClasses[variant],
        sizeClasses[size],
        block && 'w-full',
        className,
      )}
      {...props}
      onClick={handleClick}
    >
      <span className="inline-flex shrink-0" aria-hidden="true">{icon}</span>
      {children}
    </button>
  )
}
