<!-- O bloco escolhido na cadeia: liga/desliga, tipo (ou modelo) e os parâmetros. Tudo vai para o pedal na hora. -->
<script setup lang="ts">
import { activeParams, customProfileLabel, findBlock, findType } from '@nanocore/protocol'

const props = defineProps<{ blockId: string }>()
const { state, setBlockOn, setBlockType, setParam } = useNanocore()

const block = computed(() => findBlock(props.blockId))
const blockState = computed(() => state.patch[props.blockId])
// Os slots de AMP, FX2 e CAB podem guardar perfis (capturas NAM) e IRs carregados: o nome é o do pedal.
const catalog = computed(() => (props.blockId === 'cab' ? state.irCatalog : state.profileCatalog))
const type = computed(() => blockState.value && findType(block.value, blockState.value.typeId))
const customName = computed(() => type.value && customProfileLabel(catalog.value, block.value.id, block.value.types, type.value.id))
const params = computed(() => {
  const current = blockState.value
  if (!current) return []
  return activeParams(block.value, current.typeId).filter(spec => !current.unsupportedParamIds?.includes(spec.id))
})
const typeLabel = (id: number, slug: string, name: string) =>
  customProfileLabel(catalog.value, block.value.id, block.value.types, id) ?? t(`type.${block.value.id}.${slug}.name`, { defaultValue: name })
const powerId = useId()
const typeId = useId()
</script>

<template>
  <Card
    v-if="blockState && type"
    class="gap-4"
  >
    <CardHeader class="flex flex-row items-center justify-between gap-4">
      <CardTitle class="flex items-center gap-2 text-lg">
        <EditorIcon :name="block.id" />
        {{ t(`block.${block.id}.name`, { defaultValue: block.name }) }}
      </CardTitle>
      <div class="flex items-center gap-2">
        <Label
          :for="powerId"
          class="text-sm text-muted-foreground"
        >{{ blockState.on ? t('block.on') : t('block.off') }}</Label>
        <Switch
          :id="powerId"
          :model-value="blockState.on"
          :aria-label="t('block.power')"
          @update:model-value="setBlockOn(block.id, $event)"
        />
      </div>
    </CardHeader>

    <CardContent class="flex flex-col gap-4">
      <div class="grid gap-1.5 sm:max-w-sm">
        <Label :for="typeId">{{ t('block.type') }}</Label>
        <EditorNativeSelect
          :id="typeId"
          :model-value="blockState.typeId"
          @update:model-value="setBlockType(block.id, Number($event))"
        >
          <option
            v-for="option in block.types"
            :key="option.id"
            :value="option.id"
          >
            {{ typeLabel(option.id, option.slug, option.name) }}
          </option>
        </EditorNativeSelect>
      </div>

      <Alert
        v-if="block.warning || type.warning"
        variant="warning"
      >
        <AlertDescription>
          {{ block.warning
            ? t(`block.${block.id}.warning`, { defaultValue: block.warning })
            : t(`type.${block.id}.${type.slug}.warning`, { defaultValue: type.warning }) }}
        </AlertDescription>
      </Alert>

      <p
        v-if="customName"
        class="text-sm text-muted-foreground"
      >
        {{ t('block.customProfile', { name: customName, factory: type.name }) }}
      </p>
      <p
        v-else-if="type.description"
        class="text-sm text-muted-foreground"
      >
        {{ t(`type.${block.id}.${type.slug}.description`, { defaultValue: type.description }) }}
      </p>

      <p
        v-if="block.note || type.note"
        class="text-xs text-muted-foreground"
      >
        {{ block.note
          ? t(`block.${block.id}.note`, { defaultValue: block.note })
          : t(`type.${block.id}.${type.slug}.note`, { defaultValue: type.note }) }}
      </p>

      <EditorRoutingWarning v-if="block.id === 'mod'" />

      <template v-if="params.length === 0">
        <!-- Com um aviso já explicando o porquê, não diz que "se ajusta sozinho": isso vale só para os automáticos. -->
        <p
          v-if="!type.warning"
          class="text-sm text-muted-foreground"
        >
          {{ t('block.noParams') }}
        </p>
      </template>
      <div
        v-else
        class="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4"
      >
        <EditorParamControl
          v-for="spec in params"
          :key="spec.id"
          :spec="spec"
          :value="blockState.params[spec.id] ?? (spec.kind === 'range' ? spec.min : 0)"
          @change="setParam(block.id, spec.id, $event)"
        />
      </div>
    </CardContent>
  </Card>
</template>
