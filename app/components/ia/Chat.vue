<!--
  Uma conversa com a IA. A rota não guarda nada: cada pergunta leva o histórico, o timbre do editor e os anexos.
  A resposta chega em SSE (texto, consultas e timbres propostos) e a conversa inteira volta à página em `save`,
  que guarda no navegador.
-->
<script setup lang="ts">
import { Check, ChevronRight, CircleAlert, ClipboardPaste, Copy, FileText, LoaderCircle, Pencil, RefreshCw, Search, SlidersHorizontal } from 'lucide-vue-next'
import { IA_LIMITS, IA_SKILLS, titleFrom, type IaEvent, type IaHistoryMessage, type IaProposal, type IaSkill, type IaStep } from '#shared/ia'
import { externalPrompt } from '#shared/iaPrompt'
import { patchToTone } from '#shared/tone'
import type { ComposerFile } from './Composer.vue'

type LiveStep = { kind: 'text', text: string } | { kind: 'tool', tool: string, label: string, status: 'running' | 'done' | 'error' }

const props = defineProps<{ conversation: IaConversation | null }>()
const emit = defineEmits<{ save: [conversation: IaConversation] }>()

const { state } = useNanocore()
const composer = useTemplateRef<{ focus: () => void, fill: (value: string) => void }>('composer')
const scroller = useTemplateRef<HTMLElement>('scroller')

const id = ref<string | null>(null)
const title = ref('')
const messages = ref<IaMessage[]>([])
const error = ref('')
const draft = ref('')

const uid = () => crypto.randomUUID()
function persist() {
  if (id.value) emit('save', { id: id.value, title: title.value, updatedAt: new Date().toISOString(), messages: structuredClone(toRaw(messages.value)) })
}

// --- Rolagem: acompanha o fim enquanto a pessoa não subir para ler ---
const stick = ref(true)
function scrolled() {
  const el = scroller.value
  if (el) stick.value = el.scrollHeight - el.scrollTop - el.clientHeight < 120
}
function scrollDown(behavior: ScrollBehavior = 'smooth') {
  nextTick(() => {
    const el = scroller.value
    if (el && stick.value) el.scrollTo({ top: el.scrollHeight, behavior })
  })
}

// --- Resposta em andamento ---
const streaming = ref(false)
const live = ref<{ text: string, steps: LiveStep[], proposals: IaCardProposal[] } | null>(null)
let controller: AbortController | null = null
onBeforeUnmount(() => controller?.abort())

function handle(item: IaEvent) {
  const turn = live.value
  if (!turn) return
  if (item.type === 'delta') {
    turn.text += item.text
  }
  else if (item.type === 'tool') {
    if (item.status === 'running') {
      // O que o modelo escreveu antes de consultar vira passo, como no que fica guardado.
      if (turn.text.trim()) turn.steps.push({ kind: 'text', text: turn.text.trim() })
      turn.text = ''
      turn.steps.push({ kind: 'tool', tool: item.tool, label: item.label, status: 'running' })
    }
    else {
      const step = turn.steps.findLast(entry => entry.kind === 'tool' && entry.tool === item.tool && entry.status === 'running')
      if (step?.kind === 'tool') step.status = item.status
    }
  }
  else if (item.type === 'proposal') {
    turn.proposals.push(item.proposal)
  }
  else if (item.type === 'done') {
    const { reply } = item
    messages.value.push({ id: uid(), role: 'assistant', text: reply.text, steps: reply.steps, proposals: reply.proposals, error: reply.error, model: reply.model, at: new Date().toISOString() })
    live.value = { text: '', steps: [], proposals: [] }
    persist()
  }
  else {
    error.value = item.message
  }
  scrollDown()
}

