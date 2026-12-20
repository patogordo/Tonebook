import * as Sentry from '@sentry/nuxt'
import type { ApiError } from './api-error'
import { getClaritySessionId } from './clarity-session'

/**
 * Logs do navegador no mesmo espírito da API: vai para o Sentry o que pede
 * ação (5xx, falha de rede, exceção inesperada). 4xx esperado (validação,
 * login errado, permissão, limite) não vai.
 */
export const logger = {
  apiError(error: ApiError, request: { method?: string, url: string, requestId?: string | null }) {
    if (import.meta.server) return
    if (error.status !== 0 && error.status < 500) return
    Sentry.withScope((scope) => {
      scope.setTag('kind', error.status ? 'api' : 'network')
      scope.setTag('api_code', error.code)
      scope.setTag('request_id', request.requestId ?? error.id ?? undefined)
      const clarity = getClaritySessionId()
      if (clarity) scope.setTag('clarity_session_id', clarity)
      scope.setContext('request', { method: request.method ?? 'GET', url: request.url.split('?')[0], status: error.status })
      scope.setFingerprint(['api', String(error.status), error.code, request.url.split('?')[0]!])
      Sentry.captureException(error)
    })
  },

  error(message: string, cause?: unknown, extra?: Record<string, unknown>) {
    if (import.meta.server) return
    Sentry.withScope((scope) => {
      const clarity = getClaritySessionId()
      if (clarity) scope.setTag('clarity_session_id', clarity)
      if (extra) scope.setExtras(extra)
      Sentry.captureException(cause ?? new Error(message), { data: { message } } as never)
    })
  },
}
