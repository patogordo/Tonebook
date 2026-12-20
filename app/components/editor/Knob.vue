<!--
  Botão giratório de pedal: arraste na vertical (para cima aumenta) ou use as setas, PageUp/PageDown, Home e End
  com o foco. Mesmo contrato de um slider para leitor de tela (role="slider" e aria-value*). Sem v-model, guarda o
  próprio valor (como na referência de CC, que só quer cada mudança).
-->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '#layers/base/app/lib/utils'

const props = withDefaults(defineProps<{
  class?: HTMLAttributes['class']
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  label?: string
  /** Valor como a pessoa lê (ex. "3,2 kHz"), para o leitor de tela. */
  valueText?: string
}>(), { min: 0, max: 127, step: 1 })

const value = defineModel<number>({ default: 64 })

/** Pixels de arrasto para varrer a faixa inteira: um gesto firme para mudar muito, controle fino no fim. */
const DRAG_RANGE_PX = 150
let drag: { startY: number, startValue: number } | null = null

const angle = computed(() => {
  const span = props.max - props.min
  return -135 + (span ? (value.value - props.min) / span : 0) * 270
})

function commit(next: number) {
  const steps = Math.round((next - props.min) / props.step)
  const clamped = Math.min(props.max, Math.max(props.min, props.min + steps * props.step))
  const rounded = Number(clamped.toFixed(6))
  if (rounded !== value.value) value.value = rounded
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag = { startY: event.clientY, startValue: value.value }
}

function onPointerMove(event: PointerEvent) {
  if (!drag) return
  commit(drag.startValue + ((drag.startY - event.clientY) / DRAG_RANGE_PX) * (props.max - props.min))
}

function onPointerUp(event: PointerEvent) {
  drag = null
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
}

function onKeyDown(event: KeyboardEvent) {
  if (props.disabled) return
  const big = (props.max - props.min) / 10 || props.step
  const moves: Record<string, number> = {
    ArrowUp: value.value + props.step,
    ArrowRight: value.value + props.step,
    ArrowDown: value.value - props.step,
    ArrowLeft: value.value - props.step,
    PageUp: value.value + big,
    PageDown: value.value - big,
    Home: props.min,
    End: props.max,
  }
  const next = moves[event.key]
  if (next === undefined) return
  event.preventDefault()
  commit(next)
}
</script>

<template>
  <div
    role="slider"
    :tabindex="disabled ? -1 : 0"
    :aria-label="label"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="value"
    :aria-valuetext="valueText"
    :aria-disabled="disabled || undefined"
    :class="cn('relative size-11 shrink-0 cursor-grab touch-none rounded-full border-2 border-border bg-muted shadow-inner outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing aria-disabled:cursor-not-allowed aria-disabled:opacity-40', props.class)"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeyDown"
  >
    <div
      class="absolute inset-0"
      :style="{ transform: `rotate(${angle}deg)` }"
    >
      <div class="absolute top-0.5 left-1/2 h-2/5 w-0.5 -translate-x-1/2 rounded-full bg-brand" />
    </div>
  </div>
</template>
