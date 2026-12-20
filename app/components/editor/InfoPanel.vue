<!-- Material de referência da documentação da Livtra: especificações, Bluetooth, áudio USB, app oficial e firmware. Nada daqui vai para o pedal. -->
<script setup lang="ts">
import {
  audioInterfaceInfo,
  bluetoothInfo,
  companionSoftware,
  firmwareUpdate,
  nanocoreSpec,
  sourceDocuments,
  specifications,
} from '@nanocore/protocol'

const link = 'font-medium text-brand underline-offset-4 hover:underline'
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('info.title') }}</CardTitle>
      <CardDescription>{{ t('info.hint') }}</CardDescription>
    </CardHeader>
    <CardContent class="flex max-w-3xl flex-col gap-6 text-sm">
      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.specifications') }}
        </h3>
        <dl class="divide-y rounded-md border">
          <div
            v-for="row in specifications"
            :key="row.label"
            class="grid gap-1 px-3 py-2 sm:grid-cols-[14rem_1fr] sm:gap-4"
          >
            <dt class="text-muted-foreground">
              {{ t(`info.spec.${row.label}`, { defaultValue: row.label }) }}
            </dt>
            <dd>{{ t(`info.specValue.${row.label}`, { defaultValue: row.value }) }}</dd>
          </div>
        </dl>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.bluetooth') }}
        </h3>
        <p>{{ t('info.bluetoothIntro', { defaultValue: bluetoothInfo.intro }) }}</p>
        <ul class="list-disc space-y-1 pl-5">
          <li
            v-for="mode in bluetoothInfo.modes"
            :key="mode.name"
          >
            <strong>{{ mode.name }}</strong>: {{ t(`info.bluetoothMode.${mode.name}`, { defaultValue: mode.description }) }}
          </li>
        </ul>
        <p class="text-muted-foreground">
          {{ t('info.bluetoothNote', { defaultValue: bluetoothInfo.note }) }}
        </p>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.usbAudio') }}
        </h3>
        <p>{{ t('info.usbAudioText', { defaultValue: audioInterfaceInfo }) }}</p>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.companionSoftware') }}
        </h3>
        <p>{{ t('info.companionSoftwareText', { defaultValue: companionSoftware.description }) }}</p>
        <p class="text-muted-foreground">
          {{ t('info.companionSoftwarePlatforms', { defaultValue: companionSoftware.platforms }) }}
          <a
            :href="companionSoftware.url"
            target="_blank"
            rel="noreferrer"
            :class="link"
          >{{ companionSoftware.url.replace('https://', '') }}</a>
        </p>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.firmwareUpdate') }}
        </h3>
        <ol class="list-decimal space-y-1 pl-5">
          <li
            v-for="(item, index) in firmwareUpdate.steps"
            :key="index"
          >
            {{ t(`info.firmwareUpdateStep.${index}`, { defaultValue: item }) }}
          </li>
        </ol>
        <p class="text-muted-foreground">
          {{ t('info.firmwareUpdateNote') }}
          <a
            :href="firmwareUpdate.downloadsUrl"
            target="_blank"
            rel="noreferrer"
            :class="link"
          >{{ t('info.firmwareUpdateLink') }}</a>
        </p>
      </section>

      <section class="flex flex-col gap-2">
        <h3 class="font-medium">
          {{ t('info.sources') }}
        </h3>
        <ul class="list-disc space-y-1 pl-5">
          <li
            v-for="doc in sourceDocuments"
            :key="doc.url"
          >
            <a
              :href="doc.url"
              target="_blank"
              rel="noreferrer"
              :class="link"
            >{{ doc.label }}</a>
          </li>
        </ul>
        <p class="text-muted-foreground">
          {{ t('info.firmware', { fw: nanocoreSpec.meta.firmware }) }}
        </p>
      </section>
    </CardContent>
  </Card>
</template>
