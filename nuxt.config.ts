import { securityHeaders } from './security-headers'

export default defineNuxtConfig({
  // UI, páginas legais, banner de cookies, Clarity, Sentry no navegador e validação em pt-BR,
  // do template de landing (que recebe a camada do fullstack).
  extends: ['./layers/base'],
  modules: ['@nuxt/eslint'],

  $production: {
    routeRules: {
      '/**': { headers: securityHeaders(process.env) },
      '/_nuxt/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
      '/_nuxt/builds/**': { headers: { 'cache-control': 'public, max-age=1, must-revalidate' } },
    },
  },

  // O editor fala com a pedaleira pelo Web MIDI e pelo Web Bluetooth, que só existem no navegador:
  // o app é uma SPA. O servidor só serve as páginas e a rota da IA (server/api/ia), que guarda a chave.
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/css/tonebook.css'],

  runtimeConfig: {
    // A IA que monta o preset (server/api/ia). Só no servidor. Vazias aqui de propósito: o que estiver no
    // process.env no build entraria no .output. A rota lê AI_* (ou NUXT_AI_*) quando o servidor sobe.
    ai: { apiKey: '', baseUrl: '', models: '', visionModels: '' },
    public: {
      appName: process.env.APP_NAME || 'Tonebook',
      appSlug: process.env.APP_SLUG || 'tonebook',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3300',
      /** A rota da IA está na mesma origem. */
      apiUrl: '',
      /** Sem banco: a escolha de cookies fica só no navegador. */
      consentEndpoint: '',
    },
  },
  compatibilityDate: '2026-10-01',

  nitro: {
    prerender: { routes: ['/', '/ia', '/privacidade', '/termos', '/cookies', '/robots.txt', '/sitemap.xml'], failOnError: true },
    typescript: { tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } } },
  },

  // O protocolo (packages/protocol, vindo da Livtra) foi escrito sem noUncheckedIndexedAccess, que o Nuxt liga.
  typescript: {
    strict: true,
    tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } },
    sharedTsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } },
  },
  eslint: { config: { stylistic: { braceStyle: 'stroustrup' } } },
  // Os mapas de código vão para o Sentry (com SENTRY_AUTH_TOKEN) e saem do site publicado.
  sentry: { sourcemaps: { delete: true } },
})
