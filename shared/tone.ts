// Timbre compacto: só os blocos ligados, com o tipo e os parâmetros em valor real (dB, ms, Hz…), como o editor
// mostra. É o formato das músicas prontas e o que a IA propõe; vira um patch completo com `toneToPatch`.
import { activeParams, buildDefaultPatch, findBlock, nanocoreSpec, remapParamsForType, validatePatch } from '@nanocore/protocol'
import type { PatchState } from '@nanocore/protocol'

export interface ToneBlock {
  typeId: number
  params?: Record<string, number>
}

/** Bloco ausente = desligado. Parâmetro ausente = valor padrão do tipo. */
export type Tone = Partial<Record<string, ToneBlock>>

export const TONE_BLOCK_IDS = nanocoreSpec.blocks.map(b => b.id)

export interface ToneCheck {
  ok: boolean
  /** Patch completo, com valores presos ao intervalo de cada parâmetro. */
  patch: PatchState
  /** Problemas encontrados, em português, para a IA corrigir ou para mostrar na tela. */
  errors: string[]
}

/** Confere e normaliza um timbre vindo de fora (IA, arquivo). Erros não param a conversão: o que é válido entra. */
export function checkTone(input: unknown): ToneCheck {
  const patch = buildDefaultPatch()
  const errors: string[] = []
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, patch, errors: ['O timbre precisa ser um objeto { bloco: { typeId, params } }.'] }
  }
  for (const [blockId, raw] of Object.entries(input as Record<string, unknown>)) {
    if (!TONE_BLOCK_IDS.includes(blockId)) {
      errors.push(`Bloco "${blockId}" não existe. Use: ${TONE_BLOCK_IDS.join(', ')}.`)
      continue
    }
    if (raw === null || raw === undefined) continue
    const block = findBlock(blockId)
    const b = (typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    const type = block.types.find(t => t.id === b.typeId)
    if (!type) {
      errors.push(`${blockId}: typeId ${String(b.typeId)} não existe; use um id de ${block.types.map(t => t.id).join(', ')}.`)
      continue
    }
    const specs = activeParams(block, type.id)
    const params = remapParamsForType(block, type, {})
    const rawParams = (typeof b.params === 'object' && b.params !== null ? b.params : {}) as Record<string, unknown>
    for (const [paramId, value] of Object.entries(rawParams)) {
      const spec = specs.find(p => p.id === paramId)
      if (!spec) {
        errors.push(`${blockId}/${type.name}: parâmetro "${paramId}" não existe. Use: ${specs.map(p => p.id).join(', ')}.`)
        continue
      }
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        errors.push(`${blockId}.${paramId}: valor precisa ser número.`)
        continue
      }
      if (spec.kind === 'enum') {
        const index = Math.round(value)
        if (index < 0 || index >= spec.options.length) errors.push(`${blockId}.${paramId}: opção ${value} não existe (0 a ${spec.options.length - 1}).`)
        params[paramId] = Math.min(spec.options.length - 1, Math.max(0, index))
      }
      else {
        if (value < spec.min || value > spec.max) errors.push(`${blockId}.${paramId}: ${value} fora de ${spec.min}..${spec.max}${spec.unit ? ` ${spec.unit}` : ''}; preso ao limite.`)
        params[paramId] = Math.min(spec.max, Math.max(spec.min, value))
      }
    }
    patch[blockId] = { on: true, typeId: type.id, params }
  }
  const valid = validatePatch(patch)
  if (!valid.ok) errors.push(valid.error)
  return { ok: errors.length === 0, patch: valid.ok ? valid.patch : patch, errors }
}

export function toneToPatch(tone: Tone): PatchState {
  return checkTone(tone).patch
}

/** Caminho inverso: os blocos ligados do patch, com todos os parâmetros do tipo. Synth fica de fora. */
export function patchToTone(patch: PatchState): Tone {
  const tone: Tone = {}
  for (const blockId of TONE_BLOCK_IDS) {
    const state = patch[blockId]
    if (!state?.on) continue
    const params: Record<string, number> = {}
    for (const p of activeParams(findBlock(blockId), state.typeId)) {
      const v = state.params[p.id]
      if (v !== undefined) params[p.id] = Math.round(v * 100) / 100
    }
    tone[blockId] = { typeId: state.typeId, params }
  }
  return tone
}
