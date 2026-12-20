import { toast } from 'vue-sonner'
import type { ApiError } from './api-error'

/** Copia para a área de transferência e confirma com um toast. */
export async function copyText(value: string, label = 'Copiado') {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(label)
  }
  catch {
    toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.')
  }
}

/** Toast de erro com o código da requisição (copiável) para o suporte. */
export function notifyError(error: ApiError) {
  error.notified = true
  const id = error.id
  toast.error(error.message, id
    ? { description: `Código para o suporte: ${id}`, action: { label: 'Copiar código', onClick: () => copyText(id, 'Código copiado') }, duration: 10_000 }
    : undefined)
}
