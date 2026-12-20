let pending: Promise<string | null> | null = null

/**
 * Id do aparelho (`X-Device-Id`): 64 caracteres hex (sha-256 de um valor
 * aleatório), criado uma vez e guardado no localStorage. A API usa para a
 * auditoria, o alerta de acesso novo e a sessão.
 */
export function getDeviceId(storageKey: string): Promise<string | null> {
  if (import.meta.server) return Promise.resolve(null)
  pending ??= (async () => {
    try {
      const saved = localStorage.getItem(storageKey)
      if (saved && /^[a-f\d]{64}$/.test(saved)) return saved
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(crypto.randomUUID()))
      const id = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
      localStorage.setItem(storageKey, id)
      return id
    }
    catch {
      // Navegação privada sem storage ou contexto inseguro: segue sem o cabeçalho.
      return null
    }
  })()
  return pending
}
