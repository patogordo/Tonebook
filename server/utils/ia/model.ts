/**
 * Conversa com o modelo por uma API compatível com a da OpenAI (chat completions com `stream` e `tools`).
 * Padrão: o gateway da Kilo com modelos gratuitos. Trocar de provedor é trocar as variáveis AI_*.
 * Se um modelo recusa, cai ou fica mudo antes de responder, o próximo da lista assume.
 * Porte do `server/services/assistant/model.ts` do Kairós; aqui a configuração chega por parâmetro.
 */

export type ContentPart
  = | { type: 'text', text: string }
    | { type: 'image_url', image_url: { url: string } }
    | { type: 'file', file: { filename: string, file_data: string } }

export type ToolCall = { id: string, type: 'function', function: { name: string, arguments: string } }

export type ModelMessage
  = | { role: 'system', content: string }
    | { role: 'user', content: string | ContentPart[] }
    | { role: 'assistant', content: string | null, tool_calls?: ToolCall[] }
    | { role: 'tool', tool_call_id: string, content: string }

export type ModelTool = { type: 'function', function: { name: string, description: string, parameters: Record<string, unknown> } }

export interface ModelConfig {
  apiKey: string
  baseUrl: string
  models: string[]
  /** Com imagem na conversa, só modelos que enxergam (e chamam ferramentas). */
  visionModels: string[]
}

const DEFAULT_BASE_URL = 'https://api.kilo.ai/api/gateway'
const DEFAULT_MODELS = 'z-ai/glm-5.3:free,nvidia/nemotron-3-ultra-550b-a55b:free,kilo-auto/free'
const DEFAULT_VISION_MODELS = 'nvidia/nemotron-3.5-super-vl:free,openrouter/free'

const HEADER_TIMEOUT_MS = 30_000
/** Até a primeira palavra ou chamada de ferramenta (o modelo pode "pensar" em silêncio antes). */
const FIRST_OUTPUT_MS = 60_000
/** Depois da primeira saída, silêncio desse tamanho é travamento. */
const IDLE_MS = 30_000

const list = (value: string | undefined, fallback: string) => (value?.trim() || fallback).split(',').map(item => item.trim()).filter(Boolean)

/** Valores vazios caem nos padrões. */
export const modelConfig = (raw: { apiKey?: string, baseUrl?: string, models?: string, visionModels?: string }): ModelConfig => ({
  apiKey: raw.apiKey?.trim() ?? '',
  baseUrl: (raw.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, ''),
  models: list(raw.models, DEFAULT_MODELS),
  visionModels: list(raw.visionModels, DEFAULT_VISION_MODELS),
})

export class ModelUnavailableError extends Error {}

export interface StepResult {
  text: string
  toolCalls: ToolCall[]
  model: string
  /** A resposta parou no meio (queda depois de já ter escrito algo). */
  cut: boolean
}

export interface StepInput {
  messages: ModelMessage[]
  tools: ModelTool[]
  vision: boolean
  signal: AbortSignal
  onText: (text: string) => void
}

/** Um passo do modelo. `turn.ts` recebe a função por parâmetro, para os testes trocarem por um modelo falso. */
export type ModelStep = (input: StepInput) => Promise<StepResult>

type Delta = { content?: string | null, reasoning?: string | null, reasoning_content?: string | null, tool_calls?: { index: number, id?: string, function?: { name?: string, arguments?: string } }[] }

async function open(config: ModelConfig, model: string, body: object, signal: AbortSignal) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, HEADER_TIMEOUT_MS)
  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'authorization': `Bearer ${config.apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ...body, model, stream: true }),
      signal: controller.signal,
    })
    if (response.ok && response.body) return { response, controller }
    // Só o status e o começo do erro do provedor: nada da conversa nem da chave vai para o log.
    console.warn(`[IA] ${model} respondeu ${response.status}: ${(await response.text().catch(() => '')).slice(0, 200)}`)
  }
  catch (error) {
    if (signal.aborted) throw error
    console.warn(`[IA] ${model} falhou: ${(error as Error).message}`)
  }
  finally {
    clearTimeout(timer)
  }
  signal.removeEventListener('abort', abort)
  return null
}

/** Lê o SSE de um modelo; `null` se ele travou ou caiu antes de qualquer saída (dá para tentar outro). */
async function read(response: Response, controller: AbortController, onText: (text: string) => void): Promise<Omit<StepResult, 'model'> | null> {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  const calls: { id: string, name: string, arguments: string }[] = []
  let text = ''
  let buffer = ''
  let started = false
  let finished = false

  const settle = (cut: boolean) => ({ text, cut, toolCalls: calls.filter(call => call.name).map((call, index) => ({ id: call.id || `call_${index}`, type: 'function' as const, function: { name: call.name, arguments: call.arguments || '{}' } })) })

  for (;;) {
    let timer: ReturnType<typeof setTimeout> | undefined
    const chunk = await Promise.race([
      // Conexão caída (ou cancelada por quem pediu) vale como fim: o que chegou até ali decide.
      reader.read().catch(() => ({ done: true as const, value: undefined })),
      new Promise<'idle'>((resolve) => {
        timer = setTimeout(() => resolve('idle'), started ? IDLE_MS : FIRST_OUTPUT_MS)
      }),
    ]).finally(() => clearTimeout(timer))
    if (chunk === 'idle' || chunk.done) {
      if (chunk === 'idle') controller.abort()
      if (finished) return settle(false)
      // Sem o fim do modelo: com algo escrito, a resposta foi cortada; sem nada, vale tentar outro modelo.
      return text || calls.length ? settle(true) : null
    }
    buffer += decoder.decode(chunk.value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') {
        finished = true
        continue
      }
      let choice: { delta?: Delta, finish_reason?: string | null } | undefined
      try {
        choice = JSON.parse(data).choices?.[0]
      }
      catch {
        continue
      }
      if (!choice) continue
      const delta = choice.delta ?? {}
      // Pensamento conta como sinal de vida, mas não vai para a tela.
      if (delta.reasoning || delta.reasoning_content) started = true
      if (delta.content) {
        started = true
        text += delta.content
        onText(delta.content)
      }
      for (const part of delta.tool_calls ?? []) {
        started = true
        const call = (calls[part.index] ??= { id: '', name: '', arguments: '' })
        if (part.id) call.id = part.id
        if (part.function?.name) call.name += part.function.name
        if (part.function?.arguments) call.arguments += part.function.arguments
      }
      if (choice.finish_reason) finished = true
    }
  }
}

/**
 * O passo de verdade, ligado à configuração. O texto chega aos pedaços em `onText` e, no fim, vêm as chamadas
 * de ferramenta. Lança `ModelUnavailableError` quando nenhum modelo da lista respondeu.
 */
export const httpModelStep = (config: ModelConfig): ModelStep => async ({ messages, tools, vision, signal, onText }) => {
  if (!config.apiKey) throw new ModelUnavailableError('AI_API_KEY não configurada.')
  const models = vision ? config.visionModels : config.models
  const body = { messages, ...(tools.length ? { tools, tool_choice: 'auto' } : {}), max_tokens: 6000, temperature: 0.3 }
  for (const model of models) {
    const opened = await open(config, model, body, signal)
    if (!opened) continue
    const result = await read(opened.response, opened.controller, onText)
    if (signal.aborted) return { text: result?.text ?? '', toolCalls: [], cut: true, model }
    if (result) return { ...result, model }
    console.warn(`[IA] ${model} ficou sem responder; tentando o próximo.`)
  }
  throw new ModelUnavailableError('Nenhum modelo respondeu.')
}
