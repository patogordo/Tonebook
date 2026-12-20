<!-- As mensagens MIDI que o editor mandou, da mais nova para a mais velha (as 300 últimas). -->
<script setup lang="ts">
const { state, clearLog } = useNanocore()
const hex = (bytes?: number[]) => bytes?.map(b => b.toString(16).padStart(2, '0')).join(' ')
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between gap-4">
      <CardTitle>{{ t('log.title') }}</CardTitle>
      <Button
        variant="outline"
        size="sm"
        :disabled="state.log.length === 0"
        @click="clearLog"
      >
        {{ t('log.clear') }}
      </Button>
    </CardHeader>
    <CardContent>
      <p
        v-if="state.log.length === 0"
        class="text-sm text-muted-foreground"
      >
        {{ t('log.empty') }}
      </p>
      <ol
        v-else
        class="flex max-h-[60vh] flex-col divide-y overflow-y-auto rounded-md border font-mono text-xs"
      >
        <li
          v-for="(message, index) in state.log"
          :key="`${message.timestamp}-${index}`"
          class="grid grid-cols-[4.5rem_3.5rem_1fr_auto] items-baseline gap-2 px-3 py-1.5"
        >
          <span class="font-semibold text-brand">
            {{ message.kind === 'cc' ? t('log.cc', { cc: message.cc }) : message.kind === 'pc' ? t('log.pc') : t('log.sysex') }}
          </span>
          <span
            class="tabular-nums"
            :title="message.kind === 'sysex' ? hex(message.bytes) : undefined"
          >
            {{ message.kind === 'cc' ? message.value : message.kind === 'pc' ? message.program : t('log.sysexBytes', { count: message.bytes?.length ?? 0 }) }}
          </span>
          <span class="min-w-0 font-sans break-words text-muted-foreground">{{ message.description }}</span>
          <span
            v-if="message.kind !== 'sysex'"
            class="text-muted-foreground"
          >ch{{ message.channel }}</span>
        </li>
      </ol>
    </CardContent>
  </Card>
</template>
