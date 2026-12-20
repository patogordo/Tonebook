<script setup lang="ts">
// Marca provisória: troque o símbolo (SVG) e o nome vem de APP_NAME.
withDefaults(defineProps<{ to?: string, showName?: boolean }>(), { to: '/', showName: true })
const { appName } = useRuntimeConfig().public
</script>

<template>
  <NuxtLink
    :to="to"
    class="inline-flex items-center gap-2.5 rounded-md font-semibold tracking-tight text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    <svg
      viewBox="0 0 32 32"
      class="size-7 shrink-0"
      aria-hidden="true"
    >
      <rect
        width="32"
        height="32"
        rx="8"
        class="fill-brand"
      />
      <path
        d="M9 22.5 16 8.5l7 14"
        fill="none"
        class="stroke-brand-foreground"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <path
        d="M12 17h8"
        class="stroke-brand-foreground"
        stroke-width="3"
        stroke-linecap="round"
      />
    </svg>
    <span
      v-if="showName"
      class="text-[1.0625rem]"
      translate="no"
    >{{ appName }}</span>
    <span
      v-else
      class="sr-only"
    >{{ appName }}, página inicial</span>
  </NuxtLink>
</template>
