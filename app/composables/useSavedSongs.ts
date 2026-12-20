// Músicas montadas pela IA e guardadas neste navegador. O editor lista junto das prontas; a IA guarda aqui.
// Tudo o que volta do localStorage passa de novo pelo validador de timbre.
import type { Song } from '#shared/songs'
import { checkTone } from '#shared/tone'

const KEY = 'tonebook.songs.v1'
const songs = ref<Song[]>([])
let loaded = false

function load(): Song[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    if (!Array.isArray(list)) return []
    return list.flatMap((raw: Partial<Song>) => {
      if (typeof raw?.title !== 'string' || typeof raw.artist !== 'string' || !Array.isArray(raw.parts)) return []
      const parts = raw.parts.filter(p => typeof p?.name === 'string' && checkTone(p.tone).errors.length === 0)
      return parts.length ? [{ title: raw.title, artist: raw.artist, parts: parts.map(p => ({ name: p.name, hint: String(p.hint ?? ''), tone: p.tone })) }] : []
    })
  }
  catch {
    return []
  }
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(songs.value))
    return true
  }
  catch {
    return false
  }
}

const same = (a: Song, b: Song) => a.title.toLowerCase() === b.title.toLowerCase() && a.artist.toLowerCase() === b.artist.toLowerCase()

export function useSavedSongs() {
  if (!loaded && import.meta.client) {
    songs.value = load()
    loaded = true
  }
  return {
    songs: readonly(songs),
    /** Guarda (troca a de mesmo título e artista). Devolve false se o navegador não deixou gravar. */
    save(song: Song) {
      songs.value = [...songs.value.filter(s => !same(s, song)), structuredClone(toRaw(song))]
      return persist()
    },
    remove(song: Song) {
      songs.value = songs.value.filter(s => !same(s, song))
      persist()
    },
  }
}
