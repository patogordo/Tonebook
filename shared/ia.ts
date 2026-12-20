// A IA do Tonebook: o que a tela (/ia) e a rota (/api/ia/chat) combinam. A rota não guarda nada: a tela manda
// o histórico, o timbre do editor e os anexos da última mensagem, e recebe a resposta em SSE.
import type { Tone } from './tone'

export const IA_LIMITS = {
  /** Corpo inteiro da requisição, com os anexos em base64. A Vercel recusa acima de 4,5 MB. */
  bodyBytes: 3 * 1024 * 1024,
  /** Caracteres de uma mensagem. */
  text: 4000,
  /** Mensagens do histórico que vão na requisição (as mais antigas ficam só na tela). */
  messages: 30,
  /** Anexos na última mensagem. */
  files: 4,
  /** Arquivo de texto vai inteiro para o modelo. */
  textFileBytes: 200 * 1024,
} as const

/** Tipos aceitos nos anexos. O servidor confere pelo conteúdo, não pelo nome. */
export const IA_FILE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,application/pdf,text/plain,text/markdown,text/csv,application/json,.md,.txt,.csv,.json'

export type IaFileKind = 'image' | 'pdf' | 'text'

/** Timbre que a IA propõe. Só vai para o pedal pelos botões do cartão. */
export interface IaProposal {
  title: string
  artist: string
  /** Parte da música ("Riff", "Solo"…). */
  part: string
  /** Nome no pedal: até 8 caracteres ASCII. */
  name: string
  /** Como tocar: microfone, tone, ataque. */
  hint: string
  tone: Tone
}

export type IaStep
  = | { kind: 'text', text: string }
    | { kind: 'tool', tool: string, label: string, ok: boolean }

/** A resposta inteira, no fim do SSE. */
export interface IaReply {
  text: string
  steps: IaStep[]
  proposals: IaProposal[]
  error?: string
  /** Modelo que respondeu. */
  model?: string
}

/** Cada linha `data:` do SSE é um destes, em JSON. */
export type IaEvent
  = | { type: 'delta', text: string }
    | { type: 'tool', tool: string, label: string, status: 'running' | 'done' | 'error' }
    | { type: 'proposal', proposal: IaProposal }
    | { type: 'done', reply: IaReply }
    | { type: 'error', message: string }

/** Mensagem do histórico como a tela manda. O conteúdo dos anexos só vai na última, em `IaRequest.files`. */
export interface IaHistoryMessage {
  role: 'user' | 'assistant'
  text: string
  /** Nomes dos anexos que a mensagem teve. */
  files?: string[]
  /** Timbres que a resposta propôs. */
  proposals?: Pick<IaProposal, 'title' | 'artist' | 'part' | 'name' | 'tone'>[]
}

export interface IaRequest {
  /** A conversa até a pergunta nova, que é a última (da pessoa). */
  messages: IaHistoryMessage[]
  /** O timbre que está no editor agora. */
  tone?: Tone | null
  /** Nome do preset ativo no pedal ou no editor. */
  presetName?: string | null
  /** Anexos da última mensagem, em base64. */
  files?: { name: string, data: string }[]
}

/** Habilidades do menu "/" do campo. A pessoa escolhe, completa o pedido e o modelo recebe a instrução. */
export interface IaSkill {
  slash: string
  title: string
  description: string
  /** O que completar depois do comando. */
  hint?: string
  instruction: string
  /** O pedido leva o timbre do editor junto. */
  withTone?: boolean
}

export const IA_SKILLS: readonly IaSkill[] = [
  {
    slash: '/musica',
    title: 'Timbre de uma música',
    description: 'Monta o preset igual ao timbre de uma música.',
    hint: '<música> – <artista>, <parte>',
    instruction: 'Monte o timbre da música pedida. Sem a música, pergunte em uma frase. Sem a parte, monte a guitarra principal e diga qual escolheu. Diga em uma ou duas frases de onde vem cada escolha (equipamento da gravação) e o que é estimativa. Entregue chamando propor_timbre, uma chamada por parte, e só separe partes quando o timbre da gravação muda de fato.',
  },
  {
    slash: '/ajustar',
    title: 'Ajustar o timbre atual',
    description: 'Muda o que está no editor: “mais brilho”, “menos ganho”.',
    hint: '<o que mudar>',
    instruction: 'Ajuste o timbre atual do editor (no fim desta mensagem) como a pessoa pediu, mexendo só no necessário. Explique em uma ou duas frases o que mudou e por quê. Entregue o timbre inteiro, já ajustado, chamando propor_timbre (todos os blocos que devem ficar ligados).',
    withTone: true,
  },
  {
    slash: '/explicar',
    title: 'Explicar o timbre atual',
    description: 'O que cada bloco ligado faz no som.',
    instruction: 'Explique o timbre atual do editor (no fim desta mensagem) para quem toca: os blocos ligados na ordem do sinal, o que cada um faz no som e os parâmetros que mais pesam. Termine com uma dica de como tocar. Não chame propor_timbre.',
    withTone: true,
  },
  {
    slash: '/ajuda',
    title: 'O que a IA faz',
    description: 'Exemplos do que dá para pedir.',
    instruction: 'Explique em poucas linhas o que você faz, com três exemplos de pedido, e lembre que aplicar e gravar no pedal são botões do cartão do timbre, e que gravar na memória pede confirmação.',
  },
]

/** A habilidade do começo da mensagem (`/musica Creep`), se houver. */
export function skillOf(text: string) {
  const slash = /^\/[\w-]+/.exec(text.trimStart())?.[0]?.toLowerCase()
  return slash ? IA_SKILLS.find(skill => skill.slash === slash) ?? null : null
}

/** Título da conversa a partir da primeira mensagem ("/musica Creep" vira "Timbre de uma música: Creep"). */
export function titleFrom(text: string) {
  const clean = text.replace(/\s+/g, ' ').trim()
  const skill = skillOf(clean)
  const rest = skill ? clean.slice(skill.slash.length).trim() : ''
  return (skill ? (rest ? `${skill.title}: ${rest}` : skill.title) : clean).slice(0, 60) || 'Conversa com anexos'
}

/** Nome que o pedal aceita: até 8 caracteres ASCII visíveis, sem acento. */
export function toPedalName(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\x20-\x7E]/g, '').trim().slice(0, 8).trim()
}
