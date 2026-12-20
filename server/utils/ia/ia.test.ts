import { describe, expect, it } from 'vitest'
import type { IaEvent } from '../../../shared/ia'
import { SONGS } from '../../../shared/songs'
import { ModelUnavailableError, type ModelStep, type StepInput, type StepResult } from './model'
import { conversation } from './prompt'
import { checkOrigin, rateLimit, readChatRequest } from './request'
import { callTool } from './tools'
import { jsonIn, MAX_STEPS, pastedAnswer, proposalInText, runTurn, sseStream } from './turn'
import { IA_SKILLS } from '../../../shared/ia'
import { externalPrompt } from '../../../shared/iaPrompt'

const ctx = { tone: null, presetName: null }
const goodTone = SONGS.find(song => song.title === 'Come As You Are')!.parts[0]!.tone
const body = (extra: Record<string, unknown> = {}) => JSON.stringify({ messages: [{ role: 'user', text: '/musica Creep – Radiohead, refrão' }], ...extra })

describe('readChatRequest', () => {
  it('aceita o pedido e normaliza o timbre do editor', () => {
    const result = readChatRequest(body({ tone: { amp: { typeId: 9, params: { gain: 5 } }, xyz: {} }, presetName: 'CREEP\u0007' }))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.input.tone?.amp?.params?.gain).toBe(1) // preso à faixa
    expect(result.input.tone).not.toHaveProperty('xyz')
    expect(result.input.presetName).toBe('CREEP')
    expect(result.input.vision).toBe(false)
  })

  it('recusa corpo grande, JSON quebrado e histórico que não termina na pessoa', () => {
    expect(readChatRequest('x'.repeat(3 * 1024 * 1024 + 1))).toMatchObject({ ok: false, status: 413 })
    expect(readChatRequest('{')).toMatchObject({ ok: false, status: 400 })
    expect(readChatRequest(JSON.stringify({ messages: [{ role: 'assistant', text: 'oi' }] }))).toMatchObject({ ok: false, status: 422 })
    expect(readChatRequest(JSON.stringify({ messages: [{ role: 'user', text: ' ' }] }))).toMatchObject({ ok: false, status: 422, message: 'Escreva uma mensagem ou anexe um arquivo.' })
    expect(readChatRequest(JSON.stringify({ messages: Array.from({ length: 31 }, () => ({ role: 'user', text: 'a' })) }))).toMatchObject({ ok: false, status: 422 })
  })

  it('confere o anexo pelos bytes, não pelo nome', () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), Buffer.alloc(16)]).toString('base64')
    const image = readChatRequest(body({ files: [{ name: 'foto.txt', data: png }] }))
    expect(image).toMatchObject({ ok: true, input: { vision: true } })
    if (image.ok) expect(image.input.files[0]).toMatchObject({ type: 'image_url' })

    const binary = Buffer.from([0x4D, 0x5A, 0x00, 0x01]).toString('base64')
    expect(readChatRequest(body({ files: [{ name: 'foto.png', data: binary }] }))).toMatchObject({ ok: false, status: 422 })

    const text = readChatRequest(body({ files: [{ name: 'tab.txt', data: Buffer.from('e|---0---|').toString('base64') }] }))
    expect(text).toMatchObject({ ok: true, input: { vision: false } })
  })
})

describe('checkOrigin e rateLimit', () => {
  it('só a própria origem passa', () => {
    expect(checkOrigin({ origin: 'http://localhost:3300', secFetchSite: 'same-origin', host: 'localhost:3300' })).toBeNull()
    expect(checkOrigin({ origin: 'https://outro.site', secFetchSite: 'cross-site', host: 'tonebook.app' })).toMatchObject({ status: 403 })
    expect(checkOrigin({ origin: 'https://outro.site', host: 'tonebook.app' })).toMatchObject({ status: 403 })
    expect(checkOrigin({ origin: null, host: 'tonebook.app' })).toMatchObject({ status: 403 })
  })

  it('para depois de 20 perguntas em 10 minutos e libera depois', () => {
    const now = 1_000_000
    for (let i = 0; i < 20; i++) expect(rateLimit('1.2.3.4', now + i)).toBeNull()
    expect(rateLimit('1.2.3.4', now + 30)).toMatchObject({ status: 429, retryAfter: 600 })
    expect(rateLimit('5.6.7.8', now + 30)).toBeNull()
    expect(rateLimit('1.2.3.4', now + 10 * 60_000 + 1)).toBeNull()
  })
})

