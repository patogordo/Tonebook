<!-- Título de página do app: título, descrição curta e ações à direita. -->
<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div class="min-w-0 space-y-1">
      <h1 class="text-2xl font-semibold tracking-tight">
        {{ title }}
      </h1>
      <p
        v-if="description"
        class="max-w-2xl text-sm text-muted-foreground"
      >
        {{ description }}
      </p>
    </div>
    <div
      v-if="$slots.actions"
      class="flex shrink-0 items-center gap-2"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
