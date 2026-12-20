// Estado das telas globais que o `$api` abre: o aceite dos termos novos
// (403 CONSENT_REQUIRED) e a espera por limite de tentativas (429).

let consentWaiters: ((accepted: boolean) => void)[] = []

export function useConsentPrompt() {
  const open = useState('api:consent-prompt', () => false)
  return {
    open,
    /** Abre o aceite; resolve `true` quando a pessoa aceita. */
    ask: () => new Promise<boolean>((resolve) => {
      consentWaiters.push(resolve)
      open.value = true
    }),
    settle(accepted: boolean) {
      open.value = false
      const waiters = consentWaiters
      consentWaiters = []
      waiters.forEach(resolve => resolve(accepted))
    },
  }
}

export function useRateLimitScreen() {
  const state = useState<{ until: number, message: string } | null>('api:rate-limit', () => null)
  return {
    state,
    show(seconds: number | null, message: string) {
      state.value = { until: Date.now() + Math.max(1, seconds ?? 60) * 1000, message }
    },
    close: () => {
      state.value = null
    },
  }
}
