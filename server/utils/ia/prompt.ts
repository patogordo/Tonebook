/** A conversa no formato do modelo. As instruções ficam em shared/iaPrompt.ts (a tela usa no "copiar para outra IA"). */
import type { IaHistoryMessage } from '../../../shared/ia'
import { systemPrompt, userPrompt } from '../../../shared/iaPrompt'
import type { Tone } from '../../../shared/tone'
import type { ContentPart, ModelMessage } from './model'

/** O que a resposta propôs, para o modelo saber nas próximas mensagens. O último timbre vai inteiro; os antigos, só o nome. */
function proposalNote(proposals: NonNullable<IaHistoryMessage['proposals']>, full: boolean) {
  return proposals.map(proposal => `\n\n[Timbre proposto: "${proposal.title}"${proposal.artist ? ` (${proposal.artist})` : ''}, parte "${proposal.part}", nome no pedal "${proposal.name}"${full ? `. Timbre: ${JSON.stringify(proposal.tone)}` : ''}]`).join('')
}

/** Nome de anexo que vai para o modelo: sem aspas nem caracteres de controle. */
export const cleanName = (name: string) => name.replace(/[\p{Cc}"]/gu, '').slice(0, 100) || 'arquivo'

/** A conversa no formato do modelo. Só a última mensagem (da pessoa) leva os anexos de verdade. */
export function conversation(input: { messages: IaHistoryMessage[], tone: Tone | null, presetName: string | null }, files: ContentPart[]): ModelMessage[] {
  const lastProposals = input.messages.findLastIndex(message => message.role === 'assistant' && message.proposals?.length)
  const list: ModelMessage[] = [{ role: 'system', content: systemPrompt() }]
  for (const [index, message] of input.messages.entries()) {
    const last = index === input.messages.length - 1
    if (message.role === 'assistant') {
      const text = `${message.text}${message.proposals?.length ? proposalNote(message.proposals, index === lastProposals) : ''}`.trim()
      if (text) list.push({ role: 'assistant', content: text })
      continue
    }
    const prompt = userPrompt(message.text, last ? input : undefined)
    const names = message.files?.length && !last ? `\n[Anexos enviados antes: ${message.files.map(cleanName).join(', ')}]` : ''
    if (!last || !files.length) {
      list.push({ role: 'user', content: `${prompt}${names}`.trim() || '(mensagem vazia)' })
      continue
    }
    list.push({ role: 'user', content: [{ type: 'text', text: prompt || 'Veja o anexo.' }, ...files] })
  }
  return list
}
