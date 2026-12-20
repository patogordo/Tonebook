<!-- Cabeçalho do app: logo, as duas telas (editor e IA), estado da conexão com o pedal e o tema. -->
<script setup lang="ts">
const links = [
  { to: '/', label: 'Editor' },
  { to: '/ia', label: 'IA' },
]
const { state } = useNanocore()
</script>

<template>
  <header class="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
    <div class="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
      <AppLogo />
      <nav
        aria-label="Telas"
        class="ml-2"
      >
        <ul class="flex items-center gap-1 text-sm">
          <li
            v-for="link in links"
            :key="link.to"
          >
            <NuxtLink
              :to="link.to"
              class="inline-flex h-9 items-center rounded-md px-3 text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground"
            >
              {{ link.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>
      <div class="ml-auto flex items-center gap-2">
        <span
          class="inline-flex items-center gap-2 px-1 text-xs text-muted-foreground"
          role="status"
        >
          <span
            class="size-2 rounded-full"
            :class="state.connection.connected ? 'bg-(--ok)' : 'bg-muted-foreground/40'"
            aria-hidden="true"
          />
          <span class="sr-only sm:not-sr-only">{{ state.connection.connected ? (state.connection.transportKind === 'simulator' ? 'Simulador' : 'Pedal conectado') : 'Desconectado' }}</span>
        </span>
        <ThemeToggle />
      </div>
    </div>
  </header>
</template>
