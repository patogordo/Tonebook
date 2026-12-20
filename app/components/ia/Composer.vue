<!--
  Campo da conversa com a IA: texto, anexos (escolher, colar ou soltar) e o menu do "/" com as habilidades.
  Os anexos ficam aqui em base64 até o envio e vão junto da pergunta; não ficam guardados depois.
-->
<script setup lang="ts">
import { ArrowUp, FileText, LoaderCircle, Paperclip, Square, X } from 'lucide-vue-next'
import { IA_FILE_ACCEPT, IA_LIMITS, IA_SKILLS, type IaFileKind, type IaSkill } from '#shared/ia'

export interface ComposerFile { name: string, kind: IaFileKind, data: string }
interface Pending { key: number, name: string, kind: IaFileKind, preview: string | null, data: string | null, size: number, error: string | null }

const props = defineProps<{ streaming: boolean, disabled?: boolean }>()
const emit = defineEmits<{ send: [payload: { text: string, files: ComposerFile[] }], stop: [] }>()
const text = defineModel<string>({ default: '' })

const field = useTemplateRef<HTMLTextAreaElement>('field')
const picker = useTemplateRef<HTMLInputElement>('picker')
const id = useId()

// --- Anexos ---
const files = ref<Pending[]>([])
let next = 0
const reading = computed(() => files.value.some(file => !file.data && !file.error))
const full = computed(() => files.value.length >= IA_LIMITS.files)
const notice = ref('')
// Folga para o texto, o histórico e o timbre que vão no mesmo corpo.
const FILES_BUDGET = IA_LIMITS.bodyBytes - 256 * 1024
const totalBytes = computed(() => files.value.reduce((sum, file) => sum + (file.data?.length ?? 0), 0))
const tooBig = computed(() => totalBytes.value > FILES_BUDGET)

function add(list: Iterable<File> | null | undefined) {
  notice.value = ''
  for (const file of list ?? []) {
    if (files.value.length >= IA_LIMITS.files) {
      notice.value = `Até ${IA_LIMITS.files} anexos por mensagem.`
      break
    }
    const kind = fileKind(file)
    const item = reactive<Pending>({ key: next++, name: file.name || 'arquivo', kind, preview: kind === 'image' ? URL.createObjectURL(file) : null, data: null, size: file.size, error: null })
    files.value.push(item)
    fileForUpload(file)
      .then((body) => {
        item.name = body.name
        item.size = body.size
        item.data = body.data
      })
      .catch(() => (item.error = 'Não deu para ler o arquivo.'))
  }
}

function remove(key: number) {
  const index = files.value.findIndex(file => file.key === key)
  if (index < 0) return
  const [file] = files.value.splice(index, 1)
  if (file?.preview) URL.revokeObjectURL(file.preview)
}
onBeforeUnmount(() => files.value.forEach(file => file.preview && URL.revokeObjectURL(file.preview)))

function chosen(event: Event) {
  const input = event.target as HTMLInputElement
  add([...input.files ?? []])
  input.value = '' // escolher o mesmo arquivo de novo precisa disparar o `change`
}
// Colar um print direto no campo. Texto colado segue o caminho normal.
function paste(event: ClipboardEvent) {
  const list = [...event.clipboardData?.files ?? []]
  if (!list.length) return
  event.preventDefault()
  add(list)
}
const dragging = ref(false)
function drop(event: DragEvent) {
  dragging.value = false
  add([...event.dataTransfer?.files ?? []])
}

// --- Menu do "/" ---
// Aparece enquanto a mensagem é só o comando (sem espaço ainda) e o cursor está no fim.
const caret = ref(0)
const dismissed = ref('')
const query = computed(() => {
  const match = /^\/[\w-]*$/.exec(text.value)
  return match && caret.value === text.value.length && dismissed.value !== text.value ? match[0].slice(1).toLowerCase() : null
})
const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const options = computed(() => {
  if (query.value === null) return []
  const term = normalize(query.value)
  return IA_SKILLS
    .filter(skill => normalize(`${skill.slash} ${skill.title}`).includes(term))
    .sort((a, b) => Number(!a.slash.startsWith(`/${term}`)) - Number(!b.slash.startsWith(`/${term}`)))
})
const active = ref(0)
watch(options, () => (active.value = 0))
const open = computed(() => options.value.length > 0)

