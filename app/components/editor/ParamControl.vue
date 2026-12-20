<!-- Um parâmetro do bloco: knob (127 passos, como o pedal) e campo para o valor exato, ou lista para os de opções. -->
<script setup lang="ts">
import type { ParamSpec, RangeParam } from '@nanocore/protocol'

const props = defineProps<{ spec: ParamSpec, value: number }>()
const emit = defineEmits<{ change: [value: number] }>()

const id = useId()
const label = computed(() => t(`param.${props.spec.id}`, { defaultValue: props.spec.label }))

function decimalsFor(spec: RangeParam) {
  return spec.decimals ?? (Number.isInteger(spec.min) && Number.isInteger(spec.max) ? 0 : 2)
}

/** A unidade do campo exato é sempre a base (Hz, ms), não o kHz/s que a leitura usa para ficar curta. */
function baseUnit(spec: RangeParam) {
  if (spec.format === 'freq') return 'Hz'
  if (spec.format === 'time') return 'ms'
  return spec.unit
}

const shown = computed(() => {
  const { spec, value } = props
  if (spec.kind === 'enum') return t(`enum.${spec.options[value]?.toLowerCase()}`, { defaultValue: spec.options[value] ?? String(value) })
  const decimals = decimalsFor(spec)
  if (spec.format === 'freq') {
    if (Math.abs(value) < 1000) return `${value.toFixed(0)} Hz`
    const kHz = value / 1000
    return `${kHz % 1 === 0 ? kHz.toFixed(0) : kHz.toFixed(2)} kHz`
  }
  if (spec.format === 'time') return Math.abs(value) >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${value.toFixed(decimals)} ms`
  const number = value.toFixed(decimals)
  if (!spec.unit) return number
  return spec.unit.startsWith(':') ? `${number}${spec.unit}` : `${number} ${spec.unit}`
})

function commitExact(input: HTMLInputElement, spec: RangeParam) {
  const number = Number(input.value)
  if (input.value !== '' && !Number.isNaN(number)) emit('change', Math.min(spec.max, Math.max(spec.min, number)))
  // Fora da faixa ou vazio: o campo volta a mostrar o valor que valeu.
  void nextTick(() => (input.value = String(Number(props.value.toFixed(decimalsFor(spec))))))
}
</script>

<template>
  <div class="flex min-w-0 flex-col gap-2 rounded-lg border bg-background/50 p-2.5 sm:p-3">
    <div class="flex flex-wrap items-baseline justify-between gap-x-2">
      <label
        :for="id"
        class="truncate text-sm font-medium"
      >{{ label }}</label>
      <span class="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{{ shown }}</span>
    </div>

    <EditorNativeSelect
      v-if="spec.kind === 'enum'"
      :id="id"
      :model-value="value"
      @update:model-value="emit('change', Number($event))"
    >
      <option
        v-for="(option, index) in spec.options"
        :key="option"
        :value="index"
      >
        {{ t(`enum.${option.toLowerCase()}`, { defaultValue: option }) }}
      </option>
    </EditorNativeSelect>

    <div
      v-else
      class="flex items-center gap-2 sm:gap-3"
    >
      <EditorKnob
        :model-value="value"
        :min="spec.min"
        :max="spec.max"
        :step="(spec.max - spec.min) / 127 || 1"
        :label="label"
        :value-text="shown"
        @update:model-value="emit('change', $event)"
      />
      <div class="flex min-w-0 flex-1 items-center gap-1">
        <Input
          :id="id"
          type="number"
          :min="spec.min"
          :max="spec.max"
          :step="10 ** -decimalsFor(spec)"
          :model-value="Number(value.toFixed(decimalsFor(spec)))"
          :aria-label="t('param.exactValue', { label })"
          class="h-8 min-w-0 px-2 text-sm tabular-nums"
          @change="commitExact($event.target as HTMLInputElement, spec)"
        />
        <span
          v-if="baseUnit(spec)"
          class="shrink-0 text-xs text-muted-foreground"
        >{{ baseUnit(spec) }}</span>
      </div>
    </div>

    <p
      v-if="spec.note"
      class="text-xs text-muted-foreground"
    >
      {{ t(`paramNote.${spec.id}`, { defaultValue: spec.note }) }}
    </p>
  </div>
</template>
