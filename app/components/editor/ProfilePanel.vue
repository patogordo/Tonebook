<!--
  Os slots de perfil do pedal (30 AMP e 8 drives do FX2, arquivos .ead) e os 30 de IR do CAB (.wav convertido ou
  .bin bruto): ler o que há neles, baixar backup e enviar um arquivo, com a mesma sequência do ToneCommand. Enviar
  SOBRESCREVE o slot e este editor não devolve o conteúdo de fábrica, por isso pede confirmação.
-->
<script setup lang="ts">
import {
  IR_SLOT_COUNT,
  PROFILE_FIRST_FX2_SLOT,
  PROFILE_NAME_MAX,
  PROFILE_SLOT_COUNT,
  amp,
  cab,
  fx2,
  sanitizeProfileName,
  validateIrFile,
  validateProfileFile,
  wavToIr,
} from '@nanocore/protocol'
import type { WavConversionResult } from '@nanocore/protocol'
import type { UploadState } from '~/composables/useNanocore'

type Kind = 'profile' | 'ir'

const nano = useNanocore()
const { state } = nano
const connectionReady = computed(() => state.connection.ready && !!state.connection.outputId && state.connection.connected)

/** Nome de fábrica do slot, antes de ler o catálogo: 0–29 são os AMPs, 30–37 os drives do FX2; no IR, as caixas. */
function factoryName(kind: Kind, slot: number) {
  if (kind === 'ir') return cab.types[slot]?.name ?? `Slot ${slot + 1}`
  if (slot < PROFILE_FIRST_FX2_SLOT) return amp.types[slot]?.name ?? `Slot ${slot + 1}`
  return fx2.types.find(type => type.id === slot - PROFILE_FIRST_FX2_SLOT)?.name ?? `Slot ${slot + 1}`
}

const kinds = {
  profile: {
    title: 'profiles.title',
    hint: 'profiles.hint',
    uploadTitle: 'profiles.uploadTitle',
    chooseFile: 'profiles.chooseFile',
    accept: '.ead,.bin',
    nameLabel: 'profiles.name',
    confirm: 'profiles.confirm',
    problems: 'profiles.problem',
    count: PROFILE_SLOT_COUNT,
    catalog: () => state.profileCatalog,
    upload: () => state.profileUpload,
    read: nano.readProfileCatalog,
    send: nano.uploadProfile,
    reset: nano.resetProfileUpload,
  },
  ir: {
    title: 'profiles.irTitle',
    hint: 'profiles.irHint',
    uploadTitle: 'profiles.irUploadTitle',
    chooseFile: 'profiles.irChooseFile',
    accept: '.wav,.bin',
    nameLabel: 'profiles.irName',
    confirm: 'profiles.irConfirm',
    problems: 'profiles.irProblem',
    count: IR_SLOT_COUNT,
    catalog: () => state.irCatalog,
    upload: () => state.irUpload,
    read: nano.readIrCatalog,
    send: nano.uploadIr,
    reset: nano.resetIrUpload,
  },
} as const

const newForm = () => ({
  slot: 0,
  file: null as { fileName: string, data: Uint8Array } | null,
  problem: null as string | null,
  conversion: null as WavConversionResult | null,
  name: '',
  reading: false,
  readFailed: false,
})
const forms = reactive({ profile: newForm(), ir: newForm() })

const slotNames = (kind: Kind) =>
  Array.from({ length: kinds[kind].count }, (_, i) => kinds[kind].catalog()?.find(r => r.slot === i)?.name || factoryName(kind, i))
const running = (kind: Kind) => kinds[kind].upload().status === 'running'
const canUpload = (kind: Kind) => connectionReady.value && !!forms[kind].file && !forms[kind].problem && !running(kind)

