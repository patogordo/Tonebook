<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { ShieldAlert } from 'lucide-vue-next'

// Tela de espera do 429: explica o bloqueio, conta o tempo e libera o botão no fim.
const { state, close } = useRateLimitScreen()
const now = ref(Date.now())
useIntervalFn(() => (now.value = Date.now()), 1000)
const remaining = computed(() => (state.value ? Math.max(0, (state.value.until - now.value) / 1000) : 0))
const released = computed(() => remaining.value <= 0)
const open = computed({ get: () => Boolean(state.value), set: value => !value && close() })
// Bloqueios longos (o diário) passam da meia-noite: "às 21:00" sozinho engana.
const releaseAt = computed(() => {
  if (!state.value) return ''
  const until = new Date(state.value.until)
  const days = Math.round((new Date(until).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
  if (days === 0) return `às ${formatTime(until)}`
  if (days === 1) return `amanhã às ${formatTime(until)}`
  return `em ${formatDateTime(until)}`
})
const retryButton = useTemplateRef<{ $el: HTMLButtonElement }>('retry')

watch(released, (value) => {
  if (value && state.value) nextTick(() => retryButton.value?.$el.focus())
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="sm:max-w-md"
      :show-close-button="false"
      @interact-outside.prevent
    >
      <div class="flex flex-col items-center gap-4 pt-2 text-center">
        <span class="grid size-12 place-items-center rounded-full bg-warning-soft text-warning">
          <ShieldAlert
            class="size-6"
            aria-hidden="true"
          />
        </span>
        <DialogHeader class="items-center text-center sm:text-center">
          <DialogTitle>Muitas tentativas seguidas</DialogTitle>
          <DialogDescription>
            {{ state?.message }} Para proteger sua conta, pausamos novas tentativas por um tempo.
          </DialogDescription>
        </DialogHeader>

        <div class="w-full rounded-lg border bg-muted/50 px-4 py-5">
          <p
            v-if="!released"
            class="text-xs font-medium text-muted-foreground"
          >
            Você pode tentar de novo em
          </p>
          <p
            v-else
            class="text-xs font-medium text-success"
          >
            Pronto, já pode tentar de novo
          </p>
          <p
            role="timer"
            aria-live="off"
            class="mt-1 font-mono text-4xl font-medium tracking-tight tabular-nums"
          >
            {{ formatCountdown(remaining) }}
          </p>
          <p
            v-if="state && !released"
            class="mt-1 text-xs text-muted-foreground"
          >
            Liberado {{ releaseAt }}
          </p>
        </div>
      </div>
      <DialogFooter class="gap-2 sm:justify-center">
        <Button
          variant="ghost"
          @click="close"
        >
          Fechar
        </Button>
        <Button
          ref="retry"
          :disabled="!released"
          @click="close"
        >
          Tentar de novo
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
