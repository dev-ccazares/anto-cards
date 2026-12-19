import { RefreshCw } from 'lucide-react'
import { Button } from '../../components/Button'
import { usePwaStore } from '../../stores/pwaStore'
import { useToastStore } from '../../stores/toastStore'

/** Manual check that compares the running build with the published one. */
export function UpdateCheck({ className }: { className?: string }) {
  const checking = usePwaStore((state) => state.checking)
  const checkNow = usePwaStore((state) => state.checkNow)

  const handleCheck = async () => {
    const result = await checkNow()
    const { showToast } = useToastStore.getState()
    if (result.status === 'current') {
      showToast(`Ya tienes la última versión (${result.version}).`, <RefreshCw size={18} />)
    } else if (result.status === 'error') {
      showToast(result.message)
    } else {
      showToast('Hay una versión nueva. Actualizando…', <RefreshCw size={18} />)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={checking}
      onClick={() => void handleCheck()}
      icon={
        <RefreshCw
          size={16}
          className={checking ? 'motion-safe:animate-spin' : undefined}
        />
      }
      className={className}
    >
      {checking ? 'Buscando versión nueva…' : 'Buscar actualización'}
    </Button>
  )
}
