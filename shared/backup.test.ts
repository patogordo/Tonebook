import { describe, expect, it } from 'vitest'
import { buildDefaultPatch } from '@nanocore/protocol'
import { readBackup } from './backup'

const backup = (data: Record<string, unknown>, extra: Record<string, unknown> = {}) => JSON.stringify({ app: 'tonebook', version: 1, exportedAt: '2026-12-19T00:00:00Z', data, ...extra })

describe('readBackup', () => {
  it('devolve as chaves conhecidas e tira os presets com patch inválido', () => {
    const presets = JSON.stringify([{ id: 'a', name: 'Bom', patch: buildDefaultPatch(), createdAt: 1, updatedAt: 2 }, { id: 'b', name: 'Ruim', patch: { amp: 1 } }])
    const result = readBackup(backup({ 'tonebook.presets.v1': presets, 'tonebook.songs.v1': '[]', 'outra.chave': 'x', 'tonebook.ia.v1': 5 }))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(Object.keys(result.data).sort()).toEqual(['tonebook.presets.v1', 'tonebook.songs.v1'])
    expect(JSON.parse(result.data['tonebook.presets.v1']!)).toMatchObject([{ id: 'a', name: 'Bom', createdAt: 1, updatedAt: 2 }])
    expect(result.skipped).toBe(1)
  })

  it('recusa o que não é backup do Tonebook', () => {
    expect(readBackup('não é json')).toMatchObject({ ok: false, error: 'O arquivo não é um JSON.' })
    expect(readBackup(JSON.stringify([{ patch: {} }]))).toMatchObject({ ok: false, error: 'Este arquivo não é um backup do Tonebook.' })
    expect(readBackup(backup({}, { version: 2 }))).toMatchObject({ ok: false, error: 'Este backup é de outra versão do Tonebook.' })
    expect(readBackup(backup({ 'tonebook.presets.v1': '{"x":1}' }))).toMatchObject({ ok: false, error: 'Os presets do backup estão corrompidos.' })
    expect(readBackup(backup({}))).toMatchObject({ ok: false, error: 'O backup está vazio.' })
  })
})
