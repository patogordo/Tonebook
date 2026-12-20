<!--
  Timbre que a IA propôs. Nada vai para o pedal sozinho: aplicar (ao vivo), guardar nas músicas e gravar na
  memória do pedal são botões, e gravar pede confirmação.
-->
<script setup lang="ts">
import { Check, CircleAlert, LoaderCircle, Music, Save, Zap } from 'lucide-vue-next'
import { toneToPatch } from '#shared/tone'

const props = defineProps<{ proposal: IaCardProposal, busy?: boolean }>()
const emit = defineEmits<{ update: [state: IaProposalState] }>()

const { state, isHardware, applyPatch, saveToPedal } = useNanocore()
const { songs, save } = useSavedSongs()

const lines = computed(() => summarizeTone(props.proposal.tone))
const heading = computed(() => [props.proposal.title, props.proposal.artist].filter(Boolean).join(' · '))
const slot = computed(() => state.targetSlot + 1)
const notice = ref<{ ok: boolean, text: string } | null>(null)
const id = useId()

function apply() {
  applyPatch(toneToPatch(props.proposal.tone), { name: props.proposal.name })
  emit('update', { applied: true })
  notice.value = {
    ok: true,
    text: state.connection.connected
      ? 'Aplicado ao vivo. Não ficou gravado na memória do pedal.'
      : 'Aplicado no editor. Conecte o pedal ou o simulador no editor para ouvir.',
  }
}

function store() {
  const { title, artist, part, hint, tone } = props.proposal
  const same = (value: string, other: string) => value.toLowerCase() === other.toLowerCase()
  const existing = songs.value.find(song => same(song.title, title) && same(song.artist, artist))
  // Outra parte da mesma música entra junto; a de mesmo nome é trocada.
  const parts = [...(existing?.parts.filter(item => !same(item.name, part)) ?? []), { name: part, hint, tone }]
  // JSON e não structuredClone: o timbre vem da conversa reativa e proxy aninhado não clona.
  if (save({ title, artist, parts: JSON.parse(JSON.stringify(parts)) })) {
    emit('update', { stored: true })
    notice.value = { ok: true, text: `Guardado em Músicas, no editor: ${title}, parte ${part}.` }
  }
  else {
    notice.value = { ok: false, text: 'O navegador não deixou guardar. Libere o armazenamento do site e tente de novo.' }
  }
}

// --- Gravar no preset ---
const confirming = ref(false)
const saving = computed(() => state.save.running)
const blocked = computed(() => {
  if (!isHardware.value) return 'Para gravar, conecte o NanoCore pelo USB ou pelo Bluetooth no editor. No simulador dá para aplicar e ouvir, mas não gravar.'
  return null
})

async function saveToSlot() {
  confirming.value = false
  notice.value = null
  applyPatch(toneToPatch(props.proposal.tone), { name: props.proposal.name })
  const result = await saveToPedal(state.targetSlot, props.proposal.name)
  if (!result) return
  emit('update', { applied: true, saved: { ok: result.ok, message: result.message, verified: result.verified, mismatches: [...result.mismatches] } })
}
</script>

<template>
  <section
    class="mt-3 overflow-hidden rounded-lg border bg-card shadow-xs"
    :aria-label="`Timbre proposto: ${heading}`"
  >
    <header class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b px-4 py-2.5">
      <p class="min-w-0 text-sm font-medium break-words">
        {{ heading }}<span
          v-if="proposal.part"
          class="font-normal text-muted-foreground"
        > · {{ proposal.part }}</span>
      </p>
      <span
        class="rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
        title="Nome no pedal"
      >{{ proposal.name }}</span>
    </header>

    <dl class="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-4 py-3 text-sm">
      <template
        v-for="line in lines"
        :key="line.block"
      >
        <dt class="truncate text-muted-foreground">
          {{ line.block }}
        </dt>
        <dd class="min-w-0 break-words">
          <span class="font-medium">{{ line.type }}</span>
          <span
            v-if="line.params"
            class="text-muted-foreground"
          > · {{ line.params }}</span>
        </dd>
      </template>
    </dl>

    <p
      v-if="proposal.hint"
      class="border-t px-4 py-2.5 text-sm text-pretty"
    >
      <span class="font-medium">Como tocar:</span> {{ proposal.hint }}
    </p>

    <footer class="space-y-2 border-t bg-muted/40 px-4 py-3">
      <div class="flex flex-wrap gap-2">
        <Button
          size="sm"
          :disabled="busy || saving"
          @click="apply"
        >
          <Check
            v-if="proposal.applied"
            aria-hidden="true"
          />
          <Zap
            v-else
            aria-hidden="true"
          />
          Aplicar no pedal
        </Button>
        <Button
          size="sm"
          variant="outline"
          :disabled="busy"
          @click="store"
        >
          <Check
            v-if="proposal.stored"
            aria-hidden="true"
          />
          <Music
            v-else
            aria-hidden="true"
          />
          {{ proposal.stored ? 'Guardado nas músicas' : 'Guardar nas músicas' }}
        </Button>
        <Button
          size="sm"
          variant="outline"
          :disabled="busy || saving || !!blocked"
          :aria-describedby="blocked ? `${id}-blocked` : undefined"
          @click="confirming = true"
        >
          <LoaderCircle
            v-if="saving"
            class="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          <Save
            v-else
            aria-hidden="true"
          />
          Salvar no preset {{ slot }}
        </Button>
      </div>
      <p
        v-if="blocked"
        :id="`${id}-blocked`"
        class="text-xs text-muted-foreground"
      >
        {{ blocked }}
      </p>
      <p
        v-if="notice"
        class="flex items-start gap-1.5 text-xs"
        :class="notice.ok ? 'text-muted-foreground' : 'text-destructive'"
        role="status"
      >
        {{ notice.text }}
      </p>
      <div
        v-if="proposal.saved"
        class="text-xs"
        role="status"
      >
        <p
          class="flex items-start gap-1.5"
          :class="proposal.saved.ok ? 'text-success' : 'text-destructive'"
        >
          <Check
            v-if="proposal.saved.ok"
            class="mt-px size-3.5 shrink-0"
            aria-hidden="true"
          />
          <CircleAlert
            v-else
            class="mt-px size-3.5 shrink-0"
            aria-hidden="true"
          />
          {{ proposal.saved.message }}
        </p>
        <p
          v-if="proposal.saved.ok && proposal.saved.verified === null"
          class="mt-1 text-muted-foreground"
        >
          Não deu para conferir lendo a memória do pedal.
        </p>
        <ul
          v-if="proposal.saved.mismatches.length"
          class="mt-1 list-disc pl-5 text-muted-foreground"
        >
          <li
            v-for="item in proposal.saved.mismatches"
            :key="item"
          >
            {{ item }}
          </li>
        </ul>
      </div>
    </footer>

    <AlertDialog v-model:open="confirming">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Gravar no preset {{ slot }}?</AlertDialogTitle>
          <AlertDialogDescription>
            O que está nele hoje vira um backup nos presets locais. O timbre "{{ proposal.name }}" fica na memória do pedal.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button @click="saveToSlot">
            Gravar no preset {{ slot }}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>
