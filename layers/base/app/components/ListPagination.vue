<!-- Anterior/próxima para listas da API (`Paginated<T>`). `v-model:page` com a página atual. -->
<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps<{ pagination: Paginated<unknown>['pagination'] | null | undefined, pending?: boolean }>()
const page = defineModel<number>('page', { required: true })
const total = computed(() => props.pagination?.total_pages ?? 1)
</script>

<template>
  <nav
    v-if="pagination && total > 1"
    aria-label="Paginação"
    class="flex items-center justify-between gap-4 text-sm"
  >
    <p class="text-muted-foreground tabular-nums">
      Página {{ pagination.current_page }} de {{ total }} · {{ pagination.total_items }} {{ pagination.total_items === 1 ? 'item' : 'itens' }}
    </p>
    <div class="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        :disabled="pending || page <= 1"
        @click="page -= 1"
      >
        <ChevronLeft /> Anterior
      </Button>
      <Button
        variant="outline"
        size="sm"
        :disabled="pending || page >= total"
        @click="page += 1"
      >
        Próxima <ChevronRight />
      </Button>
    </div>
  </nav>
</template>
