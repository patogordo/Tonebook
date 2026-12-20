<!--
  Acima da cadeia, com o pedal ligado: o preset carregado nele, com ◀ ▶ para andar pelos presets (como no app
  oficial) e o nome editável. Gravar o nome grava o preset no próprio número (o ToneCommand faz igual, senão o pedal
  esquece o nome na próxima troca), por isso pede confirmação. "Todos os presets" abre a grade com os 64 nomes.
  O pedal numera de 1, então tudo aqui é `slot + 1`.
-->
<script setup lang="ts">
import { nanocoreSpec } from '@nanocore/protocol'
import { ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw } from 'lucide-vue-next'

const PRESET_COUNT = nanocoreSpec.meta.presetSlots
/** Nome de um preset nunca gravado. */
const EMPTY_SLOT_NAME = 'preset'
const GRID_OPEN_KEY = 'tonebook.preset-grid-open'

const { state, isHardware, selectDevicePreset, readPresetNames, renameAndSaveActivePreset } = useNanocore()

const draft = ref(state.activeSlotName ?? '')
const editing = ref(false)
const saveFailed = ref(false)
const gridOpen = ref(false)
onMounted(() => {
  try {
    gridOpen.value = localStorage.getItem(GRID_OPEN_KEY) === '1'
  }
  catch {
    // Sem armazenamento: a grade começa fechada.
  }
})
watch(() => state.activeSlotName, (name) => {
  if (!editing.value) draft.value = name ?? ''
})

const busy = computed(() => state.presetSwitchingTo !== null)
const pad = (slot: number) => String(slot + 1).padStart(2, '0')
const changed = computed(() => {
  const name = draft.value.trim()
  return !!state.activeSlotName && !!name && name !== state.activeSlotName
})

function step(delta: number) {
  void selectDevicePreset((state.activeSlot + delta + PRESET_COUNT) % PRESET_COUNT)
}

function toggleGrid() {
  gridOpen.value = !gridOpen.value
  try {
    localStorage.setItem(GRID_OPEN_KEY, gridOpen.value ? '1' : '0')
  }
  catch {
    // Não fica lembrado; tudo bem.
  }
}

async function saveName() {
  const name = draft.value.trim()
  if (!changed.value) return
  // Grava na memória do pedal: só com confirmação.
  if (!window.confirm(t('devicePresets.renameConfirm', { number: state.activeSlot + 1, name }))) return
  saveFailed.value = false
  saveFailed.value = !(await renameAndSaveActivePreset(name))
}

function revert() {
  draft.value = state.activeSlotName ?? ''
  editing.value = false
}
</script>

<template>
  <Card
    v-if="isHardware"
    class="gap-3 py-3"
    :aria-busy="busy || state.presetNamesLoading"
  >
    <CardContent class="flex flex-col gap-3 px-3 sm:px-4">
      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          :disabled="busy"
          :aria-label="t('devicePresets.prev')"
          @click="step(-1)"
        >
          <ChevronLeft />
        </Button>
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <span
            v-if="busy"
            class="flex items-center gap-2 text-sm text-muted-foreground"
            role="status"
          >
            <LoaderCircle class="size-4 animate-spin" />
            {{ t('devicePresets.switchingNumber', { number: (state.presetSwitchingTo ?? 0) + 1 }) }}
          </span>
          <template v-else>
            <span class="font-mono text-2xl font-semibold text-brand tabular-nums">{{ pad(state.activeSlot) }}</span>
            <Input
              v-if="state.activeSlotName !== null"
              v-model="draft"
              maxlength="8"
              class="h-9 w-32 font-mono"
              :aria-label="t('devicePresets.rename')"
              :title="t('devicePresets.rename')"
              @focus="editing = true"
              @blur="editing = false"
              @keydown.enter="saveName"
              @keydown.esc="revert"
            />
            <Button
              v-if="changed"
              size="sm"
              @click="saveName"
            >
              {{ t('devicePresets.saveName') }}
            </Button>
          </template>
        </div>
        <Button
          variant="outline"
          size="icon"
          :disabled="busy"
          :aria-label="t('devicePresets.next')"
          @click="step(1)"
        >
          <ChevronRight />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          :aria-expanded="gridOpen"
          aria-controls="preset-browser-grid"
          @click="toggleGrid"
        >
          {{ t('devicePresets.all') }}
          <ChevronDown
            class="transition-transform"
            :class="gridOpen && 'rotate-180'"
          />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          :disabled="state.presetNamesLoading"
          :aria-label="t('devicePresets.refresh')"
          :title="t('devicePresets.refresh')"
          @click="readPresetNames"
        >
          <RefreshCw :class="state.presetNamesLoading && 'animate-spin'" />
        </Button>
      </div>

      <p
        v-if="saveFailed"
        class="text-sm text-destructive"
        role="alert"
      >
        {{ t('devicePresets.renameSaveFailed') }}
      </p>

      <div
        v-if="gridOpen"
        id="preset-browser-grid"
      >
        <p
          v-if="state.presetNamesLoading && !state.presetNames"
          class="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <LoaderCircle class="size-4 animate-spin" />
          {{ t('devicePresets.loading') }}
        </p>
        <ol
          v-if="state.presetNames"
          class="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8"
        >
          <li
            v-for="slot in PRESET_COUNT"
            :key="slot"
          >
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
              :class="[
                slot - 1 === state.activeSlot ? 'border-brand bg-brand-soft' : 'border-transparent',
                state.presetNames[slot - 1] === EMPTY_SLOT_NAME && 'text-muted-foreground',
              ]"
              :aria-current="slot - 1 === state.activeSlot ? 'true' : undefined"
              :disabled="busy"
              @click="selectDevicePreset(slot - 1)"
            >
              <span class="font-mono text-muted-foreground tabular-nums">{{ pad(slot - 1) }}</span>
              <span class="truncate font-mono">{{ state.presetNames[slot - 1] ?? '—' }}</span>
              <LoaderCircle
                v-if="slot - 1 === state.presetSwitchingTo"
                class="ml-auto size-3 animate-spin"
              />
            </button>
          </li>
        </ol>
      </div>
    </CardContent>
  </Card>
</template>
