<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '#layers/base/app/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    data-slot="card-action"
    :class="cn('mt-2 self-start justify-self-start @md/card-header:col-start-2 @md/card-header:row-span-2 @md/card-header:row-start-1 @md/card-header:mt-0 @md/card-header:justify-self-end', props.class)"
  >
    <slot />
  </div>
</template>
