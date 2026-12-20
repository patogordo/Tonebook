// O salvar de verdade: só grava o preset de destino quando ele é o ativo, e só diz "conferido"
// quando a leitura da memória (0x41) bate com o que foi mandado. O pedal é simulado com capturas reais.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NanoCoreDevice } from '../NanoCoreDevice'
import { compareSavedPreset, savePatchToSlot } from '../savePreset'
import { applySnapshotToPatch, buildSnapshot } from '../snapshot'
import { buildDefaultPatch } from '../../patch/patchDefaults'
import { parseActiveSlotFromAmpProfile } from '../../midi/presetReader'
import { buildReplyFrame } from '../../midi/segmentedReplies'
import { parseCommandMessage } from '../../midi/sysex'
import { FakeTransport } from '../../testing/FakeTransport'
import { LIVE_FX2_TYPE7, SLOT0_CLNARP_P1, SLOT0_CLNARP_P2 } from '../../testing/realCaptures'

afterEach(() => vi.useRealTimers())

const LIVE_SLOT = parseActiveSlotFromAmpProfile(LIVE_FX2_TYPE7)!
const retag = (frame: number[], slot: number) => frame.map((b, i) => (i === 15 ? slot : b))
const SAVED = buildSnapshot(null, retag(SLOT0_CLNARP_P1, LIVE_SLOT), retag(SLOT0_CLNARP_P2, LIVE_SLOT))
const SAVED_PATCH = applySnapshotToPatch(buildDefaultPatch(), SAVED)

/** Um pedal parado em `LIVE_SLOT` que guarda o preset das capturas e responde ao 0x46 com `status`. */
function pedal({ status = 0, active = LIVE_SLOT }: { status?: number, active?: number } = {}) {
  const t = new FakeTransport()
  let page = 0
  t.onSysEx = (bytes) => {
    const opcode = bytes[9]
    // No 0x63, o preset ativo é o byte 16 do quadro (15 sem o F0).
    if (opcode === 0x63) return [LIVE_FX2_TYPE7.map((b, i) => (i === 16 ? active : b))]
    if (opcode === 0x41) return [retag(++page % 2 === 1 ? SLOT0_CLNARP_P1 : SLOT0_CLNARP_P2, LIVE_SLOT)]
    if (opcode === 0x46) {
      const request = parseCommandMessage(bytes)!
      return [buildReplyFrame(request.seq, 0x46, status, request.payload)]
    }
    return []
  }
  return t
}

const saves = (t: FakeTransport) => t.sent.filter(m => m.kind === 'sysex' && m.bytes?.[9] === 0x46).length

async function run(t: FakeTransport, slot: number, patch = SAVED_PATCH, name = SAVED.name!) {
  vi.useFakeTimers()
  const promise = savePatchToSlot(new NanoCoreDevice(t, 'nc'), { slot, patch, name, settleMs: 0 })
  await vi.runAllTimersAsync()
  return promise
}

describe('savePatchToSlot', () => {
  it('grava e confere quando a leitura da memória bate com o que foi mandado', async () => {
    const t = pedal()
    const result = await run(t, LIVE_SLOT)
    expect(result).toMatchObject({ ok: true, verified: true, step: 'done', mismatches: [] })
    expect(result.backup?.name).toBe(SAVED.name)
    expect(saves(t)).toBe(1)
    // O timbre vai pelo SysEx (como o app oficial), e o nome antes do 0x46.
    const order = t.sent.map(m => m.description ?? '')
    expect(order.findIndex(d => d.startsWith('Rename patch'))).toBeLessThan(order.findIndex(d => d.startsWith('Save to slot')))
  })

  it('não grava quando o pedal não vai para o preset de destino', async () => {
    const t = pedal({ active: 3 })
    const result = await run(t, LIVE_SLOT)
    expect(result).toMatchObject({ ok: false, step: 'select' })
    expect(saves(t)).toBe(0)
    // Tentou carregar o destino por Program Change.
    expect(t.sent.some(m => m.kind === 'pc' && m.program === LIVE_SLOT)).toBe(true)
  })

  it('não diz "salvo" quando o pedal responde ao 0x46 com erro', async () => {
    const result = await run(pedal({ status: 4 }), LIVE_SLOT)
    expect(result).toMatchObject({ ok: false, step: 'save' })
  })

  it('aponta a diferença quando a memória não guardou o que foi mandado', async () => {
    const patch = structuredClone(SAVED_PATCH)
    patch.amp!.params.gain = patch.amp!.params.gain! > 5 ? 1 : 9
    patch.del!.on = !patch.del!.on
    const result = await run(pedal(), LIVE_SLOT, patch)
    expect(result).toMatchObject({ ok: true, verified: false, step: 'verify' })
    expect(result.mismatches.some(m => m.startsWith('AMP'))).toBe(true)
    expect(result.mismatches.some(m => m.startsWith('DEL'))).toBe(true)
  })

  it('recusa nome com acento ou longo demais antes de falar com o pedal', async () => {
    const t = pedal()
    expect(await run(t, LIVE_SLOT, SAVED_PATCH, 'Canção')).toMatchObject({ ok: false })
    expect(await run(t, LIVE_SLOT, SAVED_PATCH, 'NomeLongo9')).toMatchObject({ ok: false })
    expect(t.sent).toHaveLength(0)
  })
})

describe('compareSavedPreset', () => {
  it('confere o nome sem os espaços que o pedal põe no fim', () => {
    expect(compareSavedPreset(SAVED_PATCH, `${SAVED.name}  `, SAVED)).toEqual([])
    expect(compareSavedPreset(SAVED_PATCH, 'Outro', SAVED)[0]).toMatch(/^Nome/)
  })
})
