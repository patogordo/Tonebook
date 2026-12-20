<!--
  O editor: porte do App.tsx do livtra-nanocore-editor (as mesmas abas) com o que o Tonebook acrescenta: as músicas,
  o "Salvar no pedal" com conferência e a gravação de vídeo. Começa pelo Web MIDI quando o navegador tem (acha o
  NanoCore sozinho), senão pelo simulador.
-->
<script setup lang="ts">
import { nanocoreSpec } from '@nanocore/protocol'

useSeoMeta({
  title: 'Editor do NanoCore com timbres de músicas',
  description: 'Editor completo da LIVTRA NanoCore no navegador: timbres de músicas prontos, ajuste ao vivo pelo USB ou Bluetooth, nome e gravação do preset no pedal com conferência, e gravação de vídeo tocando.',
})

const { state, start } = useNanocore()
onMounted(start)

const tabs = [
  { id: 'chain', label: t('nav.chain') },
  { id: 'songs', label: t('nav.songs') },
  { id: 'presets', label: t('nav.presets') },
  { id: 'profiles', label: t('nav.profiles') },
  { id: 'global', label: t('nav.global') },
  { id: 'ccref', label: t('nav.ccref') },
  { id: 'tuner', label: t('nav.tuner') },
  { id: 'log', label: t('nav.log') },
  { id: 'info', label: t('nav.info') },
] as const
type Tab = typeof tabs[number]['id']

const tab = ref<Tab>('chain')
const selectedBlock = ref(nanocoreSpec.blocks[0]!.id)
// Só num transporte de verdade, pronto e sem pedal: no simulador é escolha da pessoa.
const showConnectNotice = computed(() => state.connection.transportKind !== 'simulator' && state.connection.ready && !state.connection.connected)

const tabButtons = useTemplateRef<HTMLButtonElement[]>('tabButtons')
/** Setas, Home e End, como pede o padrão de abas da WAI-ARIA. */
function onTabKey(event: KeyboardEvent, index: number) {
  const last = tabs.length - 1
  const next = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: last }[event.key]
  if (next === undefined) return
  event.preventDefault()
  const target = next > last ? 0 : next < 0 ? last : next
  tab.value = tabs[target]!.id
  tabButtons.value?.[target]?.focus()
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6">
    <div class="flex flex-col gap-1">
      <h1 class="text-2xl font-semibold tracking-tight">
        Editor do NanoCore
      </h1>
      <p class="text-sm text-muted-foreground">
        Timbres de músicas, ajuste ao vivo e gravação no pedal. Editor não oficial para as pedaleiras LIVTRA (NanoCore e Mosaic).
      </p>
    </div>

    <Alert
      v-if="showConnectNotice"
      variant="info"
    >
      <AlertDescription>{{ t('app.noHardwareNotice') }}</AlertDescription>
    </Alert>

    <!--
      Abas numa linha em cima e, no desktop, uma coluna fixa à direita (conexão, salvar e vídeo) com rolagem própria:
      o painel não some ao rolar a coluna. No celular, a conexão vem antes das abas e o salvar e o vídeo depois do painel.
    -->
    <div class="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div
        role="tablist"
        :aria-label="t('nav.sections')"
        class="order-2 flex gap-1 overflow-x-auto rounded-xl border bg-card p-1 lg:order-none lg:col-span-2 lg:flex-wrap"
      >
        <button
          v-for="(item, index) in tabs"
          :id="`tab-${item.id}`"
          ref="tabButtons"
          :key="item.id"
          type="button"
          role="tab"
          :aria-selected="tab === item.id"
          :aria-controls="`panel-${item.id}`"
          :tabindex="tab === item.id ? 0 : -1"
          class="flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          :class="tab === item.id ? 'bg-brand-soft font-medium text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'"
          @click="tab = item.id"
          @keydown="onTabKey($event, index)"
        >
          <EditorIcon
            :name="item.id"
            :class="tab === item.id && 'text-brand'"
          />
          {{ item.label }}
        </button>
      </div>

      <div
        :id="`panel-${tab}`"
        role="tabpanel"
        :aria-labelledby="`tab-${tab}`"
        tabindex="0"
        class="order-3 flex min-w-0 flex-col gap-4 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:order-none"
      >
        <template v-if="tab === 'chain'">
          <EditorPresetBrowser />
          <EditorChainView
            :selected="selectedBlock"
            @select="selectedBlock = $event"
          />
          <EditorBlockEditor :block-id="selectedBlock" />
        </template>
        <EditorSongsPanel
          v-else-if="tab === 'songs'"
          @adjust="tab = 'chain'"
        />
        <template v-else-if="tab === 'presets'">
          <EditorBackupCard />
          <EditorPresetPanel />
        </template>
        <EditorProfilePanel v-else-if="tab === 'profiles'" />
        <EditorGlobalSettingsPanel v-else-if="tab === 'global'" />
        <EditorCCReferencePanel v-else-if="tab === 'ccref'" />
        <EditorTunerPanel v-else-if="tab === 'tuner'" />
        <EditorActivityLog v-else-if="tab === 'log'" />
        <EditorInfoPanel v-else />
      </div>

      <!-- Fora das abas: o salvar vale para qualquer uma e a gravação não para ao trocar de aba. -->
      <div class="contents lg:sticky lg:top-18 lg:flex lg:max-h-[calc(100dvh-5.5rem)] lg:flex-col lg:gap-4 lg:overflow-y-auto lg:overscroll-contain">
        <EditorConnectionPanel class="order-1 lg:order-none" />
        <EditorSaveToPedalCard class="order-4 lg:order-none" />
        <!-- O RecorderCard tem duas raízes (o cartão e o vídeo da câmera): a ordem fica num invólucro. -->
        <div class="order-5 lg:order-none">
          <RecorderCard />
        </div>
      </div>
    </div>
  </div>
</template>