function pick(skill: IaSkill) {
  text.value = `${skill.slash} `
  caret.value = text.value.length
  nextTick(() => {
    field.value?.focus()
    field.value?.setSelectionRange(text.value.length, text.value.length)
  })
}
const track = () => (caret.value = field.value?.selectionEnd ?? text.value.length)

/** A habilidade escolhida, para mostrar o que completar. */
const current = computed(() => {
  const slash = /^\/[\w-]+/.exec(text.value.trimStart())?.[0]?.toLowerCase()
  return slash ? IA_SKILLS.find(skill => skill.slash === slash) ?? null : null
})

// --- Enviar ---
const ready = computed(() => files.value.filter(file => file.data).map(file => ({ name: file.name, kind: file.kind, data: file.data! })))
const canSend = computed(() => !props.streaming && !props.disabled && !reading.value && !tooBig.value && Boolean(text.value.trim() || ready.value.length) && text.value.length <= IA_LIMITS.text)
function send() {
  if (!canSend.value) return
  emit('send', { text: text.value.trim(), files: ready.value })
  text.value = ''
  files.value.forEach(file => file.preview && URL.revokeObjectURL(file.preview))
  files.value = []
  notice.value = ''
}

// No teclado do celular não existe Shift+Enter: lá o Enter quebra a linha e quem envia é o botão.
const touch = import.meta.client && window.matchMedia('(pointer: coarse)').matches
function keydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (open.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      active.value = (active.value + step + options.value.length) % options.value.length
      return
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault()
      pick(options.value[active.value]!)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      dismissed.value = text.value
      return
    }
  }
  if (!touch && event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    send()
  }
}

defineExpose({
  focus: () => field.value?.focus(),
  /** Põe um texto no campo (habilidade ou mensagem para editar) com o cursor no fim. */
  fill(value: string) {
    text.value = value
    nextTick(() => {
      field.value?.focus()
      field.value?.setSelectionRange(value.length, value.length)
      track()
    })
  },
})
</script>