async function onFile(kind: Kind, event: Event) {
  const input = event.target as HTMLInputElement
  const picked = input.files?.[0]
  input.value = ''
  kinds[kind].reset()
  const form = forms[kind]
  form.conversion = null
  if (!picked) return
  const raw = new Uint8Array(await picked.arrayBuffer())
  form.name = sanitizeProfileName(picked.name.replace(/\.(wav|bin|ead)$/i, ''))
  if (kind === 'ir' && /\.wav$/i.test(picked.name)) {
    const converted = wavToIr(raw)
    form.file = converted.ok ? { fileName: picked.name, data: converted.result.data } : null
    form.problem = converted.ok ? null : converted.problem
    form.conversion = converted.ok ? converted.result : null
    return
  }
  form.file = { fileName: picked.name, data: raw }
  if (kind === 'ir') {
    const check = validateIrFile(raw)
    form.problem = check.ok ? null : check.problem
  }
  else if (/\.bin$/i.test(picked.name)) {
    // Corpo bruto lido antes com "Baixar backup": o pedal aceita como está, sem o cabeçalho SAPF do .ead.
    form.problem = raw.length === 0 ? 'too-short' : null
  }
  else {
    const check = validateProfileFile(raw)
    form.problem = check.ok ? null : check.problem
  }
}

async function readCatalog(kind: Kind) {
  const form = forms[kind]
  form.reading = true
  form.readFailed = false
  form.readFailed = !(await kinds[kind].read())
  form.reading = false
}

function downloadBinary(filename: string, data: Uint8Array) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: 'application/octet-stream' }))
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  URL.revokeObjectURL(url)
}

async function backup(kind: Kind) {
  const slot = forms[kind].slot
  const saved = await nano.backupProfileSlot(slot, kind === 'ir')
  if (saved) downloadBinary(`nanocore-backup-${kind === 'ir' ? 'ir' : 'profile'}-slot${slot + 1}-${saved.name}.bin`, saved.data)
}

async function upload(kind: Kind) {
  const form = forms[kind]
  if (!form.file || !canUpload(kind)) return
  const question = t(kinds[kind].confirm, { slot: form.slot + 1, current: slotNames(kind)[form.slot], name: sanitizeProfileName(form.name) })
  if (!window.confirm(question)) return
  await kinds[kind].send({ slot: form.slot, data: form.file.data, name: form.name })
}

function failureText(failure: UploadState['failure']) {
  if (!failure) return ''
  const phase = t(`profiles.phase.${failure.phase}`, { defaultValue: failure.phase })
  if (failure.reason === 'slot-out-of-range') return t('profiles.errSlot')
  if (failure.reason === 'too-large') return t('profiles.errTooLarge')
  if (failure.reason === 'device-status') return t('profiles.errStatus', { phase, status: failure.status })
  return t('profiles.errNoResponse', { phase })
}

