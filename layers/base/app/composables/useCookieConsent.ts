import { COOKIE_CATEGORIES, type CookieCategory, type CookieChoice } from '#shared/legal'

/**
 * Escolha de cookies (LGPD). Guardada no cookie `<appSlug>_consent` por um
 * ano; vale só para a versão atual da política de cookies (`useLegalVersions`):
 * subiu a versão, o banner volta. A prova do consentimento vai para
 * `consentEndpoint` sem travar nada se falhar.
 */
export function useCookieConsent() {
  const config = useRuntimeConfig().public
  const cookie = useCookie<CookieChoice | null>(`${config.appSlug}_consent`, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    secure: config.siteUrl.startsWith('https://'),
    default: () => null,
  })
  // Espelho em estado: todos os componentes veem a mesma escolha na hora.
  const stored = useState<CookieChoice | null>('consent:choice', () => cookie.value)
  // Página pré-gerada (nuxt generate): o build não sabe a escolha de quem visita, então o
  // HTML sai sem o banner e a escolha entra depois da hidratação (sem piscar para quem já escolheu).
  const known = useState('consent:known', () => !import.meta.prerender)
  if (import.meta.client && !known.value) {
    onNuxtReady(() => {
      stored.value ??= cookie.value
      known.value = true
    })
  }
  const preferencesOpen = useState('consent:preferences', () => false)
  // Sobe quando a API grava a prova: quem lista o histórico de aceites recarrega.
  const synced = useState('consent:synced', () => 0)
  const versions = useLegalVersions()

  const choice = computed(() => (stored.value?.version === versions.value.cookies ? stored.value : null))

  function save(choices: Partial<Record<CookieCategory, boolean>>) {
    const value = Object.fromEntries(COOKIE_CATEGORIES.map(category => [category, category === 'necessary' || Boolean(choices[category])])) as Record<CookieCategory, boolean>
    const next: CookieChoice = { ...value, version: versions.value.cookies, decided_at: new Date().toISOString() }
    cookie.value = next
    stored.value = next
    preferencesOpen.value = false
    if (config.consentEndpoint) {
      $fetch(config.consentEndpoint, {
        baseURL: config.apiUrl || undefined,
        method: 'POST',
        credentials: 'include',
        body: { choices: value, version: next.version },
      }).then(() => synced.value++, () => {})
    }
  }

  return {
    known: readonly(known),
    choice,
    decided: computed(() => Boolean(choice.value)),
    allows: (category: CookieCategory) => category === 'necessary' || Boolean(choice.value?.[category]),
    save,
    acceptAll: () => save(Object.fromEntries(COOKIE_CATEGORIES.map(category => [category, true]))),
    rejectOptional: () => save({}),
    preferencesOpen,
    synced: readonly(synced),
    openPreferences: () => {
      preferencesOpen.value = true
    },
  }
}
