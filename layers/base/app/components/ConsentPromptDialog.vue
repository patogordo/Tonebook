<script setup lang="ts">
// Aberto pelo `$api` quando a API responde 403 CONSENT_REQUIRED: a pessoa
// aceita a versão atual dos termos e da privacidade e a chamada é refeita.
const { open, settle } = useConsentPrompt()
const api = useApi()
const { appName } = useRuntimeConfig().public
const saving = ref(false)
const versions = useLegalVersions()

async function accept() {
  saving.value = true
  try {
    await api('/api/v1/consents', { method: 'POST', body: { documents: ['terms', 'privacy'] } })
    settle(true)
  }
  catch {
    // O `$api` já mostrou o erro.
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <AlertDialog :open="open">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Atualizamos nossos termos</AlertDialogTitle>
        <AlertDialogDescription>
          Para continuar usando o {{ appName }}, leia e aceite as versões novas dos documentos abaixo.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <ul class="space-y-2 text-sm">
        <li>
          <NuxtLink
            to="/termos"
            target="_blank"
            class="font-medium underline"
          >
            Termos de uso
          </NuxtLink>
          <span class="text-muted-foreground">, versão de {{ formatLongDate(versions.terms) }}</span>
        </li>
        <li>
          <NuxtLink
            to="/privacidade"
            target="_blank"
            class="font-medium underline"
          >
            Política de privacidade
          </NuxtLink>
          <span class="text-muted-foreground">, versão de {{ formatLongDate(versions.privacy) }}</span>
        </li>
      </ul>
      <AlertDialogFooter>
        <AlertDialogCancel
          :disabled="saving"
          @click="settle(false)"
        >
          Agora não
        </AlertDialogCancel>
        <Button
          :disabled="saving"
          @click="accept"
        >
          {{ saving ? 'Salvando…' : 'Li e aceito' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
