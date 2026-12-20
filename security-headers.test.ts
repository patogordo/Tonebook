import assert from 'node:assert/strict'
import { test } from 'node:test'
import { contentSecurityPolicy, securityHeaders } from './security-headers.ts'

const directive = (csp: string, name: string) => csp.split('; ').find(part => part.startsWith(`${name} `)) ?? ''

test('sem variáveis, a CSP só libera a própria origem, o Clarity e o Turnstile', () => {
  const csp = contentSecurityPolicy({})
  assert.equal(directive(csp, 'connect-src'), `connect-src 'self' https://*.clarity.ms https://c.bing.com`)
  assert.equal(directive(csp, 'form-action'), `form-action 'self'`)
  assert.match(csp, /frame-ancestors 'none'/)
})

test('o DSN do Sentry entra pela origem', () => {
  const csp = contentSecurityPolicy({ NUXT_PUBLIC_SENTRY_DSN: 'https://chave@o123.ingest.us.sentry.io/456' })
  assert.match(directive(csp, 'connect-src'), / https:\/\/o123\.ingest\.us\.sentry\.io$/)
})

test('DSN inválido ou sem HTTPS não abre a CSP', () => {
  assert.equal(contentSecurityPolicy({ NUXT_PUBLIC_SENTRY_DSN: 'não é url' }), contentSecurityPolicy({}))
  assert.equal(contentSecurityPolicy({ NUXT_PUBLIC_SENTRY_DSN: 'http://o1.ingest.sentry.io/1' }), contentSecurityPolicy({}))
})

test('a página pode usar câmera, microfone, captura da aba, MIDI e Bluetooth (pedaleira e gravação)', () => {
  const policy = securityHeaders({})['Permissions-Policy']
  for (const feature of ['camera', 'microphone', 'display-capture', 'midi', 'bluetooth']) assert.match(policy, new RegExp(`${feature}=\\(self\\)`))
})

test('nenhum valor tem aspas duplas', () => {
  for (const value of Object.values(securityHeaders({}))) assert.doesNotMatch(value, /"/)
})
