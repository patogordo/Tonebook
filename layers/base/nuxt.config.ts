import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/**
 * Camada base: UI (shadcn-vue + Tailwind 4), páginas legais, banner de
 * cookies, Clarity com consentimento, Sentry no navegador, cliente da API
 * (`$api`) e tratamento de erros. Não depende de rotas de conta: serve ao
 * template de landing page e ao front separado também.
 *
 * Depende de `shared/` do projeto: `errors/error-code.ts`, `legal.ts` e
 * `validation/zod-pt-br.ts`.
 */
export default defineNuxtConfig({
  modules: ['shadcn-nuxt', '@nuxt/fonts', '@nuxt/icon', '@nuxtjs/turnstile', '@sentry/nuxt/module'],

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        // Mesma cor do `--background` de cada tema (main.css).
        { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#fcfdff' },
        { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0c0f12' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      script: [{
        // Tema antes da primeira pintura (sem piscar): escolha salva ou a do sistema.
        tagPosition: 'head',
        innerHTML: `try{var t=localStorage.getItem('theme');if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`,
      }],
    },
  },

  css: ['vue-sonner/style.css', here('./app/assets/css/main.css')],

  runtimeConfig: {
    public: {
      appName: process.env.APP_NAME || 'Acme',
      /** Prefixo dos cookies e chaves locais (`<appSlug>_consent`). */
      appSlug: process.env.APP_SLUG || 'acme',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      /** Vazio: a API está na mesma origem. */
      apiUrl: '',
      supportEmail: process.env.SUPPORT_EMAIL || '',
      clarityProjectId: '',
      sentry: { dsn: '', environment: process.env.APP_ENV || 'development', tracesSampleRate: 0 },
      turnstile: { siteKey: '' },
      legal: {
        companyName: 'Acme Tecnologia Ltda.',
        companyDocument: '00.000.000/0001-00',
        address: '',
        privacyEmail: 'privacidade@example.com',
        dpoName: '',
      },
      /** Prova do consentimento de cookies. Vazio desliga o envio. */
      consentEndpoint: '/api/v1/consents/visitor',
    },
  },
  sourcemap: { client: 'hidden' },
  vite: { plugins: [tailwindcss()] },

  fonts: {
    // Baixadas no build e servidas daqui (o navegador não fala com o Google).
    families: [
      { name: 'Geist', provider: 'google', weights: [400, 500, 600, 700] },
      { name: 'Geist Mono', provider: 'google', weights: [400, 500] },
    ],
  },

  icon: {
    // Ícones dinâmicos (ex.: os da auditoria) servidos pelo próprio app, fora de /api.
    serverBundle: { collections: ['lucide'] },
    localApiEndpoint: '/_nuxt_icon',
    fallbackToApi: false,
  },

  sentry: {
    // Só o navegador: a API tem o próprio Sentry (@sentry/node). Sem
    // `sentry.server.config.ts`, o módulo não liga nada no servidor.
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    telemetry: false,
  },

  shadcn: { prefix: '', componentDir: here('./app/components/ui') },
})
