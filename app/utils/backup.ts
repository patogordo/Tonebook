// Baixar arquivo e o backup do Tonebook no localStorage. A conferência do arquivo fica em shared/backup.ts.
import { BACKUP_KEYS, type TonebookBackup } from '#shared/backup'

export function downloadJson(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

export function makeBackup(): TonebookBackup {
  const data: TonebookBackup['data'] = {}
  for (const key of BACKUP_KEYS) {
    const value = localStorage.getItem(key)
    if (value !== null) data[key] = value
  }
  return { app: 'tonebook', version: 1, exportedAt: new Date().toISOString(), data }
}

/** Grava as chaves do backup (as outras ficam como estão). Devolve false se o navegador não deixou gravar tudo. */
export function restoreBackup(data: Record<string, string>) {
  try {
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value)
    return true
  }
  catch {
    return false
  }
}