<template>
  <form
    class="relative"
    @submit.prevent="send"
    @dragover.prevent="dragging = true"
    @dragleave="dragging = false"
    @drop.prevent="drop"
  >
    <div
      v-if="open"
      :id="`${id}-skills`"
      role="listbox"
      aria-label="Habilidades da IA"
      class="absolute inset-x-0 bottom-full z-20 mb-2 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg"
    >
      <button
        v-for="(skill, index) in options"
        :id="`${id}-skill-${index}`"
        :key="skill.slash"
        type="button"
        role="option"
        tabindex="-1"
        :aria-selected="index === active"
        class="flex w-full items-baseline gap-3 rounded-md px-3 py-2 text-left text-sm outline-none aria-selected:bg-accent"
        @mousedown.prevent
        @mousemove="active = index"
        @click="pick(skill)"
      >
        <span class="shrink-0 font-mono text-[0.8125rem] font-medium text-brand">{{ skill.slash }}</span>
        <span class="min-w-0">
          <span class="font-medium">{{ skill.title }}</span>
          <span class="block truncate text-xs text-muted-foreground">{{ skill.description }}</span>
        </span>
      </button>
    </div>

    <div
      class="rounded-xl border bg-card shadow-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30"
      :class="dragging && 'border-ring ring-3 ring-ring/30'"
    >
      <ul
        v-if="files.length"
        class="flex flex-wrap gap-2 px-3 pt-3"
        aria-label="Anexos desta mensagem"
      >
        <li
          v-for="file in files"
          :key="file.key"
          class="relative"
        >
          <span
            class="flex h-14 max-w-56 items-center gap-2 overflow-hidden rounded-lg border bg-muted/50 pr-9 text-sm"
            :class="[file.preview ? 'pl-0' : 'pl-3', file.error && 'border-destructive/60']"
            :title="file.error ?? file.name"
          >
            <img
              v-if="file.preview"
              :src="file.preview"
              alt=""
              class="size-14 shrink-0 object-cover"
            >
            <FileText
              v-else
              class="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span class="min-w-0">
              <span class="block truncate">{{ file.name }}</span>
              <span
                class="block truncate text-xs"
                :class="file.error ? 'text-destructive' : 'text-muted-foreground'"
              >
                {{ file.error ?? (file.data ? formatBytes(file.size) : 'Lendo…') }}
              </span>
            </span>
            <LoaderCircle
              v-if="!file.data && !file.error"
              class="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
          </span>
          <button
            type="button"
            class="group absolute -top-2 -right-2 grid size-8 place-items-center outline-none"
            :aria-label="`Tirar o anexo ${file.name}`"
            @click="remove(file.key)"
          >
            <span class="grid size-5 place-items-center rounded-full border bg-card text-muted-foreground shadow-xs transition-colors group-hover:text-foreground group-focus-visible:ring-3 group-focus-visible:ring-ring/50">
              <X
                class="size-3"
                aria-hidden="true"
              />
            </span>
          </button>
        </li>
      </ul>

      <label
        :for="`${id}-text`"
        class="sr-only"
      >Mensagem para a IA</label>
      <textarea
        :id="`${id}-text`"
        ref="field"
        v-model="text"
        name="mensagem"
        rows="1"
        autocomplete="off"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="open"
        :aria-controls="open ? `${id}-skills` : undefined"
        :aria-activedescendant="open ? `${id}-skill-${active}` : undefined"
        :maxlength="IA_LIMITS.text"
        :disabled="disabled"
        class="block max-h-56 min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[0.9375rem] leading-relaxed [field-sizing:content] placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
        placeholder="Peça um timbre ou digite / para ver as habilidades"
        @keydown="keydown"
        @keyup="track"
        @click="track"
        @input="track"
        @paste="paste"
      />

      <div class="flex items-center gap-2 p-2">
        <input
          ref="picker"
          type="file"
          class="sr-only"
          tabindex="-1"
          aria-hidden="true"
          multiple
          :accept="IA_FILE_ACCEPT"
          @change="chosen"
        >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          class="text-muted-foreground"
          :disabled="full || disabled"
          aria-label="Anexar arquivo"
          title="Anexar imagem, PDF ou texto"
          @click="picker?.click()"
        >
          <Paperclip aria-hidden="true" />
        </Button>
        <p
          class="min-w-0 flex-1 truncate text-xs"
          :class="tooBig ? 'text-destructive' : 'text-muted-foreground'"
          aria-live="polite"
        >
          <template v-if="tooBig">
            Os anexos passam de {{ formatBytes(FILES_BUDGET) }} juntos. Tire algum ou use imagens menores.
          </template>
          <template v-else-if="notice">
            {{ notice }}
          </template>
          <template v-else-if="current">
            <span class="font-medium text-foreground">{{ current.title }}</span><template v-if="current.hint">
              · {{ current.slash }} {{ current.hint }}
            </template>
          </template>
          <template v-else-if="text.length > IA_LIMITS.text * 0.9">
            {{ text.length }} de {{ IA_LIMITS.text }} caracteres
          </template>
        </p>
        <Button
          v-if="streaming"
          type="button"
          size="icon"
          variant="outline"
          class="rounded-full"
          aria-label="Parar a resposta"
          title="Parar"
          @click="emit('stop')"
        >
          <Square
            class="fill-current"
            aria-hidden="true"
          />
        </Button>
        <Button
          v-else
          type="submit"
          size="icon"
          class="rounded-full"
          :disabled="!canSend"
          aria-label="Enviar"
          title="Enviar"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      </div>
    </div>
  </form>
</template>
