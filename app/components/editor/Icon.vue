<!-- Um ícone do Lucide por aba e por bloco de efeito, na cor do texto. Decorativo: sempre vem com um rótulo escrito. -->
<script setup lang="ts">
import type { Component } from 'vue'
import {
  Activity,
  AudioWaveform,
  BrainCircuit,
  Cable,
  FoldVertical,
  Guitar,
  Info,
  KeyboardMusic,
  ListMusic,
  Music,
  Piano,
  RadioReceiver,
  Repeat,
  Settings,
  SlidersVertical,
  Sparkles,
  Speaker,
  Zap,
} from 'lucide-vue-next'

defineProps<{ name: string }>()

const icons: Record<string, Component> = {
  // Abas
  chain: Cable,
  songs: Music,
  presets: ListMusic,
  profiles: BrainCircuit, // NAM = capturas do Neural Amp Modeler
  global: Settings,
  ccref: KeyboardMusic,
  tuner: Guitar,
  log: Activity,
  info: Info,
  // Blocos
  synth: Piano,
  fx1: FoldVertical,
  fx2: Zap,
  amp: RadioReceiver,
  cab: Speaker,
  mod: AudioWaveform,
  del: Repeat,
  rev: Sparkles,
  eq: SlidersVertical,
}
</script>

<template>
  <component
    :is="icons[name]"
    v-if="icons[name]"
    class="size-[1.15em] shrink-0"
    :stroke-width="1.75"
    aria-hidden="true"
    focusable="false"
  />
</template>