/** O histórico como a rota espera: texto, nomes dos anexos e timbres propostos, sem o que deu erro. */
function history(list: IaMessage[]): IaHistoryMessage[] {
  return list
    .flatMap((message): IaHistoryMessage[] => {
      if (message.role === 'user') return [{ role: 'user', text: message.text, files: message.files.map(file => file.name) }]
      if (!message.text && !message.proposals.length) return []
      return [{ role: 'assistant', text: message.text, proposals: message.proposals.map(({ title, artist, part, name, tone }) => ({ title, artist, part, name, tone })) }]
    })
    .slice(-IA_LIMITS.messages)
}

/** Mensagem nova, ou refeita a partir da mensagem `from` da pessoa (editar ou gerar de novo). */
async function send(payload: { text: string, files: ComposerFile[] }, from: number | null = null) {
  if (streaming.value) return
  error.value = ''
  if (!id.value) {
    id.value = uid()
    title.value = titleFrom(payload.text || payload.files[0]?.name || '')
  }
  const base = from === null ? messages.value : messages.value.slice(0, from)
  messages.value = [...base, { id: uid(), role: 'user', text: payload.text, files: payload.files.map(({ name, kind }) => ({ name, kind })), at: new Date().toISOString() }]
  persist()
  stick.value = true
  scrollDown()

  const body = {
    messages: history(messages.value),
    tone: patchToTone(state.patch),
    presetName: state.activeSlotName || state.pedalName || null,
    files: payload.files.map(({ name, data }) => ({ name, data })),
  }
  if (new Blob([JSON.stringify(body)]).size > IA_LIMITS.bodyBytes) {
    error.value = `A mensagem com os anexos passa de ${formatBytes(IA_LIMITS.bodyBytes)}. Tire algum anexo ou use imagens menores.`
    return
  }

  streaming.value = true
  live.value = { text: '', steps: [], proposals: [] }
  const owner = id.value
  const current = new AbortController()
  controller = current
  try {
    await streamIa(body, handle, current.signal)
  }
  catch (cause) {
    if (!current.signal.aborted) {
      error.value = toApiError(cause).message
      if (!payload.files.length) composer.value?.fill(payload.text)
    }
  }
  finally {
    // Parou no meio: o que já tinha chegado fica como resposta interrompida.
    const turn = live.value
    if (current.signal.aborted && owner === id.value && turn && (turn.text.trim() || turn.proposals.length)) {
      messages.value.push({ id: uid(), role: 'assistant', text: turn.text, steps: [], proposals: turn.proposals, error: 'Resposta interrompida.', at: new Date().toISOString() })
      persist()
    }
    if (controller === current) controller = null
    streaming.value = false
    live.value = null
  }
}

function stop() {
  controller?.abort()
}

// --- O que a pessoa fez com cada timbre proposto ---
function updateProposal(message: IaMessage, index: number, patch: IaProposalState) {
  if (message.role !== 'assistant' || !message.proposals[index]) return
  Object.assign(message.proposals[index], patch)
  persist()
}

// --- Editar e gerar de novo (o conteúdo dos anexos não fica guardado: mensagem com anexo não dá para refazer) ---
const editing = ref<number | null>(null)
const editText = ref('')
function edit(index: number) {
  const message = messages.value[index]
  if (message?.role !== 'user') return
  editing.value = index
  editText.value = message.text
}
function saveEdit() {
  const index = editing.value
  const message = index === null ? null : messages.value[index]
  if (index === null || message?.role !== 'user' || !editText.value.trim()) return
  editing.value = null
  send({ text: editText.value.trim(), files: [] }, index)
}
function canRegenerate(index: number) {
  const previous = messages.value[index - 1]
  const message = messages.value[index]
  // Resposta colada de outra IA não se gera de novo aqui (seria a nossa IA respondendo no lugar).
  return previous?.role === 'user' && !previous.files.length && index === lastIndex.value && message?.role === 'assistant' && message.model !== OTHER_AI
}
function regenerate(index: number) {
  const previous = messages.value[index - 1]
  if (previous?.role === 'user' && canRegenerate(index)) send({ text: previous.text, files: [] }, index - 1)
}

