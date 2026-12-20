/**
 * Versões dos documentos legais. Mudou o texto de um documento? Suba a versão
 * aqui: o aceite antigo deixa de valer e a pessoa aceita de novo (termos e
 * privacidade no próximo acesso; cookies no banner).
 */
export const LEGAL_VERSIONS = {
  terms: '2026-12-19',
  privacy: '2026-12-19',
  cookies: '2026-12-19',
} as const

export type LegalDocument = keyof typeof LEGAL_VERSIONS

/** Categorias de cookies do banner. `necessary` não pode ser recusada. */
export const COOKIE_CATEGORIES = ['necessary', 'analytics'] as const
export type CookieCategory = (typeof COOKIE_CATEGORIES)[number]

export const COOKIE_CATEGORY_LABELS: Record<CookieCategory, { name: string, description: string }> = {
  necessary: {
    name: 'Necessários',
    description: 'Fazem o site funcionar: guardam esta escolha e o tema, mantêm a sessão quando há login, protegem contra fraude e avisam o time quando algo quebra (Sentry, sem dados pessoais).',
  },
  analytics: {
    name: 'Análise de uso',
    description: 'Microsoft Clarity: mapas de clique e gravações de sessão com os campos mascarados, para entender onde as pessoas travam.',
  },
}

export type CookieChoice = Record<CookieCategory, boolean> & { version: string, decided_at: string }
