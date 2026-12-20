/**
 * Códigos de erro da API. Todo `throw new HttpException(...)` precisa de um
 * `code` específico: o front decide o que fazer pelo código, nunca pelo texto.
 *
 * | Código                    | Uso típico                                          | HTTP |
 * | ------------------------- | --------------------------------------------------- | ---- |
 * | VALIDATION_ERROR          | Corpo, query ou parâmetro inválido (zod)            | 422  |
 * | INVALID_CREDENTIALS       | E-mail ou senha incorretos                          | 401  |
 * | SESSION_EXPIRED           | Sessão ausente, expirada ou revogada                | 401  |
 * | INVALID_TOKEN             | Chave de API ou token de serviço inválido           | 401  |
 * | USER_CONTEXT_MISSING      | Rota protegida sem usuário no contexto              | 401  |
 * | PERMISSION_DENIED         | Papel ou permissão insuficiente                     | 403  |
 * | EMAIL_NOT_VERIFIED        | Login com e-mail ainda não confirmado               | 403  |
 * | ACCOUNT_BLOCKED           | Conta bloqueada por um administrador                | 403  |
 * | CONSENT_REQUIRED          | Aceite da versão atual dos termos pendente          | 403  |
 * | CAPTCHA_ERROR             | Desafio anti-robô ausente ou inválido               | 403  |
 * | RESOURCE_NOT_FOUND        | Recurso ou rota inexistente                         | 404  |
 * | EMAIL_ALREADY_IN_USE      | E-mail já cadastrado                                | 409  |
 * | CONFLICT                  | Estado do recurso não permite a ação                | 409  |
 * | LINK_EXPIRED              | Link de verificação ou de redefinição expirado      | 410  |
 * | PAYLOAD_TOO_LARGE         | Corpo maior que o limite da rota                    | 413  |
 * | UNSUPPORTED_MEDIA_TYPE    | Corpo que não é JSON numa rota JSON                 | 415  |
 * | TOO_MANY_REQUESTS         | Limite de requisições atingido (bloqueio)           | 429  |
 * | FEATURE_FLAG_DISABLED     | Funcionalidade desligada                            | 503  |
 * | GATEWAY_ERROR             | Falha em serviço externo (e-mail, SMS, fila, AWS)   | 503  |
 * | INTERNAL_SERVER_ERROR     | Erro inesperado (padrão do tratador)                | 500  |
 * | UNKNOWN_ERROR             | Não usar: só o tratador recorre a ele               | -    |
 *
 * Nunca responda 502 ou 504: a Cloudflare troca o corpo dessas respostas pela
 * página dela e o JSON se perde. Use 503 com `GATEWAY_ERROR`.
 */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  USER_CONTEXT_MISSING: 'USER_CONTEXT_MISSING',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  ACCOUNT_BLOCKED: 'ACCOUNT_BLOCKED',
  CONSENT_REQUIRED: 'CONSENT_REQUIRED',
  CAPTCHA_ERROR: 'CAPTCHA_ERROR',
  RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
  EMAIL_ALREADY_IN_USE: 'EMAIL_ALREADY_IN_USE',
  CONFLICT: 'CONFLICT',
  LINK_EXPIRED: 'LINK_EXPIRED',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  FEATURE_FLAG_DISABLED: 'FEATURE_FLAG_DISABLED',
  GATEWAY_ERROR: 'GATEWAY_ERROR',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode]

/** Formato de todo erro da API (`server/error.ts`). */
export interface ApiErrorBody {
  /** Id da requisição (o mesmo do cabeçalho `x-request-id`). */
  id: string
  code: ErrorCodeValue
  message: string
  status_code: number
  timestamp: string
  path: string
  /** `false` só em erro inesperado (500). */
  handled: boolean
  /** Um por campo, no formato `"campo": mensagem`. */
  errors: string[]
  /** Em 429: segundos até liberar (também no cabeçalho `Retry-After`). */
  retry_after?: number
}
