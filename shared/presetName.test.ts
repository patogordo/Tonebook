import { describe, expect, it } from 'vitest'
import { PRESET_NAME_PATTERN } from '@nanocore/protocol'
import { suggestPresetName } from './presetName'
import { SONGS } from './songs'

describe('suggestPresetName', () => {
  it('usa só letras e números do título, até 8 caracteres', () => {
    expect(suggestPresetName('Let It Happen', 'Guitarra', 1)).toBe('LetItHap')
    expect(suggestPresetName('Jane!', 'Guitarra', 1)).toBe('Jane')
    expect(suggestPresetName('Ação', 'Riff', 1)).toBe('Acao')
  })

  it('com várias partes, termina com o começo da parte', () => {
    expect(suggestPresetName('Creep', 'Verso', 2)).toBe('CreepVer')
    expect(suggestPresetName('Creep', 'Refrão', 2)).toBe('CreepRef')
    expect(suggestPresetName('Seven Nation Army', 'Solo', 2)).toBe('SevenSol')
  })

  it('nunca devolve nome vazio', () => {
    expect(suggestPresetName('東京', '', 1)).toBe('Tonebook')
  })

  it('serve como nome no pedal para todas as músicas prontas', () => {
    for (const song of SONGS) {
      for (const part of song.parts) expect(suggestPresetName(song.title, part.name, song.parts.length)).toMatch(PRESET_NAME_PATTERN)
    }
  })
})
