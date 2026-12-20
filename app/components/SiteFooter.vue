<!-- Rodapé: páginas legais, preferências de cookies e os créditos do editor da Livtra (MIT). -->
<script setup lang="ts">
const { openPreferences } = useCookieConsent()
const legal = [
  { to: '/privacidade', label: 'Privacidade' },
  { to: '/termos', label: 'Termos de uso' },
  { to: '/cookies', label: 'Cookies' },
]
</script>

<template>
  <footer class="border-t bg-sidebar py-6 text-sm text-muted-foreground">
    <div class="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p>
        Editor baseado no
        <a
          href="https://github.com/lucanenni/livtra-nanocore-editor"
          class="underline underline-offset-4 hover:text-foreground"
          target="_blank"
          rel="noopener"
        >livtra-nanocore-editor</a>
        (MIT). Projeto independente, sem ligação com a LIVTRA.
      </p>
      <ul class="flex flex-wrap items-center gap-x-4 gap-y-1">
        <li
          v-for="link in legal"
          :key="link.to"
        >
          <NuxtLink
            :to="link.to"
            class="hover:text-foreground"
          >
            {{ link.label }}
          </NuxtLink>
        </li>
        <li>
          <button
            type="button"
            class="hover:text-foreground"
            @click="openPreferences()"
          >
            Preferências de cookies
          </button>
        </li>
      </ul>
    </div>
  </footer>
</template>
