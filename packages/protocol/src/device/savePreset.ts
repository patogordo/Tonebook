/**
 * Salvar um preset na memória do pedal e conferir que ficou lá. É o que o Tonebook chama de
 * "salvar de verdade": o comando 0x46 grava só o preset ATIVO, então o preset de destino é
 * carregado e conferido antes; o timbre vai pelo SysEx (o mesmo caminho do app oficial, não CC);
 * e, depois do "ok" do pedal, o preset é lido de novo da memória (0x41) e comparado com o que foi
 * mandado. "Salvo" só quando a leitura bate.
 *
 * Usado pelo navegador (Web MIDI e Bluetooth) e pelo Node (servidor MCP e testes no pedal).
 */
import { nanocoreSpec } from '../data/nanocoreSpec'
import type { ParamSpec } from '../data/types'
import { normalizedToReal, realToNormalized } from '../midi/scaling'
import { activeParams, findType } from '../patch/patchDefaults'
import type { PatchState } from '../patch/patchTypes'
import type { NanoCoreDevice } from './NanoCoreDevice'
import type { DeviceSnapshot } from './snapshot'

/** O pedal guarda até 8 caracteres ASCII visíveis no nome. */
export const PRESET_NAME_PATTERN = /^[\x20-\x7e]{1,8}$/

/** Diferença tolerada entre o valor mandado e o lido, na escala 0–1 do pedal (float32 e curvas). */
const NORMALIZED_TOLERANCE = 0.01

export type SavePresetStep = 'backup' | 'select' | 'send' | 'save' | 'verify' | 'done'

export interface SavePresetResult {
  /** O pedal confirmou a gravação (status 0). */
  ok: boolean
  /** A leitura da memória depois de salvar bateu com o que foi mandado. `null`: não deu para ler. */
  verified: boolean | null
  /** Onde parou (ou `done`). */
  step: SavePresetStep
  /** Resumo em português para mostrar à pessoa. */
  message: string
  /** O que o preset guardava antes, para desfazer. `null` quando a leitura falhou. */
  backup: { name: string | null, patch: PatchState } | null
  /** O que a leitura depois de salvar mostrou diferente do que foi mandado. */
  mismatches: string[]
}

