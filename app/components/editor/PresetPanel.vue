<!--
  Biblioteca de presets no navegador (salvar, renomear, carregar, apagar, exportar e importar JSON) e os comandos
  de preset do pedal: enviar o patch, carregar um preset gravado, renomear ao vivo e salvar num número (com backup
  baixado antes e confirmação).
-->
<script setup lang="ts">
import { nanocoreSpec } from '@nanocore/protocol'
import { Download, ExternalLink, Upload } from 'lucide-vue-next'

const MAX = nanocoreSpec.meta.presetSlots
const {
  state,
  savePresetLocal,
  renamePreset,
  updateActivePreset,
  deletePreset,
  applyPreset,
  exportPresets,
  importPresets,
  exportCurrentPatch,
  importPatch,
  sendFullPatch,
  recallProgram,
  stepPreset,
  saveToDeviceSlot,
  backupDeviceSlot,
  renamePresetOnDevice,
} = useNanocore()

const connectionReady = computed(() => state.connection.ready && !!state.connection.outputId)
const newName = ref('')
const programNumber = ref(1)
const renameValue = ref('')
const saveSlotNumber = ref(1)
const saving = ref(false)
const saveStatus = ref('')
const importMessage = ref('')
const importPatchMessage = ref('')
const presetsFile = useTemplateRef<HTMLInputElement>('presetsFile')
const patchFile = useTemplateRef<HTMLInputElement>('patchFile')

function downloadJson(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

async function readFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  return file ? await file.text() : null
}

function save() {
  savePresetLocal(newName.value)
  newName.value = ''
}

async function onImportPresets(event: Event) {
  const json = await readFile(event)
  if (json === null) return
  const before = state.presets.length
  const result = importPresets(json)
  importMessage.value = result.ok
    ? t('preset.importResult', { count: state.presets.length - before })
    : t('preset.importError', { error: result.error })
}

async function onImportPatch(event: Event) {
  const json = await readFile(event)
  if (json === null) return
  const result = importPatch(json)
  importPatchMessage.value = result.ok ? t('preset.importPatchResult') : t('preset.importError', { error: result.error })
}

function remove(id: string, name: string) {
  if (window.confirm(t('preset.confirmDelete', { name }))) deletePreset(id)
}

function renameOnDevice() {
  renamePresetOnDevice(renameValue.value)
  renameValue.value = ''
}