describe('timbre escrito no texto', () => {
  it('acha o JSON entre chaves soltas e cercas de código', () => {
    expect(jsonIn('use {gain} e depois {"a":{"b":"}"}} fim')).toEqual([{ value: { a: { b: '}' } }, start: 20, end: 35 }])
    expect(jsonIn('[1, [2]] e [x]').map(item => item.value)).toEqual([[1, [2]]])
  })

  it('aceita o formato da ferramenta, o antigo (parts) e só o timbre', () => {
    const text = `Aqui está:\n\`\`\`json\n${JSON.stringify({ titulo: 'Come As You Are', artista: 'Nirvana', parte: 'Riff', timbre: goodTone })}\n\`\`\`\nBom som!`
    expect(proposalInText(text)).toMatchObject({ args: { titulo: 'Come As You Are', parte: 'Riff' }, rest: 'Aqui está:\n\nBom som!' })
    expect(proposalInText(JSON.stringify({ title: 'X', artist: 'Y', parts: [{ name: 'Solo', hint: 'ponte', tone: goodTone }] }))?.args).toMatchObject({ titulo: 'X', parte: 'Solo', dica: 'ponte' })
    expect(proposalInText(`timbre: ${JSON.stringify(goodTone)}`)?.args.timbre).toEqual(goodTone)
    expect(proposalInText('nada de timbre {"foo": 1}')).toBeNull()
    // Lista de blocos, como um modelo gratuito escreveu de verdade num /ajustar.
    const list = Object.entries(goodTone).map(([bloco, block]) => ({ bloco, ...block }))
    const written = proposalInText(`Aumentei o treble.\n\n${JSON.stringify(list, null, 2)}\n\nAguardo.`)
    expect(written?.rest).toBe('Aumentei o treble.\n\nAguardo.')
    expect(callTool(ctx, 'propor_timbre', written!.args)).toMatchObject({ ok: true, proposal: { tone: { amp: { typeId: 5 } } } })
  })
})

describe('callTool', () => {
  it('conserta tipo pelo nome, número em texto e timbre em texto', () => {
    const outcome = callTool(ctx, 'propor_timbre', JSON.stringify({ titulo: 'Ação Total', timbre: JSON.stringify({ amp: { type: 'mar8001', params: { gain: '0.6' } }, cab: { typeId: '7' }, mod: null }) }))
    expect(outcome).toMatchObject({ ok: true, proposal: { title: 'Ação Total', name: 'Acao Tot', part: 'Guitarra' } })
    if (outcome.ok) expect(outcome.proposal?.tone.amp).toMatchObject({ typeId: 9, params: { gain: 0.6 } })
  })

  it('devolve os erros do checkTone para o modelo corrigir', () => {
    const outcome = callTool(ctx, 'propor_timbre', { timbre: { amp: { typeId: 9, params: { drive: 1 } }, delay: { typeId: 0 } } })
    expect(outcome.ok).toBe(false)
    if (!outcome.ok) {
      expect(outcome.error).toContain('parâmetro "drive" não existe')
      expect(outcome.error).toContain('Bloco "delay" não existe')
    }
    expect(callTool(ctx, 'ver_parametros', { bloco: 'mod', typeId: 3 })).toMatchObject({ ok: true, value: { tipo: 'Tremolo' } })
    expect(callTool(ctx, 'apagar_tudo', {})).toMatchObject({ ok: false })
  })
})