// --- Copiar ---
const copied = ref<string | null>(null)
async function copy(message: IaMessage) {
  try {
    await navigator.clipboard.writeText(message.text)
    copied.value = message.id
    setTimeout(() => copied.value === message.id && (copied.value = null), 2000)
  }
  catch {
    error.value = 'O navegador não deixou copiar. Selecione o texto e copie à mão.'
  }
}

const toolCount = (steps: IaStep[]) => steps.filter(step => step.kind === 'tool').length
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
const lastIndex = computed(() => messages.value.length - 1)

// --- Outra IA: a pessoa copia o prompt, pergunta onde preferir e cola a resposta, que a rota confere ---
const OTHER_AI = 'outra IA'
const editorContext = () => ({ tone: patchToTone(state.patch), presetName: state.activeSlotName || state.pedalName || null })
const otherNotice = ref('')
let otherRequest = ''
function copyPrompt() {
  otherRequest = draft.value.trim()
  // Sem await antes: o Safari só deixa copiar dentro do clique.
  navigator.clipboard.writeText(externalPrompt(otherRequest, editorContext()))
    .then(() => (otherNotice.value = `Prompt copiado${otherRequest ? ' com o seu pedido' : ''}. Cole no ChatGPT, Claude, Gemini ou na IA que preferir${otherRequest ? '' : ' e escreva a música no fim'}; depois traga a resposta em "Colar resposta".`))
    .catch(() => (error.value = 'O navegador não deixou copiar o prompt.'))
}

const pasting = ref(false)
const pasted = ref('')
const pasteErrors = ref<string[]>([])
const pasteBusy = ref(false)
async function readPasted() {
  if (pasteBusy.value || !pasted.value.trim()) return
  pasteBusy.value = true
  pasteErrors.value = []
  try {
    const answer = await $fetch<{ text: string, proposals: IaProposal[], errors: string[] }>('/api/ia/colar', { method: 'POST', body: { text: pasted.value } })
    pasteErrors.value = answer.errors.length || answer.proposals.length ? answer.errors : ['Não achei nenhum timbre na resposta. Confira se colou a resposta inteira, com o bloco ```json.']
    if (!answer.proposals.length) return
    const now = new Date().toISOString()
    const request = otherRequest || 'Pedido feito em outra IA'
    if (!id.value) {
      id.value = uid()
      title.value = otherRequest ? titleFrom(otherRequest) : `${answer.proposals[0]!.title} (outra IA)`
    }
    messages.value.push(
      { id: uid(), role: 'user', text: request, files: [], at: now },
      { id: uid(), role: 'assistant', text: answer.text, steps: [], proposals: answer.proposals, model: OTHER_AI, at: now },
    )
    persist()
    stick.value = true
    scrollDown()
    if (draft.value.trim() === otherRequest) draft.value = ''
    otherRequest = ''
    otherNotice.value = ''
    if (!answer.errors.length) {
      pasting.value = false
      pasted.value = ''
    }
  }
  catch (cause) {
    pasteErrors.value = [toApiError(cause).message]
  }
  finally {
    pasteBusy.value = false
  }
}
function copyErrors() {
  navigator.clipboard.writeText(`O Tonebook recusou estes timbres:\n- ${pasteErrors.value.join('\n- ')}\nCorrija exatamente o que foi apontado e mande o JSON de novo.`)
    .catch(() => (error.value = 'O navegador não deixou copiar. Selecione o texto e copie à mão.'))
}

// --- Começo da conversa ---
const EXAMPLES = ['/musica Come As You Are – Nirvana, riff', '/musica Smells Like Teen Spirit – Nirvana, refrão']
function start(skill: IaSkill) {
  if (skill.hint) composer.value?.fill(`${skill.slash} `)
  else send({ text: skill.slash, files: [] })
}

