/**
 * Uma resposta da IA: chama o modelo, roda as ferramentas que ele pedir e repete até ele responder em texto ou
 * entregar um timbre conferido. Modelo gratuito às vezes escreve o JSON do timbre no texto em vez de chamar a
 * ferramenta: o JSON é tirado do texto e passa pela mesma conferência.
 */
import type { IaEvent, IaProposal, IaReply, IaStep } from '../../../shared/ia'
import { TONE_BLOCK_IDS } from '../../../shared/tone'
import { ModelUnavailableError, type ModelMessage, type ModelStep } from './model'
import { callTool, modelTools, toolLabel, type ToolContext } from './tools'

/** Chamadas ao modelo numa resposta. A última não oferece ferramenta: precisa responder. */
export const MAX_STEPS = 6
const MAX_TOOL_RESULT = 20_000

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Objetos e listas JSON completos dentro de um texto, com a posição de cada um. */
export function jsonIn(text: string): { value: unknown, start: number, end: number }[] {
  const found: { value: unknown, start: number, end: number }[] = []
  const opening = /[[{]/g
  for (let match = opening.exec(text); match; match = opening.exec(text)) {
    const start = match.index
    let depth = 0
    let inString = false
    for (let index = start; index < text.length; index++) {
      const char = text[index]
      if (inString) {
        if (char === '\\') index++
        else if (char === '"') inString = false
      }
      else if (char === '"') inString = true
      else if (char === '{' || char === '[') depth++
      else if ((char === '}' || char === ']') && --depth === 0) {
        try {
          found.push({ value: JSON.parse(text.slice(start, index + 1)), start, end: index + 1 })
          opening.lastIndex = index + 1
        }
        catch {
          // Não era JSON (chave solta no texto): segue do próximo "{" ou "[".
        }
        break
      }
    }
  }
  return found
}

const looksLikeTone = (value: unknown) => isObject(value) && Object.keys(value).length > 0 && Object.keys(value).every(key => TONE_BLOCK_IDS.includes(key))

/** `[{ "bloco": "amp", "typeId": 5, "params": {…} }, …]`, outro jeito que modelo escreve, vira `{ amp: {…} }`. */
const fromList = (value: unknown) => Array.isArray(value) && value.length && value.every(item => isObject(item) && typeof (item.bloco ?? item.block) === 'string')
  ? Object.fromEntries(value.map(item => [item.bloco ?? item.block, item]))
  : value

/** Os argumentos de `propor_timbre` a partir do JSON que o modelo escreveu, no formato novo, no antigo (title/parts) ou só o timbre. */
export function proposalArgsFrom(raw: unknown): Record<string, unknown> | null {
  const value = fromList(raw)
  if (!isObject(value)) return null
  const args = isObject(value.arguments) ? value.arguments : value // { "name": "propor_timbre", "arguments": {…} }
  const part = Array.isArray(args.parts) && isObject(args.parts[0]) ? args.parts[0] : args
  const tone = fromList(part.timbre ?? part.tone) ?? (looksLikeTone(part) ? part : null)
  if (!isObject(tone) && typeof tone !== 'string') return null
  const text = (...values: unknown[]) => values.find(item => typeof item === 'string') as string | undefined
  return {
    titulo: text(args.titulo, args.title) ?? '',
    artista: text(args.artista, args.artist) ?? '',
    parte: text(part.parte, part.part, part === args ? undefined : part.name) ?? '',
    nome_no_pedal: text(part.nome_no_pedal, args.nome_no_pedal) ?? '',
    dica: text(part.dica, part.hint, args.dica, args.hint) ?? '',
    timbre: tone,
  }
}

/** Tira as cercas de código que sobraram vazias e as linhas em branco repetidas. */
const tidy = (text: string) => text.replace(/```[a-z]*\s*```/gi, '').replace(/\n{3,}/g, '\n\n').trim()

/** O primeiro timbre escrito no texto e o texto sem ele (e sem a cerca de código que sobrar vazia). */
export function proposalInText(text: string) {
  for (const item of jsonIn(text)) {
    const args = proposalArgsFrom(item.value)
    if (!args) continue
    return { args, rest: tidy(`${text.slice(0, item.start)}${text.slice(item.end)}`) }
  }
  return null
}

/** Até quantos timbres uma resposta colada traz (uma música tem no máximo 4 partes). */
const MAX_PASTED = 4

/**
 * A resposta de outra IA colada na tela: cada timbre escrito nela (um bloco JSON por parte, ou uma lista deles)
 * passa pela mesma conferência do propor_timbre. Devolve o texto sem os blocos, os timbres certos e os erros.
 */
export function pastedAnswer(text: string) {
  const proposals: IaProposal[] = []
  const errors: string[] = []
  let rest = text
  for (const item of jsonIn(text).toReversed()) {
    const values = proposalArgsFrom(item.value) ? [item.value] : Array.isArray(item.value) ? item.value : []
    const list = values.map(proposalArgsFrom).filter(args => args !== null)
    if (!list.length) continue
    rest = `${rest.slice(0, item.start)}${rest.slice(item.end)}`
    for (const args of list.toReversed()) {
      const outcome = callTool({ tone: null, presetName: null }, 'propor_timbre', args)
      if (outcome.ok && outcome.proposal) proposals.unshift(outcome.proposal)
      else if (!outcome.ok) errors.unshift(`${args.parte || args.titulo || 'Timbre'}: ${outcome.error.replace('chame propor_timbre de novo', 'mande o JSON de novo')}`)
    }
  }
  return { text: tidy(rest), proposals: proposals.slice(0, MAX_PASTED), errors }
}

export interface TurnInput {
  messages: ModelMessage[]
  vision: boolean
  ctx: ToolContext
  step: ModelStep
  send: (event: IaEvent) => void
  signal: AbortSignal
}

const DEFAULT_TEXT = 'Montei o timbre abaixo. Confira o resumo e escolha o que fazer com ele.'

export async function runTurn({ messages: base, vision, ctx, step: modelStep, send, signal }: TurnInput): Promise<IaReply> {
  const messages = [...base]
  const steps: IaStep[] = []
  const proposals: IaProposal[] = []
  let model: string | undefined
  const done = (text: string, extra: Partial<IaReply> = {}): IaReply => ({ text: text.trim() || (proposals.length ? DEFAULT_TEXT : ''), steps, proposals, model, ...extra })
  const propose = (proposal: IaProposal) => {
    proposals.push(proposal)
    send({ type: 'proposal', proposal })
  }

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const answer = await modelStep({ messages, tools: step === MAX_STEPS - 1 ? [] : modelTools, vision, signal, onText: text => send({ type: 'delta', text }) })
      model = answer.model
      if (signal.aborted) return done(answer.text, answer.text ? {} : { error: 'Resposta interrompida.' })

      if (!answer.toolCalls.length) {
        const written = proposalInText(answer.text)
        if (!written) return done(answer.text, answer.text.trim() || proposals.length ? {} : { error: 'A IA não conseguiu responder. Tente de novo.' })
        const label = toolLabel('propor_timbre')
        send({ type: 'tool', tool: 'propor_timbre', label, status: 'running' })
        const outcome = callTool(ctx, 'propor_timbre', written.args)
        steps.push({ kind: 'tool', tool: 'propor_timbre', label, ok: outcome.ok })
        send({ type: 'tool', tool: 'propor_timbre', label, status: outcome.ok ? 'done' : 'error' })
        if (outcome.ok && outcome.proposal) {
          propose(outcome.proposal)
          return done(written.rest)
        }
        // O JSON do texto veio com erro: devolve como aviso para a próxima tentativa corrigir.
        messages.push({ role: 'assistant', content: answer.text })
        messages.push({ role: 'user', content: `[Aviso do sistema, não é a pessoa escrevendo] ${outcome.ok ? 'O timbre não veio.' : outcome.error}\nChame a ferramenta propor_timbre com o timbre corrigido.` })
        continue
      }

      messages.push({ role: 'assistant', content: answer.text || null, tool_calls: answer.toolCalls })
      if (answer.text.trim()) steps.push({ kind: 'text', text: answer.text.trim() })
      let pending = false
      for (const call of answer.toolCalls) {
        const name = call.function.name
        const label = toolLabel(name)
        send({ type: 'tool', tool: name, label, status: 'running' })
        const outcome = callTool(ctx, name, call.function.arguments)
        if (outcome.ok && outcome.proposal) propose(outcome.proposal)
        if (name === 'propor_timbre' && !outcome.ok) pending = true
        const content = outcome.ok ? JSON.stringify(outcome.value) : `Erro: ${outcome.error}`
        messages.push({ role: 'tool', tool_call_id: call.id, content: content.length > MAX_TOOL_RESULT ? `${content.slice(0, MAX_TOOL_RESULT)}… [cortado]` : content })
        steps.push({ kind: 'tool', tool: name, label, ok: outcome.ok })
        send({ type: 'tool', tool: name, label, status: outcome.ok ? 'done' : 'error' })
      }
      // Timbre entregue e nada para corrigir: a resposta é o texto que veio junto (o cartão fala o resto).
      if (proposals.length && !pending) return done(answer.text)
    }
    return done('', proposals.length ? {} : { error: 'A IA não conseguiu montar um timbre válido. Tente pedir de outro jeito.' })
  }
  catch (error) {
    if (error instanceof ModelUnavailableError) return done('', { error: 'A IA está fora do ar agora. Tente de novo em alguns minutos.' })
    if (signal.aborted) return done('', { error: 'Resposta interrompida.' })
    throw error
  }
}

/**
 * Resposta em SSE: cada evento é uma linha `data:` com JSON. Cancelar o stream (a pessoa fechou a aba ou
 * parou) aborta o trabalho. Comentários a cada 10 s mantêm a conexão viva enquanto o modelo pensa.
 */
export function sseStream(work: (send: (event: IaEvent) => void, signal: AbortSignal) => Promise<void>, abort = new AbortController()) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controller) {
      let open = true
      const write = (chunk: string) => {
        if (!open) return
        try {
          controller.enqueue(encoder.encode(chunk))
        }
        catch {
          open = false
        }
      }
      const keepalive = setInterval(() => write(': ...\n\n'), 10_000)
      work(item => write(`data: ${JSON.stringify(item)}\n\n`), abort.signal)
        .catch((error) => {
          console.error('[IA]', (error as Error).message)
          write(`data: ${JSON.stringify({ type: 'error', message: 'Algo deu errado do nosso lado. Tente de novo.' } satisfies IaEvent)}\n\n`)
        })
        .finally(() => {
          clearInterval(keepalive)
          if (!open) return
          open = false
          try {
            controller.close()
          }
          catch {
            // Já cancelado por quem lia.
          }
        })
    },
    cancel() {
      abort.abort()
    },
  })
}