const verifiedText = {
  ok: { class: 'text-(--ok)', key: 'profiles.verifiedOk' },
  mismatch: { class: 'text-destructive', key: 'profiles.verifiedMismatch' },
  unavailable: { class: 'text-muted-foreground', key: 'profiles.verifiedUnavailable' },
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <Card
      v-for="(kind, key) in kinds"
      :key="key"
    >
      <CardHeader>
        <CardTitle>{{ t(kind.title) }}</CardTitle>
        <CardDescription>{{ t(kind.hint) }}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <div class="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            :disabled="!connectionReady || forms[key].reading || running(key)"
            @click="readCatalog(key)"
          >
            {{ forms[key].reading ? t('profiles.reading') : t('profiles.read') }}
          </Button>
          <span
            v-if="forms[key].readFailed"
            class="text-sm text-muted-foreground"
          >{{ t('profiles.readFailed') }}</span>
        </div>

        <Table v-if="kind.catalog()">
          <TableHeader>
            <TableRow>
              <TableHead>{{ t('profiles.colSlot') }}</TableHead>
              <TableHead>{{ t('profiles.colName') }}</TableHead>
              <TableHead>{{ t('profiles.colNote') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="record in kind.catalog()"
              :key="record.slot"
            >
              <TableCell class="font-mono tabular-nums">
                {{ record.slot + 1 }}
              </TableCell>
              <TableCell>{{ record.name || '—' }}</TableCell>
              <TableCell class="text-xs text-muted-foreground">
                <template v-if="key === 'profile'">
                  {{ record.slot >= PROFILE_FIRST_FX2_SLOT ? t('profiles.kindFx2') : t('profiles.kindAmp') }}
                </template>
                <template v-if="record.lastWritten">
                  {{ key === 'profile' ? '·' : '' }} {{ t('profiles.lastWritten') }}
                </template>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <Separator />

        <h3 class="font-medium">
          {{ t(kind.uploadTitle) }}
        </h3>
        <p class="text-sm text-muted-foreground">
          {{ t('profiles.uploadHint') }}
        </p>

        <div class="flex flex-wrap items-end gap-2">
          <div class="grid min-w-0 flex-1 basis-56 gap-1.5">
            <Label :for="`${key}-slot`">{{ t('profiles.slot') }}</Label>
            <EditorNativeSelect
              :id="`${key}-slot`"
              v-model="forms[key].slot"
              :disabled="running(key)"
            >
              <option
                v-for="(slotName, index) in slotNames(key)"
                :key="index"
                :value="index"
              >
                {{ index + 1 }} — {{ slotName }}
              </option>
            </EditorNativeSelect>
          </div>
          <Button
            variant="outline"
            :disabled="!connectionReady || running(key)"
            @click="backup(key)"
          >
            {{ t('profiles.downloadBackup') }}
          </Button>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <Button
            as="label"
            variant="outline"
            class="has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            :class="running(key) && 'pointer-events-none opacity-50'"
          >
            {{ t(kind.chooseFile) }}
            <input
              type="file"
              class="sr-only"
              :accept="kind.accept"
              :disabled="running(key)"
              @change="onFile(key, $event)"
            >
          </Button>
          <span
            v-if="forms[key].file"
            class="text-sm break-all text-muted-foreground"
          >{{ forms[key].file?.fileName }} · {{ forms[key].file?.data.length }} B</span>
        </div>
        <p
          v-if="forms[key].problem"
          class="text-sm text-destructive"
          role="alert"
        >
          {{ t(`${kind.problems}.${forms[key].problem}`, { defaultValue: forms[key].problem ?? '' }) }}
        </p>
        <p
          v-if="forms[key].conversion"
          class="text-sm text-muted-foreground"
        >
          {{ t('profiles.irConverted', { rate: forms[key].conversion?.sourceSampleRate, count: forms[key].conversion?.sampleCount }) }}
          {{ forms[key].conversion?.truncated ? t('profiles.irTruncated') : '' }}
        </p>

        <div class="grid gap-1.5 sm:max-w-xs">
          <Label :for="`${key}-name`">{{ t(kind.nameLabel) }}</Label>
          <Input
            :id="`${key}-name`"
            v-model="forms[key].name"
            :maxlength="PROFILE_NAME_MAX"
            :disabled="running(key)"
          />
        </div>

        <Button
          class="self-start"
          :disabled="!canUpload(key)"
          @click="upload(key)"
        >
          {{ running(key) ? t('profiles.uploading') : t('profiles.upload') }}
        </Button>

        <div
          v-if="kind.upload().status !== 'idle'"
          class="flex flex-col gap-1.5 text-sm"
          role="status"
        >
          <template v-if="kind.upload().status === 'running'">
            <progress
              class="w-full accent-brand"
              :value="kind.upload().sent"
              :max="Math.max(kind.upload().total, 1)"
            />
            <span class="text-muted-foreground">
              {{ t(`profiles.phase.${kind.upload().phase ?? 'info'}`) }} · {{ kind.upload().sent }} / {{ kind.upload().total }} B
            </span>
          </template>
          <template v-else-if="kind.upload().status === 'done'">
            <p class="text-(--ok)">
              {{ t('profiles.done', { slot: (kind.upload().slot ?? 0) + 1 }) }}
            </p>
            <p
              v-if="kind.upload().verified === undefined"
              class="text-muted-foreground"
            >
              {{ t('profiles.verifying') }}
            </p>
            <p
              v-else
              :class="verifiedText[kind.upload().verified!].class"
            >
              {{ t(verifiedText[kind.upload().verified!].key) }}
            </p>
          </template>
          <p
            v-else
            class="text-destructive"
          >
            {{ failureText(kind.upload().failure) }}
          </p>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
