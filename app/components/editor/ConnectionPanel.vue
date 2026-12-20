<!--
  Conexão com o pedal: simulador, Web MIDI (USB ou Bluetooth pareado no sistema) ou Bluetooth direto da página.
  Nada vai para o pedal antes do "Conectar" (ou de achar uma porta chamada NanoCore). Ao conectar um pedal de verdade,
  o painel encolhe para só a linha de estado (a seta abre de novo).
-->
<script setup lang="ts">
import type { TransportKind } from '~/composables/useNanocore'
import { ChevronDown } from 'lucide-vue-next'

const TRANSPORTS: TransportKind[] = ['simulator', 'webmidi', 'bluetooth']
const COLLAPSED_KEY = 'tonebook.connection-collapsed'
/** Quanto tempo o "Lido ✓" fica no botão. */
const READ_DONE_MS = 1500

const { state, initTransport, refreshOutputs, disconnectBluetooth, setOutput, setChannel, readPresetFromDevice, connectDevice, disconnectDevice } = useNanocore()
const connection = computed(() => state.connection)

const collapsed = ref(false)
onMounted(() => {
  try {
    collapsed.value = localStorage.getItem(COLLAPSED_KEY) === '1'
  }
  catch {
    // Sem armazenamento: começa aberto.
  }
})
// Ao ligar o pedal de verdade, encolhe para a linha de estado: a coluna lateral fica para o salvar e o vídeo.
watch(() => connection.value.connected && connection.value.transportKind !== 'simulator', (real) => {
  if (real) collapsed.value = true
})
function toggleCollapsed() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem(COLLAPSED_KEY, collapsed.value ? '1' : '0')
  }
  catch {
    // Não fica lembrado; tudo bem.
  }
}

// O "Ler da pedaleira" não mostra nada quando o pedal não responde: o botão mostra que algo aconteceu.
const readState = ref<'idle' | 'reading' | 'done'>('idle')
let readTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(readTimer))
function readFromDevice() {
  readState.value = 'reading'
  void readPresetFromDevice().finally(() => {
    readState.value = 'done'
    readTimer = setTimeout(() => (readState.value = 'idle'), READ_DONE_MS)
  })
}

const statusLabel = computed(() => {
  const c = connection.value
  if (c.error) return t('connection.statusError')
  if (c.initializing) return t('connection.statusInitializing')
  if (c.connected) return t('connection.statusConnected')
  return c.ready ? t('connection.statusPickDevice') : t('connection.statusNotReady')
})
const statusDot = computed(() => {
  const c = connection.value
  if (c.error) return 'bg-destructive'
  return c.connected ? 'bg-(--ok)' : 'bg-muted-foreground/40'
})
const transportLabel = (kind: TransportKind) => ({
  simulator: t('connection.transportSimulator'),
  webmidi: t('connection.transportWebmidi'),
  bluetooth: t('connection.transportBluetooth'),
})[kind]
// A porta do simulador tem nome dado por este app; as reais ficam com o nome do sistema.
const portName = (port: { id: string, name: string }) => (port.id === 'simulator' ? t('connection.simulatorOutput') : port.name)
const outputName = computed(() => {
  const port = connection.value.outputs.find(o => o.id === connection.value.outputId)
  return port && portName(port)
})
</script>