async function saveToSlot() {
  const number = saveSlotNumber.value
  saving.value = true
  saveStatus.value = ''
  try {
    const backup = await backupDeviceSlot(number - 1)
    if (backup) downloadJson(`nanocore-backup-preset${number}.json`, JSON.stringify(backup.patch, null, 2))
    const question = backup
      ? t('preset.saveConfirm', { slot: number, current: backup.name ?? '—' })
      : t('preset.saveConfirmNoBackup', { slot: number })
    if (!window.confirm(question)) return
    saveStatus.value = (await saveToDeviceSlot(number - 1)) ? t('preset.saveOk', { n: number }) : t('preset.saveFailed')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('preset.title') }}</CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-6">
      <section class="flex flex-col gap-2">
        <div class="flex flex-wrap gap-2">
          <Button
            :disabled="!connectionReady"
            @click="sendFullPatch"
          >
            {{ t('preset.sendToDevice') }}
          </Button>
          <Button
            variant="outline"
            @click="downloadJson('nanocore-patch.json', exportCurrentPatch())"
          >
            <Download />
            {{ t('preset.exportCurrent') }}
          </Button>
          <Button
            variant="outline"
            @click="patchFile?.click()"
          >
            <Upload />
            {{ t('preset.importCurrent') }}
          </Button>
          <input
            ref="patchFile"
            type="file"
            accept="application/json,.json"
            hidden
            @change="onImportPatch"
          >
        </div>
        <p class="text-sm text-muted-foreground">
          {{ t('preset.sendToDeviceHint') }}
        </p>
        <p
          v-if="importPatchMessage"
          class="text-sm"
          role="status"
        >
          {{ importPatchMessage }}
        </p>
      </section>

      <Separator />

      <section class="flex flex-col gap-3">
        <form
          class="flex flex-wrap gap-2"
          @submit.prevent="save"
        >
          <Input
            v-model="newName"
            :placeholder="t('preset.newName')"
            :aria-label="t('preset.newName')"
            class="min-w-0 flex-1 basis-48"
          />
          <Button type="submit">
            {{ t('preset.save') }}
          </Button>
        </form>

        <div
          v-if="state.activePresetId && state.activePresetDirty"
          class="flex items-center gap-3 rounded-md bg-brand-soft px-3 py-2 text-sm"
        >
          <span>{{ t('preset.dirty') }}</span>
          <Button
            size="sm"
            variant="outline"
            @click="updateActivePreset"
          >
            {{ t('preset.update') }}
          </Button>
        </div>

        <p
          v-if="state.presets.length === 0"
          class="text-sm text-muted-foreground"
        >
          {{ t('preset.empty') }}
        </p>
        <ul
          v-else
          class="flex flex-col gap-1.5"
        >
          <li
            v-for="preset in state.presets"
            :key="preset.id"
            class="flex flex-wrap items-center gap-2 rounded-md border p-1.5"
            :class="preset.id === state.activePresetId && 'border-brand bg-brand-soft'"
          >
            <Input
              :model-value="preset.name"
              :aria-label="t('preset.newName')"
              class="h-8 min-w-0 flex-1 basis-40"
              @change="renamePreset(preset.id, ($event.target as HTMLInputElement).value)"
            />
            <Button
              size="sm"
              variant="secondary"
              @click="applyPreset(preset.id)"
            >
              {{ t('preset.load') }}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              class="text-destructive hover:text-destructive"
              @click="remove(preset.id, preset.name)"
            >
              {{ t('preset.delete') }}
            </Button>
          </li>
        </ul>

        <div class="flex flex-wrap gap-2">
          <Button
            variant="outline"
            @click="downloadJson('nanocore-presets.json', exportPresets())"
          >
            <Download />
            {{ t('preset.export') }}
          </Button>
          <Button
            variant="outline"
            @click="presetsFile?.click()"
          >
            <Upload />
            {{ t('preset.import') }}
          </Button>
          <input
            ref="presetsFile"
            type="file"
            accept="application/json,.json"
            hidden
            @change="onImportPresets"
          >
        </div>
        <p
          v-if="importMessage"
          class="text-sm"
          role="status"
        >
          {{ importMessage }}
        </p>
      </section>

      <Separator />

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('preset.recallTitle') }}
        </h3>
        <p class="text-sm text-muted-foreground">
          {{ t('preset.recallHint') }}
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            :disabled="!connectionReady"
            @click="stepPreset('prev')"
          >
            {{ t('preset.prev') }}
          </Button>
          <Input
            v-model.number="programNumber"
            type="number"
            min="1"
            :max="MAX"
            class="h-8 w-20"
            :aria-label="t('preset.programNumber', { max: MAX })"
          />
          <Button
            size="sm"
            variant="outline"
            :disabled="!connectionReady"
            @click="recallProgram(programNumber - 1)"
          >
            {{ t('preset.recall') }}
          </Button>
          <Button
            size="sm"
            variant="outline"
            :disabled="!connectionReady"
            @click="stepPreset('next')"
          >
            {{ t('preset.next') }}
          </Button>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('preset.renameTitle') }}
        </h3>
        <p class="text-sm text-muted-foreground">
          {{ t('preset.renameHint') }}
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <Input
            v-model="renameValue"
            maxlength="8"
            class="h-8 w-40 font-mono"
            :placeholder="state.activeSlotName ?? undefined"
            :aria-label="t('preset.renamePlaceholder')"
          />
          <Button
            size="sm"
            variant="outline"
            :disabled="!connectionReady || renameValue.trim().length === 0"
            @click="renameOnDevice"
          >
            {{ t('preset.renameButton') }}
          </Button>
        </div>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('preset.saveTitle') }}
        </h3>
        <p class="text-sm text-muted-foreground">
          {{ t('preset.saveHint') }}
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <Input
            v-model.number="saveSlotNumber"
            type="number"
            min="1"
            :max="MAX"
            class="h-8 w-20"
            :aria-label="t('preset.saveSlotNumber', { max: MAX })"
          />
          <Button
            size="sm"
            variant="outline"
            :disabled="!connectionReady || saving"
            @click="saveToSlot"
          >
            {{ saving ? t('preset.saving') : t('preset.saveToSlotButton') }}
          </Button>
        </div>
        <p
          v-if="saveStatus"
          class="text-sm"
          role="status"
        >
          {{ saveStatus }}
        </p>
      </section>

      <Separator />

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('preset.onlineLibraryTitle') }}
        </h3>
        <p class="text-sm text-muted-foreground">
          {{ t('preset.onlineLibraryHint') }}
        </p>
        <Button
          as-child
          variant="link"
          class="self-start px-0"
        >
          <a
            href="https://livtramusic.com/tones"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t('preset.onlineLibraryLink') }}
            <ExternalLink />
          </a>
        </Button>
      </section>
    </CardContent>
  </Card>
</template>
