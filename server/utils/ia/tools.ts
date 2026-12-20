/**
 * Ferramentas da IA. Só leitura do catálogo do NanoCore, do timbre que a tela mandou e das músicas prontas, e a
 * proposta de timbre, que passa pelo `checkTone`: com erro, o texto volta ao modelo para ele corrigir; certo,
 * vira um cartão na tela. Nada aqui fala com o pedal.
 */
import { z } from 'zod'
import { activeParams, findBlock } from '@nanocore/protocol'
import type { ParamSpec } from '@nanocore/protocol'
import { toPedalName, type IaProposal } from '../../../shared/ia'
import { SONGS } from '../../../shared/songs'
import { checkTone, patchToTone, TONE_BLOCK_IDS, type Tone } from '../../../shared/tone'
import type { ModelTool } from './model'

export class ToolError extends Error {}

export interface ToolContext {
  /** O timbre do editor, já conferido. */
  tone: Tone | null
  presetName: string | null
}

interface ToolDefinition<Input extends z.ZodType = z.ZodType> {
  name: string
  /** O que aparece na tela enquanto roda. */
  label: string
  description: string
  input: Input
  run: (ctx: ToolContext, input: z.infer<Input>) => unknown
}

const tool = <Input extends z.ZodType>(definition: ToolDefinition<Input>) => definition as unknown as ToolDefinition

const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** O tipo pelo id, ou pelo nome ("Mar8001", "Phaser"), que modelo fraco às vezes manda no lugar do número. */
function typeIdOf(blockId: string, raw: unknown): unknown {
  if (typeof raw === 'number') return raw
  if (typeof raw !== 'string' || !TONE_BLOCK_IDS.includes(blockId)) return raw
  if (/^\d+$/.test(raw.trim())) return Number(raw)
  const wanted = normalize(raw)
  return findBlock(blockId).types.find(type => normalize(type.name) === wanted || type.slug === wanted)?.id ?? raw
}

/** Conserta o que modelo gratuito costuma errar no formato (número em texto, tipo pelo nome, `type` no lugar de `typeId`). */
export function coerceTone(raw: unknown): unknown {
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    }
    catch {
      return raw
    }
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return raw
  const tone: Record<string, unknown> = {}
  for (const [blockId, value] of Object.entries(raw)) {
    if (value === null || value === false) continue // "mod": null para dizer desligado
    if (typeof value !== 'object') {
      tone[blockId] = value
      continue
    }
    const block = value as Record<string, unknown>
    if (block.on === false) continue
    const params = typeof block.params === 'object' && block.params !== null && !Array.isArray(block.params)
      ? Object.fromEntries(Object.entries(block.params).map(([id, v]) => [id, typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : v]))
      : block.params
    tone[blockId] = { typeId: typeIdOf(blockId, block.typeId ?? block.type ?? block.tipo), params }
  }
  return tone
}

/** O timbre com o nome de cada tipo, para o modelo ler sem consultar a tabela. */
export const describeTone = (tone: Tone) => Object.fromEntries(Object.entries(tone).map(([blockId, block]) =>
  [blockId, { typeId: block!.typeId, tipo: findBlock(blockId).types.find(type => type.id === block!.typeId)?.name, params: block!.params }]))

const paramInfo = (param: ParamSpec) => param.kind === 'enum'
  ? { id: param.id, nome: param.label, opcoes: param.options.map((label, value) => ({ valor: value, nome: label })), padrao: param.default ?? 0 }
  : { id: param.id, nome: param.label, min: param.min, max: param.max, unidade: param.unit ?? null, padrao: param.default ?? null }

const blockInput = z.object({
  typeId: z.number().describe('Id do tipo no bloco'),
  params: z.record(z.string(), z.number()).optional().describe('{ id_do_parametro: valor real na unidade do parâmetro }'),
})
// Bloco desconhecido passa daqui e o `checkTone` explica o erro em português.
const toneInput = z.preprocess(coerceTone, z.object(Object.fromEntries(TONE_BLOCK_IDS.map(id => [id, blockInput.optional()]))).catchall(z.unknown()))
  .describe('Só os blocos ligados; bloco ausente fica desligado e parâmetro ausente fica no padrão do tipo.')