<template>
  <Card class="gap-3 py-4">
    <CardHeader class="flex flex-row items-center justify-between gap-2 px-4">
      <CardTitle class="text-base">
        {{ t('connection.title') }}
      </CardTitle>
      <Button
        variant="ghost"
        size="icon-sm"
        :aria-expanded="!collapsed"
        aria-controls="connection-panel-body"
        :aria-label="collapsed ? t('connection.expand') : t('connection.collapse')"
        :title="collapsed ? t('connection.expand') : t('connection.collapse')"
        @click="toggleCollapsed"
      >
        <ChevronDown
          class="transition-transform"
          :class="!collapsed && 'rotate-180'"
        />
      </Button>
    </CardHeader>

    <CardContent class="flex flex-col gap-3 px-4 text-sm">
      <p
        class="flex items-center gap-2"
        role="status"
      >
        <span
          class="size-2 shrink-0 rounded-full"
          :class="statusDot"
          aria-hidden="true"
        />
        <span>
          {{ statusLabel }}<template v-if="collapsed && connection.connected && outputName"> · {{ outputName }}</template>
        </span>
        <span class="ml-auto flex gap-1">
          <Button
            v-if="!collapsed && connection.transportKind === 'webmidi'"
            variant="ghost"
            size="sm"
            @click="refreshOutputs"
          >
            {{ t('connection.refresh') }}
          </Button>
          <Button
            v-if="!collapsed && connection.transportKind === 'bluetooth' && connection.ready"
            variant="ghost"
            size="sm"
            @click="disconnectBluetooth"
          >
            {{ t('connection.disconnect') }}
          </Button>
        </span>
      </p>
      <p
        v-if="connection.error"
        class="text-destructive"
        role="alert"
      >
        {{ connection.error }}
      </p>

      <div
        v-if="!collapsed"
        id="connection-panel-body"
        class="flex flex-col gap-3"
      >
        <fieldset class="flex flex-col gap-1.5">
          <legend class="mb-1.5 text-xs font-medium text-muted-foreground">
            {{ t('connection.transport') }}
          </legend>
          <div class="flex flex-col gap-1">
            <Button
              v-for="kind in TRANSPORTS"
              :key="kind"
              :variant="connection.transportKind === kind ? 'secondary' : 'ghost'"
              size="sm"
              class="h-auto min-h-9 justify-start py-1.5 text-left whitespace-normal"
              :class="connection.transportKind === kind && 'ring-1 ring-brand/50'"
              :aria-pressed="connection.transportKind === kind"
              @click="initTransport(kind)"
            >
              {{ transportLabel(kind) }}
            </Button>
          </div>
        </fieldset>

        <p
          v-if="connection.autoConnected"
          class="text-(--ok)"
        >
          {{ t('connection.autoConnected', { name: outputName ?? 'NanoCore' }) }}
        </p>

        <div class="flex flex-col gap-1.5">
          <Label for="midi-output">{{ t('connection.output') }}</Label>
          <p
            v-if="connection.outputs.length === 0"
            class="text-xs text-muted-foreground"
          >
            {{ connection.transportKind === 'bluetooth' ? t('connection.noBluetoothOutput') : t('connection.noOutputs') }}
          </p>
          <template v-else>
            <EditorNativeSelect
              id="midi-output"
              :model-value="connection.outputId ?? ''"
              @update:model-value="setOutput(String($event))"
            >
              <option
                v-for="port in connection.outputs"
                :key="port.id"
                :value="port.id"
              >
                {{ portName(port) }}
              </option>
            </EditorNativeSelect>
            <div
              v-if="connection.transportKind !== 'simulator'"
              class="flex flex-wrap gap-2"
            >
              <template v-if="connection.connected">
                <Button
                  variant="outline"
                  size="sm"
                  :disabled="readState !== 'idle'"
                  @click="readFromDevice"
                >
                  {{ readState === 'reading' ? t('connection.reading') : readState === 'done' ? t('connection.readDone') : t('connection.readFromDevice') }}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  @click="disconnectDevice"
                >
                  {{ t('connection.disconnectDevice') }}
                </Button>
              </template>
              <Button
                v-else-if="connection.outputId"
                size="sm"
                @click="connectDevice"
              >
                {{ t('connection.connectDevice') }}
              </Button>
            </div>
          </template>
          <p
            v-if="connection.transportKind !== 'simulator'"
            class="text-xs text-muted-foreground"
          >
            {{ connection.connected ? t('connection.connectedHint') : t('connection.connectHint') }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <Label for="midi-channel">{{ t('connection.channel') }}</Label>
          <Input
            id="midi-channel"
            type="number"
            min="1"
            max="16"
            class="h-8 w-20"
            :model-value="connection.channel"
            @update:model-value="setChannel(Number($event))"
          />
        </div>
        <!-- Os textos longos de ajuda ficam fechados: a coluna lateral é curta. -->
        <details class="text-xs text-muted-foreground">
          <summary class="cursor-pointer select-none hover:text-foreground">
            {{ t('connection.help') }}
          </summary>
          <p class="mt-1.5">
            {{ connection.transportKind === 'bluetooth' ? t('connection.bluetoothHint') : t('connection.pairingHint') }}
          </p>
          <p class="mt-1.5">
            {{ t('connection.channelHint') }}
          </p>
        </details>
      </div>
    </CardContent>
  </Card>
</template>
