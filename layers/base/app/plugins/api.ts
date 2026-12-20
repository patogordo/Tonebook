import type { FetchError, FetchOptions } from 'ofetch'
import { toast } from 'vue-sonner'
import { ErrorCode } from '#shared/errors/error-code'

export type ApiOptions = FetchOptions<'json'> & {
  /** `false`: sem toast de erro (quem chamou mostra). */
  toast?: boolean
  /** `false`: um 401 não leva para a tela de entrar. */
  redirectOnUnauthorized?: boolean
}

export type ApiFetch = <T = unknown>(url: string, options?: ApiOptions) => Promise<T>

const LOGIN_PATH = '/entrar'

/**
 * `$api`: `$fetch` da API com cookie (`credentials: 'include'`), `X-Device-Id`
 * e `X-Clarity-Session-Id`. Todo erro sai como `ApiError` (envelope da API) e
 * recebe o tratamento padrão:
 *
 * - 401 → `/entrar?redirect=<rota atual>`;
 * - 403 CONSENT_REQUIRED → aceite dos termos novos e a chamada é refeita;
 * - 429 → tela de espera com contagem regressiva;
 * - 503 GATEWAY_ERROR → aviso para tentar de novo;
 * - 422 com `errors[]` → nada (o formulário mostra nos campos, `useApiForm`);
 * - o resto → toast com a mensagem e o código do erro.
 *
 * Os dados de sucesso vêm no envelope: `(await $api<{ result: T }>(url)).result`.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig().public
  const forwarded = import.meta.server ? useRequestHeaders(['cookie']) : {}
  const consentPrompt = useConsentPrompt()
  const rateLimit = useRateLimitScreen()

  const raw = $fetch.create({
    baseURL: config.apiUrl || undefined,
    credentials: 'include',
    async onRequest({ options }) {
      const headers = new Headers(options.headers)
      if (forwarded.cookie) headers.set('cookie', forwarded.cookie)
      // Criado na primeira chamada: num site sem API (landing), nada vai para o localStorage.
      const id = await getDeviceId(`${config.appSlug}_device_id`)
      if (id) headers.set('X-Device-Id', id)
      const clarity = getClaritySessionId()
      if (clarity) headers.set('X-Clarity-Session-Id', clarity)
      options.headers = headers
    },
  })

  async function api<T>(url: string, options: ApiOptions = {}, retried = false): Promise<T> {
    const { toast: showToast = true, redirectOnUnauthorized = true, ...fetchOptions } = options
    try {
      return await raw<T>(url, fetchOptions as Parameters<typeof raw>[1])
    }
    catch (cause) {
      const response = (cause as FetchError).response
      const error = toApiError(cause, response?.headers.get('retry-after'))
      logger.apiError(error, { method: fetchOptions.method, url, requestId: response?.headers.get('x-request-id') })
      if (import.meta.server) throw error

      if (error.status === 401 && redirectOnUnauthorized) {
        error.notified = true
        const route = nuxtApp.$router.currentRoute.value
        if (route.path !== LOGIN_PATH) {
          await nuxtApp.runWithContext(() => navigateTo({ path: LOGIN_PATH, query: { redirect: route.fullPath } }))
        }
      }
      else if (error.code === ErrorCode.CONSENT_REQUIRED && !retried) {
        if (await consentPrompt.ask()) return api<T>(url, options, true)
        error.notified = true
      }
      else if (error.status === 429) {
        error.notified = true
        rateLimit.show(error.retryAfter, error.message)
      }
      else if (!showToast || (error.status === 422 && Object.keys(error.fieldErrors).length)) {
        // Quem chamou mostra o erro.
      }
      else if (error.code === ErrorCode.GATEWAY_ERROR) {
        error.notified = true
        toast.warning('Um serviço que usamos não respondeu agora.', { description: 'Aguarde alguns segundos e tente de novo.' })
      }
      else {
        notifyError(error)
      }
      throw error
    }
  }

  return { provide: { api: api as ApiFetch } }
})
