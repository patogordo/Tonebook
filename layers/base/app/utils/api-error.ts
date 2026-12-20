import type { ApiErrorBody, ErrorCodeValue } from '#shared/errors/error-code'

/**
 * Erro de uma chamada à API, já no formato do envelope (`ApiErrorBody`).
 * `notified` diz se o `$api` já mostrou algo à pessoa (toast, tela de espera,
 * redirecionamento): quem chamou não precisa repetir.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCodeValue | 'NETWORK_ERROR'
  readonly id: string | null
  readonly errors: string[]
  readonly retryAfter: number | null
  notified = false

  constructor(input: { status: number, code: ApiError['code'], message: string, id?: string | null, errors?: string[], retryAfter?: number | null }) {
    super(input.message)
    this.name = 'ApiError'
    this.status = input.status
    this.code = input.code
    this.id = input.id ?? null
    this.errors = input.errors ?? []
    this.retryAfter = input.retryAfter ?? null
  }

  /** `errors[]` da API (`"campo": mensagem`) como `{ campo: mensagem }`. */
  get fieldErrors(): Record<string, string> {
    const fields: Record<string, string> = {}
    for (const line of this.errors) {
      const match = /^"([^"]+)":\s*(.+)$/.exec(line)
      if (match && match[1] !== 'auth_code') fields[match[1]!] ??= match[2]!
    }
    return fields
  }
}

const isBody = (value: unknown): value is Partial<ApiErrorBody> =>
  !!value && typeof value === 'object' && typeof (value as ApiErrorBody).code === 'string'

/**
 * Converte qualquer erro (do `$fetch`, do cliente do Better Auth ou de rede)
 * em `ApiError`. O cliente do Better Auth devolve `{ status, ...corpo }`.
 */
export function toApiError(error: unknown, retryAfterHeader?: string | null): ApiError {
  if (error instanceof ApiError) return error
  // O `useAsyncData` embrulha o erro num NuxtError; o original fica em `cause`.
  const cause = (error as { cause?: unknown } | null)?.cause
  if (cause instanceof ApiError) return cause
  const source = error as { data?: unknown, status?: number, statusCode?: number, response?: { status?: number } } | null
  const body = isBody(source?.data) ? source.data : isBody(source) ? source : null
  const status = Number(body?.status_code ?? source?.status ?? source?.statusCode ?? source?.response?.status ?? 0)

  if (!status) {
    return new ApiError({ status: 0, code: 'NETWORK_ERROR', message: 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.' })
  }

  const header = Number(retryAfterHeader)
  return new ApiError({
    status,
    code: (body?.code ?? (status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'UNKNOWN_ERROR')) as ErrorCodeValue,
    message: body?.message || (status >= 500 ? 'Algo deu errado do nosso lado. Tente de novo em instantes.' : 'Não foi possível concluir a ação.'),
    id: body?.id ?? null,
    errors: Array.isArray(body?.errors) ? body.errors : [],
    retryAfter: body?.retry_after ?? (Number.isFinite(header) && header > 0 ? header : null),
  })
}
