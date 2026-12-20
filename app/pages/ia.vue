<!--
  A IA que monta o preset. As conversas ficam neste navegador (localStorage); a rota /api/ia/chat não guarda nada.
  Usa o mesmo estado do editor (useNanocore): o timbre da tela vai junto de cada pergunta e as propostas voltam
  para o pedal pelos botões do cartão.
-->
<script setup lang="ts">
import { MessagesSquare, Plus, SlidersHorizontal } from 'lucide-vue-next'

useSeoMeta({
  title: 'IA que monta o preset',
  description: 'Diga a música e a parte, e a IA monta o preset do LIVTRA NanoCore com o timbre da gravação. Também ajusta e explica o timbre do editor.',
})

// Mesmo pedal do editor: a conexão começa uma vez por aba (Web MIDI se houver, senão o simulador).
onMounted(() => useNanocore().start())

const conversations = ref<IaConversation[]>([])
const current = ref<string | null>(null)
const storageError = ref(false)
onMounted(() => (conversations.value = loadConversations()))

const selected = computed(() => conversations.value.find(conversation => conversation.id === current.value) ?? null)
const title = computed(() => selected.value?.title ?? 'Nova conversa')
const listOpen = ref(false)

function persist() {
  storageError.value = !saveConversations(conversations.value)
}

/** A conversa mudou (mensagem nova, resposta, timbre aplicado): sobe para o topo e grava. */
function saved(conversation: IaConversation) {
  conversations.value = [conversation, ...conversations.value.filter(item => item.id !== conversation.id)]
  current.value = conversation.id
  persist()
}

function open(id: string | null) {
  current.value = id
  listOpen.value = false
}

// --- Renomear ---
const renaming = ref<IaConversation | null>(null)
const newTitle = ref('')
function askRename(conversation: IaConversation) {
  renaming.value = conversation
  newTitle.value = conversation.title
}
function rename() {
  const target = renaming.value
  const value = newTitle.value.trim()
  if (!target || !value) return
  conversations.value = conversations.value.map(item => (item.id === target.id ? { ...item, title: value.slice(0, 80) } : item))
  persist()
  renaming.value = null
}

// --- Apagar ---
const removing = ref<IaConversation | null>(null)
function remove() {
  const target = removing.value
  if (!target) return
  conversations.value = conversations.value.filter(item => item.id !== target.id)
  persist()
  if (current.value === target.id) current.value = null
  removing.value = null
}
</script>

<template>
  <div class="mx-auto grid h-[calc(100dvh-3.5rem)] min-h-0 max-w-7xl lg:grid-cols-[17rem_minmax(0,1fr)]">
    <aside class="hidden min-h-0 flex-col border-r lg:flex">
      <div class="flex h-16 items-center justify-between gap-2 px-4">
        <p class="flex items-center gap-2 font-semibold">
          <SlidersHorizontal
            class="size-4 text-brand"
            aria-hidden="true"
          />
          IA do Tonebook
        </p>
        <Button
          size="sm"
          variant="outline"
          @click="open(null)"
        >
          <Plus aria-hidden="true" /> Nova
        </Button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        <IaConversations
          :conversations="conversations"
          :current="current"
          @select="open"
          @rename="askRename"
          @remove="removing = $event"
        />
      </div>
    </aside>

    <section
      class="flex min-h-0 min-w-0 flex-col"
      aria-label="Conversa"
    >
      <header class="flex h-12 shrink-0 items-center gap-1 border-b px-2 lg:h-16 lg:px-6">
        <Sheet v-model:open="listOpen">
          <SheetTrigger as-child>
            <Button
              variant="ghost"
              size="icon"
              class="lg:hidden"
              aria-label="Ver as conversas"
            >
              <MessagesSquare aria-hidden="true" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            class="w-80 gap-0 p-0"
          >
            <SheetHeader class="border-b px-4 py-3">
              <SheetTitle>Conversas</SheetTitle>
              <SheetDescription class="sr-only">
                Suas conversas com a IA, guardadas neste navegador.
              </SheetDescription>
            </SheetHeader>
            <div class="min-h-0 flex-1 overflow-y-auto p-2">
              <IaConversations
                :conversations="conversations"
                :current="current"
                @select="open"
                @rename="askRename"
                @remove="removing = $event"
              />
            </div>
          </SheetContent>
        </Sheet>
        <h1 class="min-w-0 flex-1 truncate px-1 text-sm font-medium lg:text-base">
          {{ title }}
        </h1>
        <Button
          variant="ghost"
          size="icon"
          class="lg:hidden"
          aria-label="Nova conversa"
          @click="open(null)"
        >
          <Plus aria-hidden="true" />
        </Button>
      </header>
      <p
        v-if="storageError"
        class="border-b bg-warning-soft px-4 py-2 text-sm sm:px-6"
        role="status"
      >
        O navegador não deixou guardar a conversa. Ela continua aqui até você fechar a aba.
      </p>
      <IaChat
        class="min-h-0 flex-1"
        :conversation="selected"
        @save="saved"
      />
    </section>

    <Dialog
      :open="!!renaming"
      @update:open="value => !value && (renaming = null)"
    >
      <DialogContent class="sm:max-w-md">
        <form
          class="grid gap-4"
          @submit.prevent="rename"
        >
          <DialogHeader>
            <DialogTitle>Renomear a conversa</DialogTitle>
            <DialogDescription class="sr-only">
              Escolha um nome para achar a conversa depois.
            </DialogDescription>
          </DialogHeader>
          <div class="grid gap-2">
            <Label for="ia-title">Nome</Label>
            <Input
              id="ia-title"
              v-model="newTitle"
              maxlength="80"
              autocomplete="off"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              @click="renaming = null"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              :disabled="!newTitle.trim()"
            >
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <AlertDialog
      :open="!!removing"
      @update:open="value => !value && (removing = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Apagar esta conversa?</AlertDialogTitle>
          <AlertDialogDescription>
            "{{ removing?.title }}" some deste navegador. O que você guardou nas músicas ou gravou no pedal continua lá.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button
            variant="destructive"
            @click="remove"
          >
            Apagar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