export interface SavePresetOptions {
  /** Preset de destino, de 0 a 63 (o pedal mostra de 1 a 64). */
  slot: number
  patch: PatchState
  /** Nome no pedal, até 8 caracteres ASCII. */
  name: string
  /** Ordem da cadeia. Sem ela, a ordem que o preset já tem fica. */
  chainOrder?: string[] | null
  onStep?: (step: SavePresetStep) => void
  /** Espera depois de carregar o preset e depois de mandar o timbre (o pedal processa a fila). */
  settleMs?: number
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const toNormalized = (spec: ParamSpec, value: number) =>
  spec.kind === 'range' ? realToNormalized(spec.min, spec.max, value, spec.curve) : value / Math.max(1, spec.options.length - 1)

const shown = (spec: ParamSpec, normalized: number) => {
  if (spec.kind === 'enum') return spec.options[Math.round(normalized * Math.max(1, spec.options.length - 1))] ?? '?'
  const real = normalizedToReal(spec.min, spec.max, normalized, spec.curve)
  return `${real.toFixed(spec.decimals ?? 0)}${spec.unit ?? ''}`
}

/** O REV grava o tipo pulando o id interno 4 (veja `applySnapshotToPatch`). */
const typeIdFromVariant = (blockId: string, variant: number) => (blockId === 'rev' && variant >= 5 ? variant - 1 : variant)

/**
 * Compara o que foi mandado com o que o preset guarda (leitura 0x41). Devolve as diferenças em
 * português; vazio quando bate. O Synth Mode não entra: ele não aparece na leitura da memória.
 */
export function compareSavedPreset(patch: PatchState, name: string, saved: NonNullable<DeviceSnapshot['state']>): string[] {
  const problems: string[] = []
  const savedName = saved.name?.trim() ?? null
  if (savedName !== name.trim()) problems.push(`Nome: mandado "${name.trim()}", gravado "${savedName ?? '?'}"`)

  for (const block of nanocoreSpec.blocks) {
    const want = patch[block.id]
    if (!want) continue
    const got = saved.decodedParams.get(block.id)
    if (!got) {
      problems.push(`${block.name}: não apareceu na leitura`)
      continue
    }
    if (got.on !== want.on) problems.push(`${block.name}: ${want.on ? 'ligado' : 'desligado'} → ${got.on ? 'ligado' : 'desligado'}`)
    // AMP e caixa: o modelo fica no rodapé do preset, não no byte de tipo do bloco.
    const model = block.id === 'amp' ? saved.parsed.ampModelIndex : block.id === 'cab' ? saved.parsed.cabModelIndex : null
    const typeId = model ?? typeIdFromVariant(block.id, got.variant)
    if (typeId !== want.typeId) {
      const typeName = (id: number) => block.types.find(type => type.id === id)?.name ?? `#${id}`
      problems.push(`${block.name}: tipo ${typeName(want.typeId)} → ${typeName(typeId)}`)
      continue
    }
    // Posição a posição, como o leitor do editor faz. Lista mais curta é normal em alguns tipos do FX2.
    const specs = activeParams(block, want.typeId)
    got.values.forEach((value, index) => {
      const spec = specs[index]
      if (!spec || want.params[spec.id] === undefined) return
      const expected = toNormalized(spec, want.params[spec.id]!)
      if (Math.abs(expected - value) > NORMALIZED_TOLERANCE) {
        problems.push(`${block.name} ${findType(block, want.typeId).name} ${spec.label}: ${shown(spec, expected)} → ${shown(spec, value)}`)
      }
    })
  }
  return problems
}

/**
 * Leva o preset `slot` ao timbre de `patch`, com o nome, grava na memória e confere lendo de volta.
 * Nunca grava outro preset: se o pedal não estiver (ou sair) do preset de destino, para antes do 0x46.
 */
export async function savePatchToSlot(device: NanoCoreDevice, options: SavePresetOptions): Promise<SavePresetResult> {
  const { slot, patch, name, chainOrder, onStep, settleMs = 400 } = options
  const shownSlot = slot + 1
  let backup: SavePresetResult['backup'] = null
  const result = (partial: Partial<SavePresetResult> & Pick<SavePresetResult, 'step' | 'message'>): SavePresetResult => ({
    ok: false,
    verified: null,
    backup,
    mismatches: [],
    ...partial,
  })

  if (!Number.isInteger(slot) || slot < 0 || slot >= nanocoreSpec.meta.presetSlots) {
    return result({ step: 'backup', message: `Preset ${shownSlot} não existe no pedal.` })
  }
  if (!PRESET_NAME_PATTERN.test(name)) {
    return result({ step: 'backup', message: 'O nome precisa ter de 1 a 8 caracteres, sem acento.' })
  }

  // 1. O que o preset guarda hoje, para desfazer depois.
  onStep?.('backup')
  backup = await device.readSavedPreset(slot)

  // 2. O 0x46 grava o preset ativo: carrega o destino e confere pelo estado ao vivo.
  onStep?.('select')
  let active = await device.readActiveSlot()
  for (let attempt = 1; active !== slot && attempt <= 3; attempt++) {
    device.recallProgram(slot)
    await sleep(settleMs * attempt)
    active = await device.readActiveSlot()
  }
  if (active === null) return result({ step: 'select', message: 'O pedal não respondeu. Confira o cabo e a conexão.' })
  if (active !== slot) return result({ step: 'select', message: `O pedal não foi para o preset ${shownSlot} (está no ${active + 1}). Nada foi gravado.` })

  // 3. Timbre, cadeia e nome, pelo SysEx do app oficial.
  onStep?.('send')
  device.sendFullPatch(patch)
  if (chainOrder?.length) device.sendChainOrder(chainOrder)
  device.renamePreset(name)
  await sleep(settleMs)
  const still = await device.readActiveSlot()
  if (still !== slot) {
    return result({ step: 'send', message: `O pedal saiu do preset ${shownSlot} durante o envio${still === null ? '' : ` (foi para o ${still + 1})`}. Nada foi gravado.` })
  }

  // 4. Grava. Repetir o pedido não tem efeito colateral: é o mesmo preset ativo.
  onStep?.('save')
  const saved = (await device.saveToSlot(slot)) || (await device.saveToSlot(slot))
  if (!saved) return result({ step: 'save', message: 'O pedal não confirmou a gravação. Tente de novo.' })

  // 5. Lê da memória e compara.
  onStep?.('verify')
  await sleep(150)
  const stored = (await device.readSavedState(slot)) ?? (await device.readSavedState(slot))
  if (!stored) {
    return result({ ok: true, step: 'verify', message: `O pedal confirmou a gravação no preset ${shownSlot}, mas não deu para ler de volta para conferir.` })
  }
  const mismatches = compareSavedPreset(patch, name, stored)
  if (mismatches.length) {
    return result({ ok: true, verified: false, step: 'verify', mismatches, message: `Gravado no preset ${shownSlot}, mas a leitura da memória mostrou ${mismatches.length === 1 ? 'uma diferença' : `${mismatches.length} diferenças`}.` })
  }
  onStep?.('done')
  return result({ ok: true, verified: true, step: 'done', message: `Salvo no preset ${shownSlot} como "${name}" e conferido na memória do pedal.` })
}
