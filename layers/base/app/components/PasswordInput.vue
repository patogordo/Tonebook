<!-- Campo de senha com botão de mostrar/ocultar. Repassa os atributos ao <input>. -->
<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

defineOptions({ inheritAttrs: false })
const model = defineModel<string>()
const visible = ref(false)
</script>

<template>
  <div class="relative">
    <Input
      v-bind="$attrs"
      v-model="model"
      :type="visible ? 'text' : 'password'"
      class="pr-10"
      spellcheck="false"
      autocapitalize="off"
    />
    <button
      type="button"
      class="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      :aria-label="visible ? 'Ocultar senha' : 'Mostrar senha'"
      :aria-pressed="visible"
      @click="visible = !visible"
    >
      <EyeOff
        v-if="visible"
        class="size-4"
      />
      <Eye
        v-else
        class="size-4"
      />
    </button>
  </div>
</template>
