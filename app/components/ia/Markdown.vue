<!-- Resposta da IA em Markdown. O único `v-html` da tela, sempre depois do DOMPurify (`iaMarkdown`). -->
<script setup lang="ts">
const props = defineProps<{ source: string }>()
const html = computed(() => iaMarkdown(props.source))
</script>

<template>
  <!-- eslint-disable vue/no-v-html -->
  <div
    class="ia-md"
    v-html="html"
  />
</template>

<style>
@layer components {
  .ia-md {
    font-size: 0.9375rem;
    line-height: 1.65;
    overflow-wrap: break-word;
  }
  .ia-md > * + * { margin-top: 0.75em; }
  .ia-md :where(h1, h2, h3, h4) { font-weight: 600; line-height: 1.3; margin-top: 1.25em; }
  .ia-md h1 { font-size: 1.3em; }
  .ia-md h2 { font-size: 1.15em; }
  .ia-md :where(h3, h4) { font-size: 1em; }
  .ia-md :where(ul, ol) { padding-left: 1.4em; }
  .ia-md ul { list-style: disc; }
  .ia-md ol { list-style: decimal; }
  .ia-md li + li { margin-top: 0.25em; }
  .ia-md li::marker { color: var(--muted-foreground); }
  .ia-md strong { font-weight: 600; }
  .ia-md a {
    color: var(--brand);
    text-decoration: underline;
    text-decoration-color: color-mix(in oklch, var(--brand) 40%, transparent);
    border-radius: 2px;
  }
  .ia-md a:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
  .ia-md code {
    border-radius: 4px;
    background: var(--muted);
    padding: 0.1em 0.35em;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.875em;
  }
  .ia-md pre {
    overflow-x: auto;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--muted);
    padding: 0.75em 1em;
  }
  .ia-md pre code { background: none; padding: 0; }
  .ia-md blockquote { border-left: 2px solid var(--border); padding-left: 0.9em; color: var(--muted-foreground); }
  .ia-md table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; font-size: 0.875em; }
  .ia-md :where(th, td) { border: 1px solid var(--border); padding: 0.35em 0.6em; text-align: left; }
  .ia-md th { font-weight: 600; background: var(--muted); }
  .ia-md hr { border-color: var(--border); }
}
</style>
