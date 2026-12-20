<!-- No MOD: com o FX2 em Pitch, Envelope Wah ou Wah, os CC68-73 do MOD mexem no FX2 (docs/livtra/MIDI_MAPPING_NOTES.md). -->
<script setup lang="ts">
import { getRoutingConflict } from '@nanocore/protocol'

const { state } = useNanocore()
const conflict = computed(() => getRoutingConflict(state.patch))
</script>

<template>
  <Alert
    v-if="conflict.active"
    variant="warning"
  >
    <AlertDescription>
      {{ t('routing.warning', {
        type: t(`type.fx2.${conflict.fx2TypeName.toLowerCase().replace(/\s+/g, '_')}.name`, { defaultValue: conflict.fx2TypeName }),
      }) }}
    </AlertDescription>
  </Alert>
</template>
