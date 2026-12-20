import * as Sentry from '@sentry/nuxt'
import { scrubBreadcrumb, scrubEvent } from './app/utils/sentry-scrub'

// Sentry só no navegador (a API tem o próprio). Erros vão sem dados pessoais:
// nada coletado automaticamente (usuário, cookies, cabeçalhos, query), sem replay (gravaria o DOM com segredos em atributos, como o
// `otpauth://` do 2FA) e com a limpeza de `sentry-scrub.ts`.
const { sentry } = useRuntimeConfig().public

Sentry.init({
  dsn: sentry.dsn || undefined,
  enabled: Boolean(sentry.dsn),
  environment: sentry.environment,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false, httpBodies: [] },
  tracesSampleRate: Number(sentry.tracesSampleRate) || 0,
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  ignoreErrors: [
    // Ruído de navegador e extensões; nada a consertar no código.
    'ResizeObserver loop',
    'Non-Error promise rejection captured',
    'Cloudflare Turnstile',
    /^Load failed$/,
  ],
  beforeSend: event => scrubEvent(event),
  beforeSendTransaction: event => scrubEvent(event),
  beforeBreadcrumb: breadcrumb => scrubBreadcrumb(breadcrumb),
})
