<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const status = computed(() => props.error.statusCode || 500)
const notFound = computed(() => status.value === 404)
const forbidden = computed(() => status.value === 403)
const errorId = computed(() => {
  const data = props.error.data as { id?: unknown } | string | undefined
  let parsed = data
  if (typeof data === 'string') {
    try {
      parsed = JSON.parse(data)
    }
    catch {
      parsed = undefined
    }
  }
  return typeof parsed === 'object' && typeof parsed?.id === 'string' ? parsed.id : null
})

useHead({ title: notFound.value ? 'Página não encontrada' : forbidden.value ? 'Sem acesso' : 'Algo deu errado' })

const goHome = () => clearError({ redirect: '/' })
const retry = () => reloadNuxtApp({ force: true })
</script>

<template>
  <NuxtLayout name="default">
    <section class="mx-auto flex max-w-xl flex-col items-start px-4 py-20 sm:px-6 sm:py-28">
      <p class="font-mono text-sm font-medium text-brand">
        Erro {{ status }}
      </p>
      <h1 class="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        {{ notFound ? 'Não encontramos esta página' : forbidden ? 'Você não tem acesso a esta página' : 'Algo deu errado do nosso lado' }}
      </h1>
      <p class="mt-4 text-base text-muted-foreground">
        <template v-if="notFound">
          O endereço pode ter mudado ou ter sido digitado errado. Confira o link ou volte para o início.
        </template>
        <template v-else-if="forbidden">
          {{ error.statusMessage || 'Sua conta não tem permissão para isso.' }} Se precisar, peça a permissão para quem administra o sistema.
        </template>
        <template v-else>
          O time já foi avisado. Tente de novo em instantes; se continuar, fale com o suporte e informe o código abaixo.
        </template>
      </p>

      <button
        v-if="errorId"
        type="button"
        class="mt-6 inline-flex items-center gap-2 rounded-md border bg-muted/60 px-3 py-2 font-mono text-xs text-muted-foreground hover:text-foreground"
        @click="copyText(errorId, 'Código copiado')"
      >
        Código {{ errorId }} · copiar
      </button>

      <div class="mt-8 flex flex-wrap gap-3">
        <Button @click="goHome">
          Voltar para o início
        </Button>
        <Button
          v-if="!notFound && !forbidden"
          variant="outline"
          @click="retry"
        >
          Tentar de novo
        </Button>
      </div>
    </section>
  </NuxtLayout>
</template>
