<script setup lang="ts">
const config = useRuntimeConfig().public
const { openPreferences } = useCookieConsent()
const year = new Date().getFullYear()

const links = [
  { to: '/privacidade', label: 'Privacidade' },
  { to: '/termos', label: 'Termos de uso' },
  { to: '/cookies', label: 'Cookies' },
]
</script>

<template>
  <footer class="border-t bg-sidebar">
    <div class="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto]">
      <div class="space-y-3">
        <AppLogo />
        <p class="max-w-sm text-sm text-muted-foreground">
          {{ config.legal.companyName }}<template v-if="config.legal.companyDocument">
            · CNPJ {{ config.legal.companyDocument }}
          </template>
          <template v-if="config.legal.address">
            <br>{{ config.legal.address }}
          </template>
        </p>
      </div>
      <nav aria-label="Rodapé">
        <ul class="grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">
          <li
            v-for="link in links"
            :key="link.to"
          >
            <NuxtLink
              :to="link.to"
              class="text-muted-foreground transition-colors hover:text-foreground hover:underline"
            >
              {{ link.label }}
            </NuxtLink>
          </li>
          <li>
            <button
              type="button"
              class="text-muted-foreground transition-colors hover:text-foreground hover:underline"
              @click="openPreferences"
            >
              Preferências de cookies
            </button>
          </li>
        </ul>
      </nav>
    </div>
    <div class="border-t">
      <p class="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground sm:px-6">
        © {{ year }} {{ config.legal.companyName.replace(/\.$/, '') }}. Todos os direitos reservados.
      </p>
    </div>
  </footer>
</template>