watch(() => props.conversation?.id ?? null, (next) => {
  if (next && next === id.value) return // a conversa que esta tela acabou de criar
  controller?.abort()
  id.value = next
  title.value = props.conversation?.title ?? ''
  messages.value = props.conversation ? structuredClone(toRaw(props.conversation.messages)) : []
  error.value = ''
  editing.value = null
  stick.value = true
  scrollDown('instant')
  nextTick(() => composer.value?.focus())
}, { immediate: true })
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div
      ref="scroller"
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      @scroll.passive="scrolled"
    >
      <div
        class="mx-auto flex min-h-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6"
        aria-live="polite"
        :aria-busy="streaming"
      >
        <!-- Começo -->
        <div
          v-if="!messages.length"
          class="my-auto py-8"
        >
          <span class="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
            <SlidersHorizontal
              class="size-5"
              aria-hidden="true"
            />
          </span>
          <h2 class="mt-4 text-2xl font-semibold tracking-tight text-balance">
            Qual música você quer tocar?
          </h2>
          <p class="mt-2 max-w-xl text-muted-foreground text-pretty">
            Diga a música, o artista e a parte, e eu monto o preset do NanoCore com o timbre da gravação. Também ajusto e explico o que está no editor. Digite <kbd class="rounded border bg-muted px-1.5 font-mono text-xs">/</kbd> para ver tudo o que sei fazer.
          </p>
          <div class="mt-6 grid gap-2 sm:grid-cols-2">
            <button
              v-for="skill in IA_SKILLS"
              :key="skill.slash"
              type="button"
              class="group rounded-lg border bg-card px-4 py-3 text-left shadow-xs outline-none transition-colors hover:border-ring/60 hover:bg-accent/40 focus-visible:ring-3 focus-visible:ring-ring/50"
              @click="start(skill)"
            >
              <span class="flex items-baseline justify-between gap-2">
                <span class="text-sm font-medium">{{ skill.title }}</span>
                <span class="font-mono text-xs text-muted-foreground group-hover:text-brand">{{ skill.slash }}</span>
              </span>
              <span class="mt-0.5 block text-sm text-muted-foreground">{{ skill.description }}</span>
            </button>
          </div>
          <p class="mt-4 text-sm text-muted-foreground">
            Exemplos:
            <template
              v-for="(example, index) in EXAMPLES"
              :key="example"
            >
              <button
                type="button"
                class="rounded-sm font-mono text-xs text-foreground underline decoration-border underline-offset-4 outline-none hover:decoration-current focus-visible:ring-3 focus-visible:ring-ring/50"
                @click="composer?.fill(example)"
              >
                {{ example }}
              </button><template v-if="index < EXAMPLES.length - 1">
                ·
              </template>
            </template>
          </p>
        </div>

        <template
          v-for="(message, index) in messages"
          :key="message.id"
        >
          <!-- Pessoa: à direita, com os anexos em cima -->
          <div
            v-if="message.role === 'user'"
            class="group/user flex flex-col items-end gap-1.5"
          >
            <span class="sr-only">Você:</span>
            <ul
              v-if="message.files.length"
              class="flex max-w-[85%] flex-wrap justify-end gap-2"
              aria-label="Anexos"
            >
              <li
                v-for="file in message.files"
                :key="file.name"
                class="flex h-9 items-center gap-2 rounded-lg border bg-card px-3 text-sm"
              >
                <FileText
                  class="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span class="max-w-44 truncate">{{ file.name }}</span>
              </li>
            </ul>
            <form
              v-if="editing === index"
              class="w-full max-w-[85%] space-y-2"
              @submit.prevent="saveEdit"
            >
              <label
                :for="`edit-${message.id}`"
                class="sr-only"
              >Editar a mensagem</label>
              <Textarea
                :id="`edit-${message.id}`"
                v-model="editText"
                :maxlength="IA_LIMITS.text"
                class="min-h-20"
                @keydown.esc="editing = null"
                @keydown.enter.exact.prevent="saveEdit"
              />
              <div class="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  @click="editing = null"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                >
                  Enviar de novo
                </Button>
              </div>
            </form>
            <template v-else>
              <p
                v-if="message.text"
                class="max-w-[85%] rounded-2xl rounded-br-md bg-brand-soft px-4 py-2.5 text-[0.9375rem] leading-relaxed break-words whitespace-pre-wrap"
              >
                {{ message.text }}
              </p>
              <div class="flex gap-0.5 opacity-0 transition-opacity group-focus-within/user:opacity-100 group-hover/user:opacity-100 max-lg:opacity-100">
                <Button
                  variant="ghost"
                  size="icon"
                  class="size-8 text-muted-foreground"
                  :aria-label="copied === message.id ? 'Copiado' : 'Copiar a mensagem'"
                  @click="copy(message)"
                >
                  <Check
                    v-if="copied === message.id"
                    aria-hidden="true"
                  />
                  <Copy
                    v-else
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  v-if="!message.files.length"
                  variant="ghost"
                  size="icon"
                  class="size-8 text-muted-foreground"
                  aria-label="Editar e enviar de novo"
                  :disabled="streaming"
                  @click="edit(index)"
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </div>
            </template>
          </div>

          <!-- IA: texto corrido, com as consultas recolhidas em cima e os timbres embaixo -->
          <div
            v-else
            class="group/bot min-w-0"
          >
            <span class="sr-only">IA:</span>
            <details
              v-if="message.steps.length"
              class="group/steps mb-2 text-sm"
            >
              <summary class="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  class="size-4 transition-transform group-open/steps:rotate-90 motion-reduce:transition-none"
                  aria-hidden="true"
                />
                {{ toolCount(message.steps) ? plural(toolCount(message.steps), 'consulta', 'consultas') : plural(message.steps.length, 'passo', 'passos') }} até a resposta
              </summary>
              <ol class="mt-1 space-y-1.5 border-l-2 pl-3 text-muted-foreground">
                <li
                  v-for="(step, number) in message.steps"
                  :key="number"
                  class="flex items-start gap-2 break-words"
                >
                  <template v-if="step.kind === 'tool'">
                    <Search
                      v-if="step.ok"
                      class="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <CircleAlert
                      v-else
                      class="mt-0.5 size-3.5 shrink-0 text-destructive"
                      aria-label="Falhou:"
                    />
                    {{ step.label }}
                  </template>
                  <span
                    v-else
                    class="italic"
                  >{{ step.text }}</span>
                </li>
              </ol>
            </details>
            <IaMarkdown
              v-if="message.text"
              :source="message.text"
            />
            <p
              v-if="message.error"
              class="mt-1 flex items-start gap-2 text-sm text-destructive"
            >
              <CircleAlert
                class="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              {{ message.error }}
            </p>
            <IaProposal
              v-for="(proposal, number) in message.proposals"
              :key="number"
              :proposal="proposal"
              :busy="streaming"
              @update="updateProposal(message, number, $event)"
            />
            <div
              v-if="message.text || index === lastIndex"
              class="mt-1 -ml-2 flex gap-0.5 opacity-0 transition-opacity group-focus-within/bot:opacity-100 group-hover/bot:opacity-100 max-lg:opacity-100"
              :class="index === lastIndex && 'opacity-100'"
            >
              <Button
                v-if="message.text"
                variant="ghost"
                size="sm"
                class="h-8 text-muted-foreground"
                @click="copy(message)"
              >
                <Check
                  v-if="copied === message.id"
                  aria-hidden="true"
                />
                <Copy
                  v-else
                  aria-hidden="true"
                />
                {{ copied === message.id ? 'Copiado' : 'Copiar' }}
              </Button>
              <Button
                v-if="canRegenerate(index)"
                variant="ghost"
                size="sm"
                class="h-8 text-muted-foreground"
                :disabled="streaming"
                @click="regenerate(index)"
              >
                <RefreshCw aria-hidden="true" />
                Gerar de novo
              </Button>
            </div>
          </div>
        </template>

        <!-- Resposta chegando -->
        <div
          v-if="live"
          class="min-w-0"
        >
          <ol
            v-if="live.steps.length"
            class="mb-2 space-y-1.5 border-l-2 pl-3 text-sm text-muted-foreground"
          >
            <li
              v-for="(step, number) in live.steps"
              :key="number"
              class="flex items-start gap-2 break-words"
            >
              <template v-if="step.kind === 'tool'">
                <LoaderCircle
                  v-if="step.status === 'running'"
                  class="mt-0.5 size-3.5 shrink-0 animate-spin text-brand motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <CircleAlert
                  v-else-if="step.status === 'error'"
                  class="mt-0.5 size-3.5 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <Check
                  v-else
                  class="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                {{ step.label }}
              </template>
              <span
                v-else
                class="italic"
              >{{ step.text }}</span>
            </li>
          </ol>
          <IaMarkdown
            v-if="live.text"
            :source="live.text"
          />
          <p
            v-else-if="!live.steps.some(step => step.kind === 'tool' && step.status === 'running')"
            class="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <LoaderCircle
              class="size-4 animate-spin text-brand motion-reduce:animate-none"
              aria-hidden="true"
            />
            Pensando… Os modelos gratuitos podem levar até um minuto.
          </p>
          <IaProposal
            v-for="(proposal, number) in live.proposals"
            :key="number"
            :proposal="proposal"
            busy
          />
        </div>
      </div>
    </div>

    <div class="mx-auto w-full max-w-3xl px-3 pb-3 sm:px-6 sm:pb-5">
      <p
        v-if="error"
        class="mb-2 flex items-start gap-2 rounded-lg bg-destructive-soft px-3 py-2 text-sm text-destructive"
        role="alert"
      >
        <CircleAlert
          class="mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        {{ error }}
      </p>
      <IaComposer
        ref="composer"
        v-model="draft"
        :streaming="streaming"
        @send="send"
        @stop="stop"
      />
      <p
        v-if="otherNotice"
        class="mt-2 px-1 text-xs text-foreground"
        role="status"
      >
        {{ otherNotice }}
      </p>
      <div class="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
        <span class="flex flex-wrap items-center gap-1">
          Prefere outra IA?
          <Button
            variant="ghost"
            size="sm"
            class="h-7 px-2 text-xs"
            @click="copyPrompt"
          >
            <Copy aria-hidden="true" />
            Copiar prompt
          </Button>
          <Button
            variant="ghost"
            size="sm"
            class="h-7 px-2 text-xs"
            @click="pasting = true"
          >
            <ClipboardPaste aria-hidden="true" />
            Colar resposta
          </Button>
        </span>
        <span>A IA pode errar. O timbre é um ponto de partida: ajuste no ouvido.</span>
      </div>
    </div>

    <Dialog v-model:open="pasting">
      <DialogContent class="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Colar a resposta de outra IA</DialogTitle>
          <DialogDescription>
            Cole a resposta inteira. O Tonebook acha os timbres em JSON, confere cada valor e mostra o cartão para enviar ao pedal, guardar ou gravar.
          </DialogDescription>
        </DialogHeader>
        <form
          class="grid gap-3"
          @submit.prevent="readPasted"
        >
          <Label
            for="ia-pasted"
            class="sr-only"
          >Resposta da outra IA</Label>
          <Textarea
            id="ia-pasted"
            v-model="pasted"
            maxlength="20000"
            class="max-h-[50dvh] min-h-40 font-mono text-xs"
            placeholder="Cole aqui a resposta, com o bloco ```json"
          />
          <div
            v-if="pasteErrors.length"
            class="rounded-lg bg-destructive-soft p-3 text-sm text-destructive"
            role="alert"
          >
            <ul class="list-disc space-y-1 pl-4 break-words whitespace-pre-wrap">
              <li
                v-for="item in pasteErrors"
                :key="item"
              >
                {{ item }}
              </li>
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              class="mt-2"
              @click="copyErrors"
            >
              <Copy aria-hidden="true" />
              Copiar os erros para a outra IA
            </Button>
          </div>
          <DialogFooter>
            <Button
              type="submit"
              :disabled="!pasted.trim() || pasteBusy"
            >
              <LoaderCircle
                v-if="pasteBusy"
                class="animate-spin"
                aria-hidden="true"
              />
              Conferir
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
