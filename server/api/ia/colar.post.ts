/**
 * Resposta de outra IA (ChatGPT, Claude, Gemini…) colada na tela, depois do "Copiar prompt": acha os blocos JSON
 * dos timbres e confere cada um como o propor_timbre da nossa IA. Não chama modelo nenhum, então vale mesmo sem a
 * chave da IA configurada. Devolve `{ text, proposals, errors }`.
 */
import { checkOrigin, rateLimit } from '../../utils/ia/request'
import { pastedAnswer } from '../../utils/ia/turn'

/** Uma resposta com quatro timbres tem menos de 10 mil; o limite segura a busca de JSON, que é quadrática no pior caso. */
const MAX_CHARS = 20_000

export default defineEventHandler(async (event) => {
  const refusal = checkOrigin({
    origin: getRequestHeader(event, 'origin'),
    secFetchSite: getRequestHeader(event, 'sec-fetch-site'),
    host: getRequestHost(event, { xForwardedHost: true }),
  }) ?? rateLimit(getRequestIP(event, { xForwardedFor: true }) ?? 'sem-ip')
  if (refusal) {
    setResponseStatus(event, refusal.status)
    return { code: refusal.code, message: refusal.message, status_code: refusal.status, errors: [] }
  }
  // Corpo bem maior que o texto permitido nem é lido.
  const body = Number(getRequestHeader(event, 'content-length') ?? 0) > MAX_CHARS * 4 ? null : await readBody<{ text?: unknown }>(event).catch(() => null)
  const text = typeof body?.text === 'string' ? body.text : ''
  if (!text.trim() || text.length > MAX_CHARS) {
    // Sem corpo (grande demais ou não JSON) também cai aqui.
    setResponseStatus(event, 422)
    return { code: 'VALIDATION_ERROR', message: text.trim() ? `A resposta colada passa de ${MAX_CHARS / 1000} mil caracteres.` : 'Cole a resposta da outra IA.', status_code: 422, errors: [] }
  }
  return pastedAnswer(text)
})
