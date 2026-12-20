<!-- Valor somente leitura com botão de copiar (chave de API, código, id). -->
<script setup lang="ts">
import { Check, Copy } from 'lucide-vue-next'

const props = defineProps<{ value: string, label: string, copiedMessage?: string }>()
const copied = ref(false)
const id = useId()

async function copy() {
  await copyText(props.value, props.copiedMessage ?? 'Copiado')
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}
</script>

<template>
  <div class="space-y-1.5">
    <Label :for="id">{{ label }}</Label>
    <div class="flex gap-2">
      <Input
        :id="id"
        :model-value="value"
        readonly
        class="font-mono text-sm"
        spellcheck="false"
        @focus="($event.target as HTMLInputElement).select()"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        :aria-label="`Copiar ${label.toLowerCase()}`"
        @click="copy"
      >
        <Check
          v-if="copied"
          class="text-success"
        />
        <Copy v-else />
      </Button>
    </div>
  </div>
</template>
