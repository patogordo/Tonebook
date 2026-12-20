/**
 * Cabeçalhos de segurança do site, definidos uma vez e aplicados pelo
 * `nuxt.config.ts` (servidor Node do Docker e Vercel).
 *
 * A CSP libera só o que a camada base usa: Microsoft Clarity (depois do
 * consentimento), o Sentry do DSN e o Cloudflare Turnstile. A IA passa pela
 * própria origem (`/api/ia`), então o navegador nunca fala com o provedor.
 * A Permissions-Policy deixa a página usar a câmera, o microfone e a captura
 * da aba (gravação de vídeo), o MIDI e o Bluetooth (a pedaleira).
 */
type Env = Record<string, string | undefined>

const origin = (url: string | undefined) => {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost' ? parsed.origin : ''
  }
  catch {
    return ''
  }
}

const CLARITY = ['https://*.clarity.ms', 'https://c.bing.com']
const TURNSTILE = 'https://challenges.cloudflare.com'

export function contentSecurityPolicy(env: Env): string {
  const sentry = origin(env.NUXT_PUBLIC_SENTRY_DSN)
  const directives: Record<string, string[]> = {
    'default-src': [`'self'`],
    // shortcut: 'unsafe-inline' cobre o script do tema no <head> e o window.__NUXT__ que o
    // nuxt generate escreve em cada página; para tirar, gere os hashes desses scripts no build.
    'script-src': [`'self'`, `'unsafe-inline'`, ...CLARITY, TURNSTILE],
    'style-src': [`'self'`, `'unsafe-inline'`],
    'img-src': [`'self'`, 'data:', 'blob:', ...CLARITY],
    'media-src': [`'self'`, 'blob:'],
    'font-src': [`'self'`, 'data:'],
    'connect-src': [`'self'`, ...CLARITY, sentry],
    'frame-src': [TURNSTILE],
    'form-action': [`'self'`],
    'frame-ancestors': [`'none'`],
    'base-uri': [`'self'`],
    'object-src': [`'none'`],
  }
  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources.filter(Boolean)].join(' '))
    .join('; ')
}

export function securityHeaders(env: Env): Record<string, string> {
  return {
    'Content-Security-Policy': contentSecurityPolicy(env),
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), display-capture=(self), midi=(self), bluetooth=(self), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  }
}
