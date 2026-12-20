<!--
  Backup de tudo o que o Tonebook guarda neste navegador (presets, músicas, conversas da IA, nomes e anotações do
  pedal, preferências) num arquivo JSON, e a volta dele. Restaurar troca o que está aqui nas partes que o arquivo
  traz e recarrega a página, para cada parte ler (e conferir) de novo. Nada disso fala com o pedal.
-->
<script setup lang="ts">
import { DatabaseBackup, Download, Upload } from 'lucide-vue-next'
import { readBackup } from '#shared/backup'

const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const message = ref('')
const pending = ref<{ data: Record<string, string>, skipped: number, name: string } | null>(null)
// Separado do `pending`: o botão do diálogo fecha antes de rodar o clique.
const confirming = ref(false)

function download() {
  const backup = makeBackup()
  // Data local no nome (a de exportedAt é UTC).
  downloadJson(`tonebook-backup-${new Date().toLocaleDateString('sv')}.json`, JSON.stringify(backup, null, 2))
  message.value = 'Backup baixado.'
}

async function chosen(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const result = readBackup(await file.text())
  if (!result.ok) {
    message.value = result.error
    return
  }
  message.value = ''
  pending.value = { data: result.data, skipped: result.skipped, name: file.name }
  confirming.value = true
}

function restore() {
  if (!pending.value) return
  if (!restoreBackup(pending.value.data)) {
    message.value = 'O navegador não deixou gravar o backup inteiro (espaço cheio ou aba anônima).'
    pending.value = null
    return
  }
  location.reload()
}
</script>

<template>
  <Card class="gap-3 py-4">
    <CardHeader class="px-4">
      <CardTitle class="flex items-center gap-2 text-base">
        <DatabaseBackup class="size-4 text-brand" />
        Backup do Tonebook
      </CardTitle>
      <CardDescription>
        Tudo o que fica neste navegador: presets locais, músicas guardadas, conversas com a IA, nomes dos presets do pedal e preferências. Use para levar a outro computador ou para não perder ao limpar o navegador.
      </CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col gap-2 px-4">
      <div class="flex flex-wrap gap-2">
        <Button
          variant="outline"
          @click="download"
        >
          <Download />
          Baixar backup
        </Button>
        <Button
          variant="outline"
          @click="fileInput?.click()"
        >
          <Upload />
          Restaurar backup
        </Button>
        <input
          ref="fileInput"
          type="file"
          accept="application/json,.json"
          hidden
          @change="chosen"
        >
      </div>
      <p
        v-if="message"
        class="text-sm"
        role="status"
      >
        {{ message }}
      </p>
    </CardContent>

    <AlertDialog v-model:open="confirming">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restaurar "{{ pending?.name }}"?</AlertDialogTitle>
          <AlertDialogDescription>
            O que o backup traz substitui o que está neste navegador (presets locais, músicas, conversas e preferências), e a página recarrega. Se quiser guardar o que está aqui, baixe um backup antes.
            <template v-if="pending?.skipped">
              {{ pending.skipped === 1 ? '1 preset com dados inválidos fica de fora.' : `${pending.skipped} presets com dados inválidos ficam de fora.` }}
            </template>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction @click="restore">
            Restaurar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Card>
</template>
