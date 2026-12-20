<!--
  Todos os CCs que o editor conhece, um por linha, com botões para mandar um valor de teste direto ao pedal: para
  configurar uma controladora MIDI de pé, confira aqui que o CC chega e o pedal reage. As linhas saem dos mesmos
  dados de blocos e parâmetros do resto do editor (`buildCCReference`), então não ficam desatualizadas.
-->
<script setup lang="ts">
import { buildCCReference } from '@nanocore/protocol'
import type { CCReferenceEntry } from '@nanocore/protocol'

const { state, sendTestCC } = useNanocore()
const connectionReady = computed(() => state.connection.ready && !!state.connection.outputId && state.connection.connected)
const filter = ref('')

/** Os textos da linha em português (os em inglês da entrada são o padrão). Linha sem dono não tem nome. */
function translated(entry: CCReferenceEntry) {
  if (entry.kind === 'unassigned') return { entry, scope: '', target: '', rangeText: entry.rangeText, note: entry.note }
  const scope = entry.blockId ? t(`block.${entry.blockId}.name`, { defaultValue: entry.scope }) : t('ccRef.global', { defaultValue: entry.scope })
  let target = entry.target
  if (entry.kind === 'on-off') target = t('ccRef.onOff', { defaultValue: entry.target })
  else if (entry.kind === 'type') target = t('ccRef.typeSelect', { defaultValue: entry.target })
  else if (entry.kind === 'global' && entry.globalId) target = t(`ccRef.control.${entry.globalId}.name`, { defaultValue: entry.target })
  else if (entry.params) target = entry.params.map(p => t(`param.${p.id}`, { defaultValue: p.label })).join(' / ')

  let rangeText = entry.rangeText
  if (entry.kind === 'on-off') rangeText = t('ccRef.rangeOnOff', { defaultValue: entry.rangeText })
  else if (entry.kind === 'type') rangeText = t('ccRef.rangeType', { max: entry.rangeText.match(/^0-(\d+)/)?.[1] ?? '', defaultValue: entry.rangeText })
  else if (entry.kind === 'param' && !entry.range) rangeText = t('ccRef.rangeVaries', { defaultValue: entry.rangeText })
  else if (entry.range?.kind === 'enum') rangeText = entry.range.options.map(o => t(`enum.${o.toLowerCase()}`, { defaultValue: o })).join(' / ')
  else if (entry.range?.kind === 'range') {
    const unit = entry.range.unit ? ` ${entry.range.unit}` : ''
    rangeText = t('ccRef.rangeFromTo', { min: `${entry.range.min}${unit}`, max: `${entry.range.max}${unit}`, defaultValue: entry.rangeText })
  }

  let note = entry.note
  if (entry.note && entry.kind === 'type') note = t('ccRef.typeSysexNote', { defaultValue: entry.note })
  else if (entry.note && entry.kind === 'global' && entry.globalId) note = t(`ccRef.control.${entry.globalId}.description`, { defaultValue: entry.note })
  else if (entry.note && entry.blockId) note = t(`block.${entry.blockId}.note`, { defaultValue: entry.note })
  return { entry, scope, target, rangeText, note }
}

const rows = buildCCReference().map(translated)
const visible = computed(() => {
  const needle = filter.value.trim().toLowerCase()
  if (!needle) return rows
  return rows.filter(row => `${row.entry.cc} ${row.scope} ${row.target} ${row.entry.scope} ${row.entry.target}`.toLowerCase().includes(needle))
})

const testValues = (entry: CCReferenceEntry) =>
  entry.kind === 'on-off'
    ? [{ label: t('block.off'), value: 0 }, { label: t('block.on'), value: 127 }]
    : [0, 64, 127].map(value => ({ label: String(value), value }))

const describe = (entry: CCReferenceEntry, shown: string | number, value?: number) =>
  `Teste: ${entry.scope || entry.cc} — ${entry.target || entry.cc} = ${shown} (CC${entry.cc}${value === undefined ? '' : `=${value}`})`
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('ccRef.title') }}</CardTitle>
      <CardDescription>{{ connectionReady ? t('ccRef.hintLive') : t('ccRef.hint') }}</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-3">
      <Input
        v-model="filter"
        type="search"
        :placeholder="t('ccRef.filterPlaceholder')"
        :aria-label="t('ccRef.filterLabel')"
        class="sm:max-w-sm"
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{{ t('ccRef.colCC') }}</TableHead>
            <TableHead>{{ t('ccRef.colScope') }}</TableHead>
            <TableHead>{{ t('ccRef.colTarget') }}</TableHead>
            <TableHead>{{ t('ccRef.colRange') }}</TableHead>
            <TableHead>{{ t('ccRef.colTest') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow
            v-for="(row, index) in visible"
            :key="`${row.entry.cc}-${row.entry.scope}-${index}`"
            :title="row.note || undefined"
          >
            <TableCell class="font-mono tabular-nums">
              {{ row.entry.cc }}
            </TableCell>
            <TableCell>{{ row.scope }}</TableCell>
            <TableCell class="whitespace-normal">
              {{ row.target }}
            </TableCell>
            <TableCell class="text-xs whitespace-normal text-muted-foreground">
              {{ row.rangeText }}
            </TableCell>
            <TableCell>
              <div class="flex items-center gap-1">
                <Button
                  v-for="test in testValues(row.entry)"
                  :key="test.value"
                  variant="outline"
                  size="xs"
                  :disabled="!connectionReady"
                  @click="sendTestCC(row.entry.cc, test.value, describe(row.entry, test.label, test.value))"
                >
                  {{ test.label }}
                </Button>
                <EditorKnob
                  v-if="row.entry.kind !== 'on-off'"
                  class="ml-1 size-8"
                  :disabled="!connectionReady"
                  :label="t('ccRef.knobLabel', { cc: row.entry.cc })"
                  @update:model-value="sendTestCC(row.entry.cc, $event, describe(row.entry, $event))"
                />
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <p
        v-if="visible.length === 0"
        class="text-sm text-muted-foreground"
      >
        {{ t('ccRef.noMatches') }}
      </p>
    </CardContent>
  </Card>
</template>
