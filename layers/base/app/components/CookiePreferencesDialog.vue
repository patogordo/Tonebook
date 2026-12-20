<script setup lang="ts">
import { COOKIE_CATEGORIES, COOKIE_CATEGORY_LABELS, type CookieCategory } from '#shared/legal'

const { choice, save, acceptAll, preferencesOpen } = useCookieConsent()
const draft = reactive<Record<CookieCategory, boolean>>(Object.fromEntries(COOKIE_CATEGORIES.map(category => [category, true])) as Record<CookieCategory, boolean>)

watch(preferencesOpen, (open) => {
  if (!open) return
  for (const category of COOKIE_CATEGORIES) draft[category] = category === 'necessary' || Boolean(choice.value?.[category])
})
</script>

<template>
  <Dialog v-model:open="preferencesOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Preferências de cookies</DialogTitle>
        <DialogDescription>
          Escolha o que podemos usar. Os necessários ficam sempre ligados porque o site não funciona sem eles.
        </DialogDescription>
      </DialogHeader>

      <ul class="divide-y rounded-lg border">
        <li
          v-for="category in COOKIE_CATEGORIES"
          :key="category"
          class="flex items-start gap-4 p-4"
        >
          <div class="flex-1 space-y-1">
            <Label
              :for="`cookie-${category}`"
              class="text-sm font-medium"
            >
              {{ COOKIE_CATEGORY_LABELS[category].name }}
            </Label>
            <p
              :id="`cookie-${category}-description`"
              class="text-sm text-muted-foreground"
            >
              {{ COOKIE_CATEGORY_LABELS[category].description }}
            </p>
          </div>
          <Switch
            :id="`cookie-${category}`"
            v-model="draft[category]"
            :disabled="category === 'necessary'"
            :aria-describedby="`cookie-${category}-description`"
            class="mt-0.5"
          />
        </li>
      </ul>

      <p class="text-xs text-muted-foreground">
        Detalhes de cada cookie na
        <NuxtLink
          to="/cookies"
          class="underline"
          @click="preferencesOpen = false"
        >política de cookies</NuxtLink>.
      </p>

      <DialogFooter class="gap-2">
        <Button
          variant="outline"
          @click="acceptAll"
        >
          Aceitar todos
        </Button>
        <Button @click="save(draft)">
          Salvar escolha
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
