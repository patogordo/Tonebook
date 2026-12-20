// Textos do editor (porte do i18n da Livtra, só em português do Brasil). Chave com pontos, `{{nome}}` para
// interpolar e `defaultValue` para o que vem dos dados do protocolo (nome de efeito, parâmetro, modelo).
import messages from '~/i18n/pt-BR.json'

export type TextVars = Record<string, string | number | null | undefined> & { defaultValue?: string }

export function t(key: string, vars: TextVars = {}): string {
  let node: unknown = messages
  for (const part of key.split('.')) node = (node as Record<string, unknown> | null | undefined)?.[part]
  const text = typeof node === 'string' && node ? node : (vars.defaultValue ?? key)
  return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) => String(vars[name] ?? match))
}
