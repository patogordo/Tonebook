<!--
  Configurações do aparelho (sem fio, loopback, ganho de entrada, volumes USB/BT e canal MIDI). Conectado, mostra e
  controla o pedal pelo SysEx (0x65/0x66); sem conexão, vira uma anotação local, guardada no navegador.
  O idioma do pedal não tem CC nem SysEx (só existe no ToneCommand) e fica de fora.
-->
<script setup lang="ts">
import { GLOBAL_SETTING_FIELD, encodeSigned7Bit, nanocoreSpec } from '@nanocore/protocol'

const STORAGE_KEY = 'tonebook.device-reference.v1'
const DEFAULTS = { wireless: true, loopback: true, inputGain: 0, usbVolume: 100, btVolume: 100, midiChannel: 0 }
type Reference = typeof DEFAULTS

const { state, setGlobalSetting } = useNanocore()

function load(): Reference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS }
  }
  catch {
    return { ...DEFAULTS }
  }
}
const reference = reactive(load())
watch(reference, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  }
  catch {
    // Sem armazenamento: a anotação vale até fechar a aba.
  }
})

const live = computed(() => (state.connection.ready && state.connection.outputId && state.connection.connected ? state.globalSettings : null))
const values = computed(() => ({
  wireless: live.value?.wireless ?? reference.wireless,
  loopback: live.value?.loopback ?? reference.loopback,
  inputGain: live.value?.inputGainDb ?? reference.inputGain,
  usbVolume: live.value?.usbVolume ?? reference.usbVolume,
  btVolume: live.value?.btVolume ?? reference.btVolume,
  midiChannel: live.value?.midiChannel ?? reference.midiChannel,
}))

/** Conectado vai para o pedal (já codificado como o campo pede); sem conexão, fica na anotação. */
function change<K extends keyof Reference>(key: K, value: Reference[K], field: number, encoded: number) {
  if (live.value) void setGlobalSetting(field, encoded)
  else reference[key] = value
}

const sliders = [
  { key: 'inputGain', label: 'global.inputGain', min: -20, max: 20, unit: ' dB', field: GLOBAL_SETTING_FIELD.INPUT_GAIN, encode: encodeSigned7Bit },
  { key: 'usbVolume', label: 'global.usbVolume', min: 0, max: 100, unit: '', field: GLOBAL_SETTING_FIELD.USB_VOLUME, encode: (v: number) => v },
  { key: 'btVolume', label: 'global.btVolume', min: 0, max: 100, unit: '', field: GLOBAL_SETTING_FIELD.BT_VOLUME, encode: (v: number) => v },
] as const

function onSlider(slider: typeof sliders[number], event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  change(slider.key, value, slider.field, slider.encode(value))
}

function setMidiChannel(raw: string | number) {
  const value = Math.min(16, Math.max(0, Math.round(Number(raw)) || 0))
  change('midiChannel', value, GLOBAL_SETTING_FIELD.MIDI_CHANNEL, value)
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('global.title') }}</CardTitle>
      <CardDescription>{{ live ? t('global.hintLive') : t('global.hint') }}</CardDescription>
    </CardHeader>
    <CardContent class="flex max-w-xl flex-col gap-5">
      <div class="flex items-center justify-between gap-4">
        <Label for="global-wireless">{{ t('global.wireless') }}</Label>
        <Switch
          id="global-wireless"
          :model-value="values.wireless"
          @update:model-value="change('wireless', $event, GLOBAL_SETTING_FIELD.WIRELESS, $event ? 1 : 0)"
        />
      </div>
      <div class="flex items-center justify-between gap-4">
        <Label for="global-loopback">{{ t('global.loopback') }}</Label>
        <Switch
          id="global-loopback"
          :model-value="values.loopback"
          @update:model-value="change('loopback', $event, GLOBAL_SETTING_FIELD.LOOPBACK, $event ? 1 : 0)"
        />
      </div>

      <div
        v-for="slider in sliders"
        :key="slider.key"
        class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5"
      >
        <Label :for="`global-${slider.key}`">{{ t(slider.label) }}</Label>
        <span class="font-mono text-sm text-muted-foreground tabular-nums">{{ values[slider.key] }}{{ slider.unit }}</span>
        <input
          :id="`global-${slider.key}`"
          type="range"
          class="col-span-2 w-full accent-brand"
          :min="slider.min"
          :max="slider.max"
          :value="values[slider.key]"
          @input="onSlider(slider, $event)"
        >
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-4">
          <Label for="global-midi-channel">{{ t('global.midiChannel') }}</Label>
          <Input
            id="global-midi-channel"
            type="number"
            min="0"
            max="16"
            class="h-8 w-20"
            :model-value="values.midiChannel"
            @update:model-value="setMidiChannel"
          />
        </div>
        <p class="text-xs text-muted-foreground">
          {{ t('global.midiChannelHint') }}
        </p>
      </div>

      <Separator />

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-4 text-sm">
          <span>{{ t('global.firmwareReference') }}</span>
          <span class="font-mono text-muted-foreground">{{ nanocoreSpec.meta.firmware }}</span>
        </div>
        <p class="text-xs text-muted-foreground">
          {{ t('global.firmwareInstalledHint') }}
        </p>
      </div>
    </CardContent>
  </Card>
</template>
