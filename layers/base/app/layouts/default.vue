<!-- Layout público: cabeçalho, conteúdo e rodapé com os links legais. -->
<template>
  <div class="flex min-h-dvh flex-col">
    <SiteHeader />
    <main
      id="conteudo"
      class="flex-1"
      tabindex="-1"
    >
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
