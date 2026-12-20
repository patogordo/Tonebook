// A conversa com a IA no navegador: o SSE da rota, os anexos, o Markdown das respostas, as conversas guardadas
// e o resumo legível de um timbre (para o cartão da proposta).
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { activeParams, findBlock } from '@nanocore/protocol'
import type { ParamSpec } from '@nanocore/protocol'
import type { IaEvent, IaFileKind, IaProposal, IaStep } from '#shared/ia'
import type { Tone } from '#shared/tone'

/** Chama a rota da IA e entrega cada evento do SSE. Erro antes do stream (403, 413, 422, 429, 503) sai como `ApiError`. */
export async function streamIa(body: unknown, onEvent: (event: IaEvent) => void, signal: AbortSignal) {
  const response = await fetch('/api/ia/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'accept': 'text/event-stream' },
    body: JSON.stringify(body),
    signal,
  }).catch((cause) => {
    if (signal.aborted) throw cause
    throw toApiError(cause)
  })
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => null)
    throw toApiError({ data, status: response.status }, response.headers.get('retry-after'))
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    let end = buffer.indexOf('\n\n')
    while (end >= 0) {
      const data = buffer.slice(0, end).split('\n').filter(line => line.startsWith('data: ')).map(line => line.slice(6)).join('\n')
      buffer = buffer.slice(end + 2)
      if (data) onEvent(JSON.parse(data) as IaEvent)
      end = buffer.indexOf('\n\n')
    }
  }
}

const MAX_SIDE = 2048

/**
 * O arquivo em base64 para mandar junto da pergunta. Foto grande (mais de 1 MB) é reduzida a 2048 px no lado
 * maior: o modelo não enxerga mais que isso e o corpo precisa caber no limite da rota.
 */
export async function fileForUpload(file: File): Promise<{ name: string, data: string, size: number }> {
  let blob: Blob = file
  let name = file.name
  if (/^image\/(png|jpeg|webp)$/.test(file.type) && file.size > 1024 * 1024) {
    const bitmap = await createImageBitmap(file).catch(() => null)
    if (bitmap) {
      const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      const smaller = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
      if (smaller && smaller.size < file.size) {
        blob = smaller
        name = name.replace(/\.[^.]+$/, '') + '.jpg'
      }
    }
  }
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
  return { name: name || 'arquivo', data: url.slice(url.indexOf(',') + 1), size: blob.size }
}

/** Tipo do anexo só para a tela (miniatura ou ícone). O servidor confere pelo conteúdo. */
export const fileKind = (file: File): IaFileKind => (file.type.startsWith('image/') ? 'image' : file.type === 'application/pdf' ? 'pdf' : 'text')

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

// --- Markdown ---

const ALLOWED_TAGS = ['a', 'b', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'hr', 'i', 'li', 'ol', 'p', 'pre', 's', 'strong', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'ul']
let purifier: ReturnType<typeof DOMPurify> | undefined

/**
 * A resposta da IA em HTML seguro. Imagem vira link (uma imagem de fora carregaria sozinha, levando no endereço o
 * que pedissem para pôr lá) e só passam as tags da lista, sem `class` nem `style`.
 */
export function iaMarkdown(text: string) {
  if (!purifier) {
    purifier = DOMPurify(window)
    purifier.addHook('afterSanitizeAttributes', (node) => {
      if (node.nodeName === 'A' && /^(?:https?:)?\/\//i.test(node.getAttribute('href') ?? '')) {
        node.setAttribute('target', '_blank')
        node.setAttribute('rel', 'noopener noreferrer')
      }
    })
  }
  const source = text
    .split(/(```[\s\S]*?(?:```|$))/)
    .map((part, index) => (index % 2 ? part : part.replace(/!\[/g, '[')))
    .join('')
  const html = marked.parse(source, { async: false, gfm: true, breaks: true })
  return purifier.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: ['href', 'title'], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|\/|#)/i })
}

// --- Conversas guardadas no navegador ---

export interface IaFileRef { name: string, kind: IaFileKind }

/** O que a pessoa fez com o timbre proposto (fica guardado com a conversa). */
export interface IaProposalState {
  applied?: boolean
  stored?: boolean
  saved?: { ok: boolean, message: string, verified: boolean | null, mismatches: string[] }
}
export type IaCardProposal = IaProposal & IaProposalState

export type IaMessage
  = | { id: string, role: 'user', text: string, files: IaFileRef[], at: string }
    | { id: string, role: 'assistant', text: string, steps: IaStep[], proposals: IaCardProposal[], error?: string, model?: string, at: string }

