import type { Breadcrumb, Event } from '@sentry/nuxt'

/**
 * Limpeza do que vai ao Sentry (terceiro): sem e-mail, senha, token, código
 * ou cookie. Vale para o evento inteiro, inclusive URLs e migalhas.
 */
const SENSITIVE_KEY = /pass|senha|token|secret|authorization|cookie|api[-_]?key|captcha|otp|code|backup|email|phone|celular/i
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g
const QUERY_SECRET = /\b(token|code|key|state|email|redirect)=[^&#\s"'<>]*/gi
const REDACTED = '[removido]'

const scrubString = (value: string) => value.replace(QUERY_SECRET, `$1=${REDACTED}`).replace(EMAIL, '[e-mail]')

function scrub(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (typeof value === 'string') return scrubString(value)
  if (!value || typeof value !== 'object' || depth > 10 || seen.has(value)) return value
  seen.add(value)
  if (Array.isArray(value)) return value.map(item => scrub(item, depth + 1, seen))
  const record = value as Record<string, unknown>
  for (const key of Object.keys(record)) {
    // Ids e códigos de erro da API são necessários para depurar.
    if (SENSITIVE_KEY.test(key) && !/^(api_code|status_code|error_code)$/.test(key)) record[key] = REDACTED
    else record[key] = scrub(record[key], depth + 1, seen)
  }
  return record
}

export function scrubEvent<T extends Event>(event: T): T {
  if (event.request) {
    delete event.request.cookies
    delete event.request.data
    if (event.request.headers) {
      for (const name of Object.keys(event.request.headers)) {
        if (/cookie|authorization|x-api-key|x-captcha-response/i.test(name)) delete event.request.headers[name]
      }
    }
  }
  delete event.user
  return scrub(event) as T
}

export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  // O texto digitado em campos não vai (o Sentry guarda o seletor do clique).
  if (breadcrumb.category === 'ui.input') return null
  return scrub(breadcrumb) as Breadcrumb
}
