<!-- As conversas guardadas neste navegador: na barra lateral da página e na gaveta do celular. -->
<script setup lang="ts">
import { Ellipsis, Pencil, Trash2 } from 'lucide-vue-next'

defineProps<{ conversations: IaConversation[], current: string | null }>()
const emit = defineEmits<{ select: [id: string], rename: [conversation: IaConversation], remove: [conversation: IaConversation] }>()
</script>

<template>
  <p
    v-if="!conversations.length"
    class="px-3 text-sm text-muted-foreground"
  >
    As conversas ficam aqui, só neste navegador. Dá para renomear ou apagar qualquer uma.
  </p>
  <ul
    v-else
    class="space-y-0.5"
    aria-label="Conversas com a IA"
  >
    <li
      v-for="conversation in conversations"
      :key="conversation.id"
      class="group/item relative"
    >
      <button
        type="button"
        :aria-current="conversation.id === current ? 'page' : undefined"
        class="block w-full rounded-md py-2 pr-10 pl-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=page]:bg-accent"
        @click="emit('select', conversation.id)"
      >
        <span class="block truncate text-sm font-medium">{{ conversation.title }}</span>
        <span class="block text-xs text-muted-foreground">{{ formatRelative(conversation.updatedAt) }}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="ghost"
            size="icon"
            class="absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground opacity-0 group-focus-within/item:opacity-100 group-hover/item:opacity-100 data-[state=open]:opacity-100 max-lg:opacity-100"
            :aria-label="`Opções da conversa ${conversation.title}`"
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem @select="emit('rename', conversation)">
            <Pencil aria-hidden="true" /> Renomear
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            @select="emit('remove', conversation)"
          >
            <Trash2 aria-hidden="true" /> Apagar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  </ul>
</template>
