<!-- Lista vazia que ensina o próximo passo. Ícone no slot `icon`, ação no slot padrão. -->
<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>

<template>
  <div class="flex flex-col items-center rounded-lg border border-dashed px-6 py-10 text-center">
    <span
      v-if="$slots.icon"
      class="mb-3 grid size-10 place-items-center rounded-full bg-muted text-muted-foreground [&_svg]:size-5"
    >
      <slot name="icon" />
    </span>
    <p class="text-sm font-medium">
      {{ title }}
    </p>
    <p
      v-if="description"
      class="mt-1 max-w-sm text-sm text-muted-foreground"
    >
      {{ description }}
    </p>
    <div
      v-if="$slots.default"
      class="mt-4"
    >
      <slot />
    </div>
  </div>
</template>
