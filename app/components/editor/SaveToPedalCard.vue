<!--
  Salvar no pedal: grava o que está na tela (timbre, cadeia e nome) no preset de destino e confere lendo a memória
  (`saveToPedal`, em cima do `savePatchToSlot` do protocolo). Invariante do projeto: a memória do pedal só é gravada
  por este botão, depois da confirmação. O que o preset tinha vira um backup nos presets locais.
-->
<script setup lang="ts">
import { PRESET_NAME_PATTERN, nanocoreSpec } from '@nanocore/protocol'
import type { SavePresetStep } from '@nanocore/protocol'
import { CircleCheck, LoaderCircle, Save, TriangleAlert } from 'lucide-vue-next'

const { state, isHardware, setTargetSlot, saveToPedal } = useNanocore()
const SLOTS = nanocoreSpec.meta.presetSlots
const FACTORY = nanocoreSpec.meta.factoryPresets

const slotNumber = computed(() => state.targetSlot + 1)
const nameValid = computed(() => PRESET_NAME_PATTERN.test(state.pedalName))
const currentName = computed(() => state.presetNames?.[state.targetSlot]?.trim() ?? '')
/** Preset de fábrica (1–40) ou com nome conhecido que não é o de preset vazio: tem algo que vai ser sobrescrito. */
const overwriteWarning = computed(() => {
  const named = currentName.value && currentName.value.toLowerCase() !== 'preset'
  if (state.targetSlot < FACTORY) return `O preset ${slotNumber.value} é de fábrica${named ? ` ("${currentName.value}")` : ''} e será sobrescrito.`
  return named ? `O preset ${slotNumber.value} guarda "${currentName.value}", que será sobrescrito.` : ''
})

function onSlot(raw: string | number) {
  const number = Math.round(Number(raw))
  if (number >= 1 && number <= SLOTS) setTargetSlot(number - 1)
}

const STEPS: Record<SavePresetStep, string> = {
  backup: 'Lendo o que o preset guarda hoje, para o backup…',
  select: 'Selecionando o preset de destino no pedal…',
  send: 'Enviando o timbre, a cadeia e o nome…',
  save: 'Gravando na memória do pedal…',
  verify: 'Lendo a memória de volta para conferir…',
  done: 'Pronto.',
}

const confirming = ref(false)
async function save() {
  confirming.value = false
  await saveToPedal(state.targetSlot, state.pedalName)
}
</script>

<template>
  <Card class="gap-4">
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <Save class="size-4 text-brand" />
        Salvar no pedal
      </CardTitle>
      <CardDescription>
        Grava o que está na tela (timbre, ordem da cadeia e nome) num preset do pedal e confere lendo a memória.
      </CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-4">
      <div class="grid grid-cols-[6rem_1fr] gap-3">
        <div class="grid gap-1.5">
          <Label for="save-slot">Preset</Label>
          <Input
            id="save-slot"
            type="number"
            min="1"
            :max="SLOTS"
            :model-value="slotNumber"
            :disabled="state.save.running"
            @update:model-value="onSlot"
          />
        </div>
        <div class="grid gap-1.5">
          <div class="flex items-baseline justify-between gap-2">
            <Label for="save-name">Nome no pedal</Label>
            <span
              class="font-mono text-xs tabular-nums"
              :class="state.pedalName.length > 8 ? 'text-destructive' : 'text-muted-foreground'"
            >{{ state.pedalName.length }}/8</span>
          </div>
          <Input
            id="save-name"
            v-model="state.pedalName"
            maxlength="8"
            autocomplete="off"
            spellcheck="false"
            class="font-mono"
            :disabled="state.save.running"
            :aria-invalid="state.pedalName !== '' && !nameValid"
            aria-describedby="save-name-hint"
          />
        </div>
      </div>
      <p
        id="save-name-hint"
        class="-mt-2 text-xs"
        :class="state.pedalName !== '' && !nameValid ? 'text-destructive' : 'text-muted-foreground'"
      >
        Até 8 caracteres sem acento: letras, números, espaço e símbolos comuns.
      </p>

      <Alert
        v-if="overwriteWarning"
        variant="warning"
      >
        <TriangleAlert />
        <AlertDescription>{{ overwriteWarning }}</AlertDescription>
      </Alert>

      <div class="flex flex-col gap-2">
        <Button
          class="self-start"
          :disabled="!isHardware || !nameValid || state.save.running"
          @click="confirming = true"
        >
          <LoaderCircle
            v-if="state.save.running"
            class="animate-spin"
          />
          <Save v-else />
          Salvar no pedal
        </Button>
        <p
          v-if="!isHardware"
          class="text-sm text-muted-foreground"
        >
          Para gravar, conecte o NanoCore pelo USB ou pelo Bluetooth. O simulador não guarda presets.
        </p>
        <p
          v-else-if="!nameValid"
          class="text-sm text-muted-foreground"
        >
          Dê um nome ao preset para salvar.
        </p>
      </div>

      <p
        v-if="state.save.running && state.save.step"
        class="flex items-center gap-2 text-sm"
        role="status"
      >
        <LoaderCircle class="size-4 shrink-0 animate-spin" />
        {{ STEPS[state.save.step] }}
      </p>

      <Alert
        v-if="!state.save.running && state.save.result"
        :variant="state.save.result.ok ? (state.save.result.verified === false ? 'warning' : 'success') : 'destructive'"
      >
        <CircleCheck v-if="state.save.result.ok && state.save.result.verified" />
        <TriangleAlert v-else />
        <AlertTitle>
          {{ state.save.result.ok ? (state.save.result.verified ? 'Salvo e conferido' : 'Salvo, com ressalvas') : 'Não gravou' }}
        </AlertTitle>
        <AlertDescription>
          <p>{{ state.save.result.message }}</p>
          <ul
            v-if="state.save.result.mismatches.length"
            class="mt-1 list-disc pl-4 text-xs"
          >
            <li
              v-for="mismatch in state.save.result.mismatches"
              :key="mismatch"
            >
              {{ mismatch }}
            </li>
          </ul>
          <p
            v-if="state.save.result.backup"
            class="mt-1 text-xs"
          >
            O conteúdo anterior ficou nos presets locais (aba Presets), para desfazer.
          </p>
        </AlertDescription>
      </Alert>
    </CardContent>

    <AlertDialog v-model:open="confirming">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Gravar no preset {{ slotNumber }}?</AlertDialogTitle>
          <AlertDialogDescription>
            O que está nele hoje vira um backup nos presets locais.
            <template v-if="overwriteWarning">
              {{ overwriteWarning }}
            </template>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction @click="save">
            Gravar como "{{ state.pedalName }}"
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