/** Modelo falso: cada chamada devolve a próxima resposta da lista e guarda o que recebeu. */
function fakeModel(answers: (Partial<StepResult> | Error)[]) {
  const calls: StepInput[] = []
  const step: ModelStep = async (input) => {
    calls.push({ ...input, messages: [...input.messages] })
    const answer = answers.shift()
    if (!answer) throw new Error('o teste não previu esta chamada')
    if (answer instanceof Error) throw answer
    if (answer.text) input.onText(answer.text)
    return { text: '', toolCalls: [], cut: false, model: 'falso', ...answer }
  }
  return { step, calls }
}
const call = (name: string, args: unknown, id = name) => ({ id, type: 'function' as const, function: { name, arguments: JSON.stringify(args) } })

async function turn(answers: (Partial<StepResult> | Error)[]) {
  const { step, calls } = fakeModel(answers)
  const events: IaEvent[] = []
  const reply = await runTurn({ messages: [{ role: 'user', content: 'Come As You Are' }], vision: false, ctx, step, send: event => events.push(event), signal: new AbortController().signal })
  return { reply, events, calls }
}

describe('runTurn', () => {
  it('devolve os erros da proposta e aceita a correção', async () => {
    const { reply, events, calls } = await turn([
      { toolCalls: [call('ver_parametros', { bloco: 'amp', typeId: 5 })] },
      { text: 'Fender limpo com chorus.', toolCalls: [call('propor_timbre', { titulo: 'Come As You Are', timbre: { amp: { typeId: 99 } } })] },
      { toolCalls: [call('propor_timbre', { titulo: 'Come As You Are', artista: 'Nirvana', parte: 'Riff', nome_no_pedal: 'CAYA RIFF', timbre: goodTone })] },
    ])
    expect(calls).toHaveLength(3)
    const lastTool = calls[2]!.messages.at(-1)
    expect(lastTool).toMatchObject({ role: 'tool' })
    expect((lastTool as { content: string }).content).toContain('typeId 99 não existe')
    expect(reply.proposals).toHaveLength(1)
    expect(reply.proposals[0]).toMatchObject({ title: 'Come As You Are', name: 'CAYA RIF', part: 'Riff' })
    expect(reply.text).toBe('Montei o timbre abaixo. Confira o resumo e escolha o que fazer com ele.')
    expect(reply.steps.filter(item => item.kind === 'tool').map(item => item.kind === 'tool' && item.ok)).toEqual([true, false, true])
    expect(events.filter(event => event.type === 'proposal')).toHaveLength(1)
  })

  it('aceita o timbre escrito no texto e tira o JSON da resposta', async () => {
    const { reply } = await turn([{ text: `Riff limpo do Kurt.\n\`\`\`json\n${JSON.stringify({ titulo: 'Come As You Are', timbre: goodTone })}\n\`\`\`` }])
    expect(reply.proposals).toHaveLength(1)
    expect(reply.text).toBe('Riff limpo do Kurt.')
  })

  it('timbre do texto com erro volta como aviso e a próxima tentativa vale', async () => {
    const { reply, calls } = await turn([
      { text: JSON.stringify({ amp: { typeId: 5, params: { gain: 2 } } }) },
      { toolCalls: [call('propor_timbre', { timbre: goodTone })] },
    ])
    expect((calls[1]!.messages.at(-1) as { content: string }).content).toContain('fora de 0..1')
    expect(reply.proposals).toHaveLength(1)
  })

  it('texto sem timbre é a resposta; a última chamada vai sem ferramentas', async () => {
    const answers = Array.from({ length: MAX_STEPS }, () => ({ toolCalls: [call('ver_timbre_atual', {})] }))
    const { reply, calls } = await turn(answers)
    expect(calls.at(-1)!.tools).toEqual([])
    expect(reply.error).toContain('não conseguiu')
    expect((await turn([{ text: 'O chorus dá o som aquático.' }])).reply).toMatchObject({ text: 'O chorus dá o som aquático.', proposals: [] })
  })

  it('sem nenhum modelo de pé, responde com aviso em vez de quebrar', async () => {
    const { reply } = await turn([new ModelUnavailableError('fora')])
    expect(reply.error).toBe('A IA está fora do ar agora. Tente de novo em alguns minutos.')
  })
})

