<script setup lang="ts">
import { CircleAlert } from 'lucide-vue-next'

// Erro do formulário que não é de um campo (ex.: senha incorreta, link vencido),
// com o código da requisição para o suporte quando houver.
defineProps<{ error: ApiError | null | undefined }>()
</script>

<template>
  <Alert
    v-if="error"
    variant="destructive"
  >
    <CircleAlert aria-hidden="true" />
    <AlertDescription class="gap-1.5">
      <p>{{ error.message }}</p>
      <button
        v-if="error.id && error.status >= 500"
        type="button"
        class="font-mono text-xs underline opacity-80 hover:opacity-100"
        @click="copyText(error.id, 'Código copiado')"
      >
        Código {{ error.id }} (copiar)
      </button>
    </AlertDescription>
  </Alert>
</template>
