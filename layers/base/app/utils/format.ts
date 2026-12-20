const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const relativeFormat = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

/** "1º de dezembro de 2026" (versões dos documentos legais, `AAAA-MM-DD`). */
export const formatLongDate = (value: string | Date) => dateFormat.format(new Date(value)).replace(/^1 de/, '1º de')

/** "11 de dez. de 2026, 14:30" no fuso do navegador. */
export const formatDateTime = (value: string | Date) => dateTimeFormat.format(new Date(value))

export const formatTime = (value: string | Date | number) => timeFormat.format(new Date(value))

/** "há 5 minutos", "ontem", "em 3 dias". */
export function formatRelative(value: string | Date) {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit)
  }
  return 'agora mesmo'
}

/** Tempo restante como "1:05:09" ou "04:59". */
export function formatCountdown(totalSeconds: number) {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const hours = Math.floor(s / 3600)
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return hours ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`
}

/** "Chrome no macOS" a partir do user agent (só para mostrar). */
export function describeUserAgent(userAgent: string | null | undefined) {
  if (!userAgent) return 'Aparelho desconhecido'
  const browser = /Edg\//.test(userAgent) ? 'Edge' : /OPR\//.test(userAgent) ? 'Opera' : /Firefox\//.test(userAgent) ? 'Firefox' : /Chrome\//.test(userAgent) ? 'Chrome' : /Safari\//.test(userAgent) ? 'Safari' : null
  const system = /iPhone|iPad/.test(userAgent) ? 'iOS' : /Android/.test(userAgent) ? 'Android' : /Mac OS X/.test(userAgent) ? 'macOS' : /Windows/.test(userAgent) ? 'Windows' : /Linux/.test(userAgent) ? 'Linux' : null
  if (browser && system) return `${browser} no ${system}`
  return browser ?? system ?? userAgent.slice(0, 60)
}

/** IPv6 por extenso ("0000:…:0001") fica curto ("::1"), como o resto do sistema mostra. IPv4 passa direto. */
export function formatIp(ip: string) {
  if (!/^[\da-f]{1,4}(?::[\da-f]{1,4}){7}$/i.test(ip)) return ip
  const short = ip.split(':').map(group => group.replace(/^0+(?=.)/, '').toLowerCase()).join(':')
  const runs = short.match(/(?:^|:)0(?::0)+(?::|$)/g)
  return runs ? short.replace(runs.reduce((a, b) => (b.length > a.length ? b : a)), '::') : short
}
