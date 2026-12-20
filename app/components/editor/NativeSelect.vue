<!-- O <select> do navegador com o visual dos campos do shadcn: no celular abre o seletor do sistema, e lista de 30 modelos fica leve. -->
<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '#layers/base/app/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
const model = defineModel<string | number>()
</script>

<template>
  <select
    v-model="model"
    :class="cn('h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30', props.class)"
  >
    <slot />
  </select>
</template>
