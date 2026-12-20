<!--
  As músicas: as prontas (shared/songs.ts) e as que a IA guardou neste navegador. "Enviar ao pedal" põe o timbre da
  parte na tela e no pedal, ao vivo (nada é gravado na memória), com um nome sugerido para quando for salvar.
-->
<script setup lang="ts">
import type { Song, SongPart } from '#shared/songs'
import { SONGS } from '#shared/songs'
import { suggestPresetName } from '#shared/presetName'
import { toneToPatch } from '#shared/tone'
import { Check, Send, Trash2 } from 'lucide-vue-next'

const emit = defineEmits<{ adjust: [] }>()
const { isHardware, applyPatch } = useNanocore()
const saved = useSavedSongs()

/** A parte que foi para o pedal por último, entre abas. */
const loaded = useState<{ song: string, part: string } | null>('tonebook-loaded-part', () => null)
const songKey = (song: Song) => `${song.title}\u0000${song.artist}`
const lists = computed(() => [
  { title: 'Músicas prontas', songs: SONGS, removable: false },
  { title: 'Músicas da IA neste navegador', songs: saved.songs.value as Song[], removable: true },
])

function send(song: Song, part: SongPart) {
  applyPatch(toneToPatch(part.tone), { name: suggestPresetName(song.title, part.name, song.parts.length) })
  loaded.value = { song: songKey(song), part: part.name }
}

const removing = ref<Song | null>(null)
function confirmRemove() {
  if (!removing.value) return
  if (loaded.value?.song === songKey(removing.value)) loaded.value = null
  saved.remove(removing.value)
  removing.value = null
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <p class="text-sm text-muted-foreground">
      Escolha a parte e envie: o timbre vai para o pedal na hora, no preset que estiver ativo, sem gravar. Ajuste na
      cadeia, dê um nome e use <strong class="font-medium text-foreground">Salvar no pedal</strong> para guardar.
      Os timbres foram pensados para guitarra com humbuckers; use como ponto de partida e ajuste no ouvido.
    </p>
    <p
      v-if="!isHardware"
      class="-mt-4 text-sm text-muted-foreground"
    >
      Sem o pedal conectado, o timbre fica só na tela.
    </p>

    <section
      v-for="list in lists"
      :key="list.title"
      class="flex flex-col gap-3"
    >
      <h2 class="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {{ list.title }}
      </h2>
      <p
        v-if="list.songs.length === 0"
        class="text-sm text-muted-foreground"
      >
        Nenhuma ainda. Peça uma música na tela da
        <NuxtLink
          to="/ia"
          class="font-medium text-brand underline-offset-4 hover:underline"
        >IA</NuxtLink>
        e ela aparece aqui.
      </p>
      <ul class="grid gap-3 md:grid-cols-2">
        <li
          v-for="song in list.songs"
          :key="songKey(song)"
        >
          <Card class="h-full gap-3 py-4">
            <CardHeader class="flex flex-row items-start justify-between gap-3 px-4">
              <div class="min-w-0">
                <CardTitle class="text-base">
                  {{ song.title }}
                </CardTitle>
                <CardDescription>{{ song.artist }}</CardDescription>
              </div>
              <Button
                v-if="list.removable"
                variant="ghost"
                size="icon-sm"
                class="text-muted-foreground hover:text-destructive"
                :aria-label="`Remover ${song.title} deste navegador`"
                @click="removing = song"
              >
                <Trash2 />
              </Button>
            </CardHeader>
            <CardContent class="flex flex-col gap-3 px-4">
              <div
                v-for="part in song.parts"
                :key="part.name"
                class="flex flex-col gap-2 rounded-lg border p-3"
                :class="loaded?.song === songKey(song) && loaded.part === part.name && 'border-brand bg-brand-soft'"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="font-medium">{{ part.name }}</span>
                  <Badge
                    v-if="loaded?.song === songKey(song) && loaded.part === part.name"
                    variant="outline"
                    class="border-brand/40 text-brand"
                  >
                    <Check />
                    Carregada
                  </Badge>
                </div>
                <p
                  v-if="part.hint"
                  class="text-sm text-muted-foreground"
                >
                  {{ part.hint }}
                </p>
                <div class="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    @click="send(song, part)"
                  >
                    <Send />
                    Enviar ao pedal
                  </Button>
                  <Button
                    v-if="loaded?.song === songKey(song) && loaded.part === part.name"
                    size="sm"
                    variant="outline"
                    @click="emit('adjust')"
                  >
                    Ajustar na cadeia
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </li>
      </ul>
    </section>

    <AlertDialog
      :open="removing !== null"
      @update:open="(open) => !open && (removing = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover {{ removing?.title }}?</AlertDialogTitle>
          <AlertDialogDescription>
            A música sai deste navegador. Os presets já gravados no pedal continuam lá.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            class="bg-destructive text-white hover:bg-destructive/90"
            @click="confirmRemove"
          >
            Remover
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