describe('sseStream', () => {
  const read = async (stream: ReadableStream<Uint8Array>) => {
    let text = ''
    const decoder = new TextDecoder()
    for await (const chunk of stream as unknown as AsyncIterable<Uint8Array>) text += decoder.decode(chunk)
    return text.split('\n\n').filter(Boolean).map(line => JSON.parse(line.replace(/^data: /, '')) as IaEvent)
  }

  it('escreve um evento por linha data:', async () => {
    const events = await read(sseStream(async (send) => {
      send({ type: 'delta', text: 'oi' })
      send({ type: 'done', reply: { text: 'oi', steps: [], proposals: [] } })
    }))
    expect(events.map(event => event.type)).toEqual(['delta', 'done'])
  })

  it('erro no meio vira evento de erro, sem detalhe interno', async () => {
    const events = await read(sseStream(async () => {
      throw new Error('segredo interno')
    }))
    expect(events).toEqual([{ type: 'error', message: 'Algo deu errado do nosso lado. Tente de novo.' }])
  })
})

describe('conversation', () => {
  it('leva a instrução da habilidade, o timbre do editor no /ajustar e só os nomes dos anexos antigos', () => {
    const list = conversation({
      messages: [
        { role: 'user', text: 'oi', files: ['foto.png'] },
        { role: 'assistant', text: 'Pronto.', proposals: [{ title: 'Creep', artist: 'Radiohead', part: 'Refrão', name: 'CREEP', tone: goodTone }] },
        { role: 'user', text: '/ajustar mais brilho' },
      ],
      tone: goodTone,
      presetName: 'CREEP',
    }, [])
    expect(list[0]).toMatchObject({ role: 'system' })
    expect(list[1]!.content).toContain('[Anexos enviados antes: foto.png]')
    expect(list[2]!.content).toContain('"typeId":5')
    expect(list[3]!.content).toContain('Habilidade escolhida: /ajustar')
    expect(list[3]!.content).toContain('Preset ativo: "CREEP"')
    expect(list[3]!.content).toContain('"tipo":"Fd65Dk"')
  })
})

describe('outra IA', () => {
  it('o prompt para copiar não fala das ferramentas e leva o pedido e o timbre quando a habilidade pede', () => {
    for (const skill of IA_SKILLS) {
      const prompt = externalPrompt(`${skill.slash} Creep – Radiohead`, { tone: goodTone, presetName: 'CREEP' })
      expect(prompt).not.toContain('propor_timbre')
      expect(prompt).toContain('Pedido: Creep – Radiohead')
      expect(prompt.includes('Timbre atual do editor')).toBe(Boolean(skill.withTone))
    }
    expect(externalPrompt('', { tone: null, presetName: null })).toContain('Escreva aqui a música')
  })

  it('confere cada timbre da resposta colada e tira os blocos do texto', () => {
    const good = { titulo: 'Come As You Are', artista: 'Nirvana', parte: 'Riff', timbre: goodTone }
    const bad = { titulo: 'Come As You Are', parte: 'Solo', timbre: { amp: { typeId: 999 } } }
    const text = `Riff com chorus.\n\n\`\`\`json\n${JSON.stringify(good)}\n\`\`\`\n\nSolo:\n\`\`\`json\n${JSON.stringify(bad)}\n\`\`\``
    const answer = pastedAnswer(text)
    expect(answer.text).toBe('Riff com chorus.\n\nSolo:')
    expect(answer.proposals).toMatchObject([{ title: 'Come As You Are', part: 'Riff' }])
    expect(answer.errors).toHaveLength(1)
    expect(answer.errors[0]).toMatch(/^Solo: /)
    expect(answer.errors[0]).not.toContain('propor_timbre')
    // Lista de timbres num bloco só.
    expect(pastedAnswer(JSON.stringify([good, { ...good, parte: 'Refrão' }])).proposals.map(item => item.part)).toEqual(['Riff', 'Refrão'])
    expect(pastedAnswer('sem timbre nenhum {"foo": 1}')).toEqual({ text: 'sem timbre nenhum {"foo": 1}', proposals: [], errors: [] })
  })
})
