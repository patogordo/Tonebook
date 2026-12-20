import { describe, expect, it } from 'vitest'
import { SONGS } from './songs'
import { checkTone, patchToTone, toneToPatch } from './tone'

describe('timbre compacto', () => {
  it('todas as músicas prontas passam no validador', () => {
    for (const song of SONGS) {
      for (const part of song.parts) expect(checkTone(part.tone).errors, `${song.title} / ${part.name}`).toEqual([])
    }
  })

  it('ida e volta mantém blocos, tipos e valores', () => {
    const tone = SONGS[0]!.parts[0]!.tone
    const back = patchToTone(toneToPatch(tone))
    expect(Object.keys(back).sort()).toEqual(Object.keys(tone).sort())
    for (const [id, block] of Object.entries(tone)) {
      expect(back[id]!.typeId).toBe(block!.typeId)
      for (const [param, value] of Object.entries(block!.params ?? {})) expect(back[id]!.params![param]).toBeCloseTo(value, 1)
    }
    expect(toneToPatch(tone).synth!.on).toBe(false)
  })

  it('aponta bloco, tipo e parâmetro inválidos e prende o valor ao limite', () => {
    const { ok, errors, patch } = checkTone({ amp: { typeId: 99 }, foo: {}, rev: { typeId: 0, params: { mix: 500, nada: 1 } } })
    expect(ok).toBe(false)
    expect(errors.join('\n')).toMatch(/amp: typeId 99/)
    expect(errors.join('\n')).toMatch(/"foo" não existe/)
    expect(errors.join('\n')).toMatch(/"nada" não existe/)
    expect(patch.rev!.params.mix).toBe(100)
    expect(checkTone('x').ok).toBe(false)
  })
})
