<!-- Abre e fecha o afinador do pedal pelo CC80. A referência (440 Hz) só muda no próprio pedal. -->
<script setup lang="ts">
const { setTuner } = useNanocore()
const on = ref(false)

function toggle() {
  on.value = !on.value
  setTuner(on.value)
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('tuner.title') }}</CardTitle>
      <CardDescription>{{ t('tuner.note') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <Button
        :variant="on ? 'default' : 'outline'"
        size="lg"
        :aria-pressed="on"
        @click="toggle"
      >
        {{ t('tuner.toggle') }}: {{ on ? t('block.on') : t('block.off') }}
      </Button>
    </CardContent>
  </Card>
</template>
