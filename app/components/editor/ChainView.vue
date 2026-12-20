<!--
  A cadeia de efeitos na ordem do pedal. Clique escolhe o bloco; arrastar muda a ordem (vai para o pedal na hora).
  Os botões de mover servem ao teclado e ao celular, onde o arrastar do HTML não funciona. Com o Modo Synth ligado,
  o pedal troca AMP e CAB pelo bloco Synth, e a cadeia mostra o mesmo.
-->
<script setup lang="ts">
import { findBlock, synthModeSupported } from '@nanocore/protocol'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{ selected: string }>()
const emit = defineEmits<{ select: [blockId: string] }>()
const { state, setChainOrder, setBlockOn, moveBlockInChain } = useNanocore()

const HIDDEN_WHEN_SYNTH_ON = ['amp', 'cab']
const synthSupported = computed(() => synthModeSupported(state.firmwareCapability))
const synthOn = computed(() => state.patch.synth?.on ?? false)
const visibleChain = computed(() => (synthOn.value ? state.chainOrder.filter(id => !HIDDEN_WHEN_SYNTH_ON.includes(id)) : state.chainOrder))
const visibleIds = computed(() => (synthOn.value ? ['synth', ...visibleChain.value] : visibleChain.value))
const name = (blockId: string) => t(`block.${blockId}.name`, { defaultValue: findBlock(blockId).name })

// O bloco escolhido precisa estar na tela: AMP e CAB somem com o Modo Synth (e o Synth some sem ele).
watchEffect(() => {
  if (!visibleIds.value.includes(props.selected) && visibleIds.value[0]) emit('select', visibleIds.value[0])
})

// Só para o visual; a ordem nova sai do `dataTransfer`, não daqui.
const draggedId = ref<string | null>(null)
const dragOverId = ref<string | null>(null)

/** Tira `draggedId` da ordem e põe antes de `targetId` (ou depois, se soltou na metade direita). */
function reorder(order: string[], dragged: string, target: string, after: boolean) {
  const without = order.filter(id => id !== dragged)
  const index = without.indexOf(target) + (after ? 1 : 0)
  return [...without.slice(0, index), dragged, ...without.slice(index)]
}

function onDragStart(event: DragEvent, blockId: string) {
  draggedId.value = blockId
  event.dataTransfer?.setData('text/plain', blockId)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}

function onDragOver(event: DragEvent, blockId: string) {
  if (!event.dataTransfer?.types.includes('text/plain')) return
  event.preventDefault() // sem isso o drop não acontece
  event.dataTransfer.dropEffect = 'move'
  dragOverId.value = blockId
}

function onDrop(event: DragEvent, blockId: string) {
  event.preventDefault()
  const source = event.dataTransfer?.getData('text/plain')
  if (source && source !== blockId && state.chainOrder.includes(source)) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    setChainOrder(reorder(state.chainOrder, source, blockId, event.clientX - rect.left > rect.width / 2))
  }
  onDragEnd()
}

function onDragEnd() {
  draggedId.value = dragOverId.value = null
}

const selectedIndex = computed(() => state.chainOrder.indexOf(props.selected))
</script>

<template>
  <Card class="gap-3 py-4">
    <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
      <CardTitle>{{ t('nav.chain') }}</CardTitle>
      <div
        v-if="synthSupported"
        class="flex items-center gap-2"
      >
        <Label
          for="synth-mode"
          class="text-sm"
        >{{ t('synth.title') }}</Label>
        <Switch
          id="synth-mode"
          :model-value="synthOn"
          @update:model-value="setBlockOn('synth', $event)"
        />
      </div>
    </CardHeader>

    <CardContent class="flex flex-col gap-3 px-4 sm:px-6">
      <ol
        class="flex flex-wrap items-center gap-x-1 gap-y-2"
        :aria-label="t('nav.chain')"
      >
        <li
          v-for="(blockId, index) in visibleIds"
          :key="blockId"
          class="flex items-center gap-1"
        >
          <div
            :draggable="blockId !== 'synth'"
            class="rounded-lg"
            :class="[
              blockId !== 'synth' && 'cursor-grab active:cursor-grabbing',
              draggedId === blockId && 'opacity-40',
              dragOverId === blockId && 'outline-2 outline-offset-2 outline-dashed outline-brand',
            ]"
            @dragstart="onDragStart($event, blockId)"
            @dragover="blockId !== 'synth' && onDragOver($event, blockId)"
            @drop="blockId !== 'synth' && onDrop($event, blockId)"
            @dragend="onDragEnd"
          >
            <button
              type="button"
              class="relative flex min-h-14 min-w-14 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              :class="selected === blockId ? 'border-brand bg-brand-soft text-foreground' : 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground'"
              :aria-pressed="selected === blockId"
              :aria-label="`${name(blockId)}: ${state.patch[blockId]?.on ? t('block.on') : t('block.off')}`"
              @click="emit('select', blockId)"
            >
              <span
                class="absolute top-1.5 right-1.5 size-1.5 rounded-full"
                :class="state.patch[blockId]?.on ? 'bg-(--ok)' : 'bg-muted-foreground/30'"
                aria-hidden="true"
              />
              <EditorIcon
                :name="blockId"
                class="size-5"
                :class="state.patch[blockId]?.on ? 'text-brand' : 'opacity-60'"
              />
              <span aria-hidden="true">{{ name(blockId) }}</span>
            </button>
          </div>
          <span
            v-if="index < visibleIds.length - 1"
            class="text-muted-foreground/60"
            aria-hidden="true"
          >›</span>
        </li>
      </ol>

      <div
        v-if="selectedIndex >= 0"
        class="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
      >
        <span>{{ t('chain.position', { name: name(selected) }) }}</span>
        <Button
          variant="outline"
          size="sm"
          :disabled="selectedIndex === 0"
          :aria-label="t('chain.moveLeft', { name: name(selected) })"
          @click="moveBlockInChain(selected, 'left')"
        >
          <ChevronLeft />
          {{ t('chain.moveLeftShort') }}
        </Button>
        <Button
          variant="outline"
          size="sm"
          :disabled="selectedIndex === state.chainOrder.length - 1"
          :aria-label="t('chain.moveRight', { name: name(selected) })"
          @click="moveBlockInChain(selected, 'right')"
        >
          {{ t('chain.moveRightShort') }}
          <ChevronRight />
        </Button>
      </div>
      <p class="text-xs text-muted-foreground">
        {{ t('chain.dragHint') }}
      </p>
    </CardContent>
  </Card>
</template>
