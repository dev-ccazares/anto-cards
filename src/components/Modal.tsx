import { useEffect, useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../utils/cn'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  hideClose?: boolean
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
} as const

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  hideClose = false,
}: ModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 px-[max(.5rem,env(safe-area-inset-left),env(safe-area-inset-right))] pb-[max(.5rem,env(safe-area-inset-bottom))] pt-[max(.5rem,env(safe-area-inset-top))] backdrop-blur-[2px] sm:p-6"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          'animate-fade-up max-h-full min-w-0 w-full overflow-y-auto overscroll-contain rounded-3xl bg-white px-3.5 py-3 shadow-[0_18px_60px_rgba(87,54,78,0.28)] sm:rounded-[2rem] sm:p-7',
          sizeClasses[size],
        )}
      >
        {(title || !hideClose) && (
          <div className="mb-2 flex items-start justify-between gap-2 sm:mb-4">
            {title ? (
              <h2 id={titleId} className="text-balance text-2xl font-extrabold text-ink sm:text-3xl">
                {title}
              </h2>
            ) : (
              <span />
            )}
            {!hideClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="grid size-12 shrink-0 place-items-center rounded-2xl bg-cream text-ink transition hover:bg-blush active:translate-y-0.5"
              >
                <X size={26} strokeWidth={3} />
              </button>
            )}
          </div>
        )}
        {children}
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