const TOOLS: ToolDefinition[] = [
  tool({
    name: 'ver_parametros',
    label: 'Lendo os parâmetros do bloco',
    description: 'Parâmetros de um tipo de bloco do NanoCore: id, nome, faixa, unidade, opções e valor padrão.',
    input: z.object({
      bloco: z.string().describe(`Um de: ${TONE_BLOCK_IDS.join(', ')}`),
      typeId: z.coerce.number().describe('Id do tipo no bloco'),
    }),
    run(_ctx, input) {
      if (!TONE_BLOCK_IDS.includes(input.bloco)) throw new ToolError(`Bloco "${input.bloco}" não existe. Use: ${TONE_BLOCK_IDS.join(', ')}.`)
      const block = findBlock(input.bloco)
      const type = block.types.find(entry => entry.id === input.typeId)
      if (!type) throw new ToolError(`${input.bloco}: typeId ${input.typeId} não existe; use um de ${block.types.map(entry => `${entry.id} (${entry.name})`).join(', ')}.`)
      return { bloco: block.id, typeId: type.id, tipo: type.name, parametros: activeParams(block, type.id).map(paramInfo) }
    },
  }),
  tool({
    name: 'ver_timbre_atual',
    label: 'Lendo o timbre do editor',
    description: 'O timbre que está no editor agora (blocos ligados, tipo e parâmetros em valor real) e o nome do preset ativo.',
    input: z.object({}),
    run(ctx) {
      if (!ctx.tone || !Object.keys(ctx.tone).length) return { preset: ctx.presetName, timbre: {}, aviso: 'O editor está sem nenhum bloco ligado.' }
      return { preset: ctx.presetName, timbre: describeTone(ctx.tone) }
    },
  }),
  tool({
    name: 'ver_musica_pronta',
    label: 'Lendo uma música pronta',
    description: 'Um timbre pronto do Tonebook, como exemplo de formato e de valores. Sem título (ou sem achar), devolve a lista das músicas.',
    input: z.object({ titulo: z.string().max(80).optional() }),
    run(_ctx, input) {
      const wanted = normalize(input.titulo ?? '')
      const song = wanted ? SONGS.find(entry => normalize(entry.title).includes(wanted) || wanted.includes(normalize(entry.title))) : null
      if (!song) return { musicas: SONGS.map(entry => `${entry.title} (${entry.artist})`) }
      return { ...song, parts: song.parts.map(part => ({ ...part, tone: describeTone(part.tone) })) }
    },
  }),
  tool({
    name: 'propor_timbre',
    label: 'Conferindo o timbre',
    description: 'Entrega um timbre para a pessoa conferir. O servidor confere tipos, parâmetros e faixas; se algo estiver errado, devolve a lista de erros para você corrigir e chamar de novo.',
    input: z.object({
      titulo: z.string().trim().max(80).default('').describe('Nome da música (ou do timbre, num ajuste)'),
      artista: z.string().trim().max(80).default(''),
      parte: z.string().trim().max(40).default('').describe('"Riff", "Solo", "Refrão", "Base limpa"…'),
      nome_no_pedal: z.string().max(40).default('').describe('Até 8 caracteres ASCII, sem acento, ex.: "CAYA RIF"'),
      dica: z.string().trim().max(400).default('').describe('Como tocar: microfone (braço, ponte ou meio), tone da guitarra, ataque'),
      timbre: toneInput,
    }),
    run(_ctx, input): { proposal: IaProposal } {
      const check = checkTone(input.timbre)
      if (!check.ok) throw new ToolError(`O timbre tem problemas. Corrija e chame propor_timbre de novo:\n- ${check.errors.join('\n- ')}`)
      const tone = patchToTone(check.patch)
      if (!tone.amp) throw new ToolError('Ligue o bloco amp (e quase sempre o cab): sem amp o som sai cru.')
      const title = input.titulo || 'Timbre da IA'
      const name = toPedalName(input.nome_no_pedal) || toPedalName(title) || 'IA'
      return { proposal: { title, artist: input.artista, part: input.parte || 'Guitarra', name, hint: input.dica, tone } }
    },
  }),
]

/** No formato do modelo (JSON Schema dos parâmetros). */
export const modelTools: ModelTool[] = TOOLS.map(entry => ({
  type: 'function',
  function: { name: entry.name, description: entry.description, parameters: z.toJSONSchema(entry.input, { target: 'draft-7', io: 'input' }) as Record<string, unknown> },
}))

export type ToolOutcome = { ok: true, value: unknown, proposal: IaProposal | null } | { ok: false, error: string }

/** Roda a ferramenta com a entrada do modelo (texto JSON ou objeto). Erro vira texto para o modelo tentar de novo. */
export function callTool(ctx: ToolContext, name: string, rawArguments: unknown): ToolOutcome {
  const entry = TOOLS.find(item => item.name === name)
  if (!entry) return { ok: false, error: `A ferramenta ${name} não existe. Use: ${TOOLS.map(item => item.name).join(', ')}.` }
  let args = rawArguments
  if (typeof args === 'string') {
    try {
      args = JSON.parse(args || '{}')
    }
    catch {
      return { ok: false, error: 'Os argumentos não são um JSON válido.' }
    }
  }
  const parsed = entry.input.safeParse(args ?? {})
  if (!parsed.success) return { ok: false, error: `Argumentos inválidos: ${parsed.error.issues.map(issue => `${issue.path.join('.') || 'entrada'}: ${issue.message}`).join('; ')}` }
  try {
    const value = entry.run(ctx, parsed.data)
    const proposal = name === 'propor_timbre' ? (value as { proposal: IaProposal }).proposal : null
    return { ok: true, value: proposal ? { ok: true, mensagem: 'Timbre conferido e mostrado à pessoa num cartão.' } : value, proposal }
  }
  catch (error) {
    if (error instanceof ToolError) return { ok: false, error: error.message }
    throw error
  }
}

export const toolLabel = (name: string) => TOOLS.find(entry => entry.name === name)?.label ?? 'Consultando'
