<script setup lang="ts">
const { known, decided, acceptAll, rejectOptional, openPreferences, preferencesOpen } = useCookieConsent()
</script>

<template>
  <div>
    <section
      v-if="known && !decided && !preferencesOpen"
      aria-labelledby="cookie-banner-title"
      class="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-3xl rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg sm:inset-x-6 sm:bottom-6 sm:p-5"
    >
      <h2
        id="cookie-banner-title"
        class="text-sm font-semibold"
      >
        Sua privacidade
      </h2>
      <p class="mt-1.5 text-sm text-muted-foreground">
        Usamos cookies necessários para o site funcionar e, se você permitir, o Microsoft Clarity para
        entender como as pessoas usam as páginas. Você pode mudar isso quando quiser.
        <NuxtLink
          to="/cookies"
          class="font-medium text-foreground underline"
        >
          Política de cookies
        </NuxtLink>
      </p>
      <div class="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Button
          variant="ghost"
          size="sm"
          class="sm:mr-auto"
          @click="openPreferences"
        >
          Personalizar
        </Button>
        <Button
          variant="outline"
          size="sm"
          @click="rejectOptional"
        >
          Só os necessários
        </Button>
        <Button
          variant="outline"
          size="sm"
          @click="acceptAll"
        >
          Aceitar todos
        </Button>
      </div>
    </section>
    <CookiePreferencesDialog />
  </div>
</template>
