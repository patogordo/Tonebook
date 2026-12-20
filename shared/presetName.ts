// Nome sugerido no pedal para uma parte de música: até 8 caracteres, só letras e números ASCII (o pedal não
// mostra acento). Com várias partes, o fim do nome é o começo da parte, para "Creep" virar "CreepVer" e "CreepRef".
const ascii = (text: string) => text.normalize('NFD').replace(/[^A-Za-z0-9]/g, '')

export function suggestPresetName(title: string, part: string, partCount: number): string {
  const head = ascii(title)
  const tail = partCount > 1 ? ascii(part).slice(0, 3) : ''
  return (head.slice(0, 8 - tail.length) + tail || 'Tonebook').slice(0, 8)
}
