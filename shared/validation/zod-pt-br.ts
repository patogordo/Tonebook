import { z } from 'zod'

/**
 * Mensagens do zod em português, no front e no
 * back. O que não está aqui cai no idioma `pt` do próprio zod.
 *
 * Basta importar este arquivo uma vez (o back importa em `server/utils/validate.ts`,
 * o front no plugin de validação).
 */
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

const NOUNS = {
  string: ['O texto', 'caractere', 'caracteres'],
  array: ['A lista', 'elemento', 'elementos'],
  set: ['O conjunto', 'elemento', 'elementos'],
  file: ['O arquivo', 'byte', 'bytes'],
} as const

const FORMATS: Record<string, string> = {
  email: 'Endereço de e-mail inválido',
  url: 'URL inválida',
  uuid: 'UUID inválido',
  datetime: 'Data e hora inválidas (formato esperado: ISO 8601)',
  date: 'Data inválida (formato esperado: AAAA-MM-DD)',
  time: 'Hora inválida (formato esperado: ISO 8601)',
  ipv4: 'Endereço IPv4 inválido',
  ipv6: 'Endereço IPv6 inválido',
  e164: 'Número de telefone inválido (formato esperado: +5511999999999)',
  regex: 'Formato inválido',
  lowercase: 'Deve estar em letras minúsculas',
  uppercase: 'Deve estar em letras maiúsculas',
}

type Issue = Parameters<NonNullable<NonNullable<Parameters<typeof z.config>[0]>['customError']>>[0]

export function ptBrErrorMap(issue: Issue): string | undefined {
  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined || issue.input === null) return 'Este campo é obrigatório'
      return `O valor deve ser do tipo ${issue.expected}`
    case 'too_small': {
      const minimum = Number(issue.minimum)
      const noun = NOUNS[issue.origin as keyof typeof NOUNS]
      if (noun) {
        if (issue.origin === 'string' && minimum === 1) return 'Este campo é obrigatório'
        const amount = plural(minimum, noun[1], noun[2])
        if (issue.exact) return `${noun[0]} deve conter exatamente ${amount}`
        return issue.inclusive ? `${noun[0]} deve conter pelo menos ${amount}` : `${noun[0]} deve conter mais de ${amount}`
      }
      if (issue.origin === 'date') return `A data deve ser a partir de ${new Date(minimum).toLocaleDateString('pt-BR')}`
      return issue.inclusive ? `O número deve ser maior ou igual a ${minimum}` : `O número deve ser maior que ${minimum}`
    }
    case 'too_big': {
      const maximum = Number(issue.maximum)
      const noun = NOUNS[issue.origin as keyof typeof NOUNS]
      if (noun) {
        const amount = plural(maximum, noun[1], noun[2])
        if (issue.exact) return `${noun[0]} deve conter exatamente ${amount}`
        return issue.inclusive ? `${noun[0]} deve conter no máximo ${amount}` : `${noun[0]} deve conter menos de ${amount}`
      }
      if (issue.origin === 'date') return `A data deve ser até ${new Date(maximum).toLocaleDateString('pt-BR')}`
      return issue.inclusive ? `O número deve ser menor ou igual a ${maximum}` : `O número deve ser menor que ${maximum}`
    }
    case 'invalid_format':
      return FORMATS[issue.format] ?? `Formato de ${issue.format} inválido`
    case 'invalid_value':
      return issue.values.length === 1
        ? `O valor deve ser ${JSON.stringify(issue.values[0])}`
        : `O valor deve ser um dos seguintes: ${issue.values.map(value => JSON.stringify(value)).join(', ')}`
    case 'unrecognized_keys':
      return issue.keys.length === 1 ? `Chave não reconhecida: ${issue.keys[0]}` : `Chaves não reconhecidas: ${issue.keys.join(', ')}`
    case 'not_multiple_of':
      return `O número deve ser múltiplo de ${issue.divisor}`
    case 'invalid_union':
      return 'Valor inválido'
    default:
      return undefined
  }
}

let configured = false

/** Liga as mensagens em português (idempotente). */
export function useZodPtBr() {
  if (configured) return
  configured = true
  z.config(z.locales.pt())
  z.config({ customError: ptBrErrorMap })
}
