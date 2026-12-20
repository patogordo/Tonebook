<!-- Moldura dos documentos legais: título, versão e o texto com tipografia de leitura. -->
<script setup lang="ts">
import { LEGAL_VERSIONS, type LegalDocument } from '#shared/legal'

const props = defineProps<{ title: string, document: LegalDocument, summary?: string }>()
useSeoMeta({ title: props.title, description: props.summary })
</script>

<template>
  <article class="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
    <header class="border-b pb-8">
      <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">
        {{ title }}
      </h1>
      <p class="mt-3 text-sm text-muted-foreground">
        Versão de <time :datetime="LEGAL_VERSIONS[document]">{{ formatLongDate(LEGAL_VERSIONS[document]) }}</time>
      </p>
      <p
        v-if="summary"
        class="mt-5 text-base text-foreground/85"
      >
        {{ summary }}
      </p>
    </header>
    <div class="legal mt-8">
      <slot />
    </div>
  </article>
</template>

<style scoped>
.legal {
  max-width: 68ch;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: color-mix(in oklch, var(--foreground) 88%, transparent);
}
.legal :deep(h2) {
  margin-top: 2.75rem;
  margin-bottom: 0.75rem;
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: -0.01em;
  color: var(--foreground);
}
.legal :deep(h3) {
  margin-top: 1.75rem;
  margin-bottom: 0.5rem;
  font-size: 1rem;
  font-weight: 600;
  color: var(--foreground);
}
.legal :deep(p),
.legal :deep(ul),
.legal :deep(ol),
.legal :deep(.table-wrap) {
  margin-top: 0.875rem;
}
.legal :deep(ul) {
  list-style: disc;
  padding-left: 1.25rem;
}
.legal :deep(ol) {
  list-style: decimal;
  padding-left: 1.25rem;
}
.legal :deep(li + li) {
  margin-top: 0.375rem;
}
.legal :deep(li::marker) {
  color: var(--muted-foreground);
}
.legal :deep(strong) {
  font-weight: 600;
  color: var(--foreground);
}
.legal :deep(a) {
  color: var(--foreground);
  text-decoration: underline;
  text-decoration-color: color-mix(in oklch, var(--brand) 60%, transparent);
}
.legal :deep(a:hover) {
  text-decoration-color: var(--brand);
}
.legal :deep(.table-wrap) {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--radius);
}
.legal :deep(table) {
  width: 100%;
  min-width: 36rem;
  border-collapse: collapse;
  font-size: 0.875rem;
  line-height: 1.5;
}
.legal :deep(th),
.legal :deep(td) {
  padding: 0.625rem 0.875rem;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid var(--border);
}
.legal :deep(tr:last-child td) {
  border-bottom: 0;
}
.legal :deep(th) {
  background: var(--muted);
  font-weight: 600;
  color: var(--foreground);
}
.legal :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.8125rem;
}
</style>
