<!-- Selo de situação com ponto colorido. O texto diz a situação; a cor só reforça. -->
<script setup lang="ts">
const props = withDefaults(defineProps<{ tone?: 'neutral' | 'success' | 'warning' | 'destructive' | 'brand' }>(), { tone: 'neutral' })

const tones = {
  neutral: 'bg-muted text-muted-foreground [--dot:var(--muted-foreground)]',
  success: 'bg-success-soft text-foreground [--dot:var(--success)]',
  warning: 'bg-warning-soft text-foreground [--dot:var(--warning)]',
  destructive: 'bg-destructive-soft text-foreground [--dot:var(--destructive)]',
  brand: 'bg-brand-soft text-foreground [--dot:var(--brand)]',
}
const classes = computed(() => tones[props.tone])
</script>

<template>
  <span
    class="inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap"
    :class="classes"
  >
    <span
      class="size-1.5 shrink-0 rounded-full bg-(--dot)"
      aria-hidden="true"
    />
    <slot />
  </span>
</template>
