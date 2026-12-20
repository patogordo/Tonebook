<script setup lang="ts">
const { appName } = useRuntimeConfig().public

useHead({
  titleTemplate: title => (title ? `${title} · ${appName}` : appName),
})
</script>

<template>
  <a
    href="#conteudo"
    class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-md focus:ring-2 focus:ring-ring"
  >Pular para o conteúdo</a>
  <NuxtLoadingIndicator
    color="var(--brand)"
    :height="2"
  />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster
    position="top-center"
    close-button
  />
  <CookieBanner />
  <ConsentPromptDialog />
  <RateLimitScreen />
</template>
