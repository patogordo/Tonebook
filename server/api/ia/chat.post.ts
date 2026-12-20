/**
 * Conversa com a IA que monta o preset. Sem estado: a tela manda o histórico, o timbre do editor e os anexos da
 * última mensagem; a resposta vem em SSE (`text/event-stream`), um JSON `IaEvent` por linha `data:`.
 * Erro antes do stream sai em JSON `{ code, message, status_code, errors }`, como a camada base espera.
 */
import type { H3Event } from 'h3'
import { IA_LIMITS } from '#shared/ia'
import { httpModelStep, modelConfig } from '../../utils/ia/model'
import { conversation } from '../../utils/ia/prompt'
import { checkOrigin, rateLimit, readChatRequest, tooBig, type Refusal } from '../../utils/ia/request'
import { runTurn, sseStream } from '../../utils/ia/turn'

function reject(event: H3Event, refusal: Refusal) {
  setResponseStatus(event, refusal.status)
  if (refusal.retryAfter) setResponseHeader(event, 'retry-after', refusal.retryAfter)
  return { code: refusal.code, message: refusal.message, status_code: refusal.status, errors: refusal.errors ?? [], ...(refusal.retryAfter ? { retry_after: refusal.retryAfter } : {}) }
}

export default defineEventHandler(async (event) => {
  const origin = checkOrigin({
    origin: getRequestHeader(event, 'origin'),
    secFetchSite: getRequestHeader(event, 'sec-fetch-site'),
    host: getRequestHost(event, { xForwardedHost: true }),
  })
  if (origin) return reject(event, origin)
  const limited = rateLimit(getRequestIP(event, { xForwardedFor: true }) ?? 'sem-ip')
  if (limited) return reject(event, limited)

  // A chave é lida quando o servidor sobe (AI_* ou NUXT_AI_*), nunca no build: ver runtimeConfig no nuxt.config.
  const ai = useRuntimeConfig(event).ai
  const config = modelConfig({
    apiKey: ai.apiKey || process.env.AI_API_KEY,
    baseUrl: ai.baseUrl || process.env.AI_BASE_URL,
    models: ai.models || process.env.AI_MODELS,
    visionModels: ai.visionModels || process.env.AI_VISION_MODELS,
  })
  if (!config.apiKey) return reject(event, { ok: false, status: 503, code: 'FEATURE_FLAG_DISABLED', message: 'A IA ainda não foi configurada neste servidor.' })

  if (Number(getRequestHeader(event, 'content-length') ?? 0) > IA_LIMITS.bodyBytes) return reject(event, tooBig())
  const request = readChatRequest((await readRawBody(event, 'utf8')) ?? '')
  if (!request.ok) return reject(event, request)
  const { input } = request

  // Resposta terminada fecha também: só é queda quando o fim ainda não foi escrito.
  const abort = new AbortController()
  event.node.res.on('close', () => {
    if (!event.node.res.writableFinished) abort.abort()
  })
  setResponseHeaders(event, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' })
  return sendStream(event, sseStream(async (send, signal) => {
    const reply = await runTurn({
      messages: conversation(input, input.files),
      vision: input.vision,
      ctx: { tone: input.tone, presetName: input.presetName },
      step: httpModelStep(config),
      send,
      signal,
    })
    send({ type: 'done', reply })
  }, abort))
})
