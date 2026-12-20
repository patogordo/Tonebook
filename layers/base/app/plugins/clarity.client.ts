import * as Sentry from '@sentry/nuxt'

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[] }
// `@nuxt/scripts` já declara `page().clarity` com outro tipo; aqui só o que o plugin usa.
const page = () => window as unknown as { clarity?: Clarity }

/**
 * Microsoft Clarity só com consentimento de "Análise de uso". Sem
 * `NUXT_PUBLIC_CLARITY_PROJECT_ID` não faz nada. Usa a Consent API v2
 * (`consentv2`); se a pessoa retirar o consentimento, o Clarity apaga os
 * cookies dele e para de gravar.
 *
 * O id da sessão (metadata do Clarity) vai no cabeçalho `X-Clarity-Session-Id`
 * e como tag no Sentry, para achar a gravação de um erro.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const projectId = useRuntimeConfig().public.clarityProjectId
  if (!projectId) return
  const consent = useCookieConsent()
  let loaded = false

  const readSession = () => page().clarity?.('metadata', (metadata: { sessionId?: unknown } | undefined) => {
    const id = typeof metadata?.sessionId === 'string' ? metadata.sessionId : undefined
    setClaritySessionId(id)
    Sentry.setTag('clarity_session_id', id)
  })

  function load() {
    const clarity = Object.assign((...args: unknown[]) => {
      (clarity.q ??= []).push(args)
    }, { q: [] as unknown[] })
    page().clarity ??= clarity
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`
    document.head.appendChild(script)
    loaded = true
  }

  function apply(granted: boolean) {
    if (granted && !loaded) load()
    if (!loaded) return
    page().clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: granted ? 'granted' : 'denied' })
    if (granted) return readSession()
    page().clarity?.('consent', false)
    setClaritySessionId(undefined)
    Sentry.setTag('clarity_session_id', undefined)
  }

  nuxtApp.hook('app:mounted', () => {
    watch(() => consent.allows('analytics'), apply, { immediate: true })
    // A sessão do Clarity pode virar (inatividade): confere a cada troca de rota.
    nuxtApp.$router.afterEach(() => {
      if (loaded && consent.allows('analytics')) readSession()
    })
  })
})
