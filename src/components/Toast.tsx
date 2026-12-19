import { X } from 'lucide-react'
import { TOAST_DURATION_MS, useToastStore } from '../stores/toastStore'

export function Toast() {
  const toast = useToastStore((state) => state.toast)
  const dismissToast = useToastStore((state) => state.dismissToast)

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[calc(5rem+var(--app-footer-height))] z-[60] flex justify-center lg:bottom-[max(1rem,env(safe-area-inset-bottom))]">
      <div role="status" aria-live="polite" aria-atomic="true" className="w-full max-w-sm">
        {toast && (
          <div
            key={toast.id}
            className="toast-glass pointer-events-auto relative flex animate-fade-up items-center gap-3 overflow-hidden rounded-[1.6rem] border border-white/70 px-3 py-2 text-ink sm:px-4"
          >
            {toast.icon && (
              <span className="inline-flex shrink-0" aria-hidden="true">{toast.icon}</span>
            )}
            <p className="min-w-0 flex-1 text-sm font-extrabold leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Cerrar notificación"
              className="grid size-11 shrink-0 place-items-center rounded-full border border-white/60 bg-white/30 text-ink transition hover:bg-white/55 active:bg-blush/60 focus-visible:outline-berry"
            >
              <X size={18} aria-hidden="true" />
            </button>
            <div
              className="pointer-events-none absolute inset-x-5 bottom-0 h-0.5 overflow-hidden rounded-full bg-ink/10"
              aria-hidden="true"
            >
              <span
                className="toast-countdown block h-full origin-left rounded-full bg-white/80"
                style={{ animationDuration: `${TOAST_DURATION_MS}ms` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