export interface IaConversation { id: string, title: string, updatedAt: string, messages: IaMessage[] }

const KEY = 'tonebook.ia.v1'
/** shortcut: as conversas ficam só neste navegador (localStorage, até 30, sem o conteúdo dos anexos); para levar a outro aparelho, precisaria de conta e banco. */
const MAX_CONVERSATIONS = 30

export function loadConversations(): IaConversation[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    if (!Array.isArray(list)) return []
    return list.filter((item: Partial<IaConversation>) => typeof item?.id === 'string' && typeof item.title === 'string' && Array.isArray(item.messages))
  }
  catch {
    return []
  }
}

/** Grava a lista (mais recente primeiro). Sem espaço, larga as conversas mais antigas. Devolve false se nem assim deu. */
export function saveConversations(list: IaConversation[]) {
  for (let size = Math.min(list.length, MAX_CONVERSATIONS); size >= 1; size = Math.floor(size / 2)) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, size)))
      return true
    }
    catch {
      // Cota cheia: tenta com metade.
    }
  }
  return false
}

// --- Resumo do timbre para o cartão ---

const LABELS: Record<string, string> = {
  gain: 'Ganho', bass: 'Graves', mid: 'Médios', treble: 'Agudos', level: 'Volume', tone: 'Tom',
  low_cut: 'Corte de graves', high_cut: 'Corte de agudos', threshold: 'Limiar', comp_threshold: 'Limiar',
  gate_threshold: 'Gate', ratio: 'Ratio', makeup: 'Ganho', attack: 'Ataque', release: 'Release',
  rate: 'Velocidade', depth: 'Profundidade', feedback: 'Realimentação', mix: 'Mix', delay: 'Tempo', time: 'Tempo',
  decay: 'Decaimento', pre_delay: 'Pré-delay', age: 'Idade', freq: 'Frequência', pitch: 'Afinação',
  low: 'Graves', high: 'Agudos',
}
/** Os parâmetros que mais dizem do som em cada bloco; os outros ficam no editor. */
const MAIN: Record<string, string[]> = {
  amp: ['gain', 'bass', 'mid', 'treble'],
  cab: ['low_cut', 'high_cut'],
  fx1: ['threshold', 'comp_threshold', 'ratio', 'makeup', 'sensitivity'],
  fx2: ['gain', 'tone', 'level', 'pitch', 'freq'],
  mod: ['rate', 'depth', 'feedback', 'mix'],
  del: ['delay', 'time', 'feedback', 'mix'],
  rev: ['decay', 'pre_delay', 'mix'],
}
const BLOCK_NAMES: Record<string, string> = { fx1: 'FX1', fx2: 'FX2', amp: 'Amp', cab: 'Caixa', mod: 'Modulação', del: 'Delay', rev: 'Reverb', eq: 'EQ' }

const number = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
function formatParam(spec: ParamSpec, value: number) {
  if (spec.kind === 'enum') return spec.options[value] ?? String(value)
  if (spec.unit === 'Hz' && value >= 1000) return `${number(value / 1000)} kHz`
  return `${value > 0 && spec.min < 0 ? '+' : ''}${number(value)}${spec.unit ? `${spec.unit.startsWith(':') ? '' : ' '}${spec.unit}` : ''}`
}

export interface ToneLine { block: string, type: string, params: string }

/** Os blocos ligados, cada um com o tipo e até 3 ou 4 parâmetros principais ("Ganho 0,6 · Tom 50"). */
export function summarizeTone(tone: Tone): ToneLine[] {
  return Object.entries(tone).flatMap(([blockId, state]) => {
    if (!state) return []
    const block = findBlock(blockId)
    const specs = activeParams(block, state.typeId)
    const values = state.params ?? {}
    // No EQ, só as bandas mexidas dizem algo.
    const chosen = blockId === 'eq'
      ? specs.filter(spec => spec.id !== 'level' && values[spec.id]).slice(0, 4)
      : (MAIN[blockId] ?? []).map(id => specs.find(spec => spec.id === id)).filter(spec => spec && values[spec.id] !== undefined).slice(0, blockId === 'amp' ? 4 : 3) as ParamSpec[]
    return [{
      block: BLOCK_NAMES[blockId] ?? blockId,
      type: block.types.find(type => type.id === state.typeId)?.name ?? String(state.typeId),
      params: chosen.map(spec => `${LABELS[spec.id] ?? spec.label} ${formatParam(spec, values[spec.id]!)}`).join(' · ') || (blockId === 'eq' ? 'plano' : ''),
    }]
  })
}
