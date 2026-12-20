<!--
  Filtro de vários valores em botões que ligam e desligam (`aria-pressed`).
  `v-model` com a lista escolhida; vazia = sem filtro.
-->
<script setup lang="ts" generic="T extends string">
defineProps<{ label: string, options: { value: T, label: string, count?: number }[] }>()
const model = defineModel<T[]>({ required: true })

const toggle = (value: T) => {
  model.value = model.value.includes(value) ? model.value.filter(item => item !== value) : [...model.value, value]
}
</script>

<template>
  <div
    role="group"
    :aria-label="label"
    class="flex flex-wrap items-center gap-1.5"
  >
    <span
      class="mr-1 text-xs font-medium text-muted-foreground"
      aria-hidden="true"
    >{{ label }}</span>
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="model.includes(option.value)"
      class="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-brand/40 aria-pressed:bg-brand-soft aria-pressed:text-foreground"
      @click="toggle(option.value)"
    >
      {{ option.label }}
      <span
        v-if="option.count !== undefined"
        class="tabular-nums text-muted-foreground"
      >{{ option.count }}</span>
    </button>
  </div>
</template>
