// Backup de tudo o que o Tonebook guarda no navegador: presets, músicas, conversas da IA, nomes e anotações do
// pedal e preferências da tela. Vai num arquivo JSON e volta, neste ou em outro navegador.
import { validatePatch } from '@nanocore/protocol'

/** As chaves do localStorage que entram no backup (as mesmas da página de cookies). */
export const BACKUP_KEYS = [
  'tonebook.presets.v1',
  'tonebook.songs.v1',
  'tonebook.ia.v1',
  'tonebook.device-preset-names.v1',
  'tonebook.device-reference.v1',
  'tonebook.target-slot.v1',
  'tonebook.connection-collapsed',
  'tonebook.preset-grid-open',
] as const

export interface TonebookBackup {
  app: 'tonebook'
  version: 1
  exportedAt: string
  /** O valor de cada chave, como estava guardado. */
  data: Partial<Record<typeof BACKUP_KEYS[number], string>>
}

const PRESETS_KEY = 'tonebook.presets.v1'

/** Os presets locais com o patch conferido. A leitura deles no editor confia no que está guardado, por isso a conferência é aqui. */
function presetsFrom(raw: string, now: number) {
  const list = JSON.parse(raw) as unknown
  if (!Array.isArray(list)) throw new Error('os presets precisam ser uma lista')
  return list.flatMap((item) => {
    const valid = validatePatch(item?.patch)
    if (!valid.ok) return []
    return [{
      id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
      name: String(item.name ?? 'Preset').slice(0, 80),
      patch: valid.patch,
      createdAt: Number(item.createdAt) || now,
      updatedAt: Number(item.updatedAt) || now,
    }]
  })
}

/**
 * Confere um arquivo de backup e devolve o que gravar. Só entram as chaves conhecidas, com valor em texto; preset
 * com patch inválido fica de fora (contado em `skipped`). Músicas e conversas são conferidas de novo ao ler.
 */
export function readBackup(json: string, now = Date.now()): { ok: true, data: Record<string, string>, skipped: number } | { ok: false, error: string } {
  let backup: Partial<TonebookBackup> | null
  try {
    backup = JSON.parse(json) as Partial<TonebookBackup> | null
  }
  catch {
    return { ok: false, error: 'O arquivo não é um JSON.' }
  }
  if (backup?.app !== 'tonebook' || typeof backup.data !== 'object' || backup.data === null) return { ok: false, error: 'Este arquivo não é um backup do Tonebook.' }
  if (backup.version !== 1) return { ok: false, error: 'Este backup é de outra versão do Tonebook.' }
  const source = backup.data as Record<string, unknown>
  const data: Record<string, string> = {}
  let skipped = 0
  for (const key of BACKUP_KEYS) {
    const value = source[key]
    if (typeof value !== 'string') continue
    if (key !== PRESETS_KEY) {
      data[key] = value
      continue
    }
    try {
      const presets = presetsFrom(value, now)
      skipped = (JSON.parse(value) as unknown[]).length - presets.length
      data[key] = JSON.stringify(presets)
    }
    catch {
      return { ok: false, error: 'Os presets do backup estão corrompidos.' }
    }
  }
  if (!Object.keys(data).length) return { ok: false, error: 'O backup está vazio.' }
  return { ok: true, data, skipped }
}
