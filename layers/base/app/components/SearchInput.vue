<!--
  Busca de lista: espera a pessoa parar de digitar (300 ms) antes de mudar o
  `v-model`, que costuma ir para a URL. Esc limpa.
-->
<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import { Search, X } from 'lucide-vue-next'

defineProps<{ label: string, placeholder?: string }>()
const model = defineModel<string>({ required: true })
const text = ref(model.value)
watch(model, value => (text.value = value))

const commit = useDebounceFn((value: string) => (model.value = value.trim()), 300)
const clear = () => {
  text.value = ''
  model.value = ''
}
</script>

<template>
  <div class="relative w-full sm:max-w-xs">
    <Search
      class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
    <Input
      v-model="text"
      type="search"
      :aria-label="label"
      :placeholder="placeholder"
      autocomplete="off"
      spellcheck="false"
      class="pr-9 pl-8 [&::-webkit-search-cancel-button]:hidden"
      @update:model-value="commit(String($event))"
      @keydown.esc="clear"
    />
    <button
      v-if="text"
      type="button"
      class="absolute top-1/2 right-1 grid size-7 -translate-y-1/2 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      aria-label="Limpar a busca"
      @click="clear"
    >
      <X
        class="size-4"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
