<!-- Substitui a política de cookies da camada (que lista os cookies de sessão do login): este site
     guarda a escolha de cookies e, com permissão, os cookies do Clarity; o resto fica no armazenamento local.
     Mudou a lista? Atualize a tabela e suba LEGAL_VERSIONS.cookies em shared/legal.ts (no fullstack). -->
<script setup lang="ts">
import { COOKIE_CATEGORY_LABELS } from '#shared/legal'

const { appName, appSlug, legal } = useRuntimeConfig().public
const { choice, openPreferences } = useCookieConsent()

const clarity = [
  { name: '_clck', purpose: 'Identificador do Clarity para juntar as visitas do mesmo navegador.', duration: '1 ano' },
  { name: '_clsk', purpose: 'Junta as páginas vistas na mesma sessão.', duration: '1 dia' },
  { name: 'CLID', purpose: 'Identifica o navegador entre sites que usam o Clarity.', duration: '1 ano' },
  { name: 'MUID', purpose: 'Identificador usado pelos serviços da Microsoft.', duration: '1 ano' },
  { name: 'ANONCHK, SM, MR', purpose: 'Controles internos da Microsoft para a coleta.', duration: 'Da sessão a 7 dias' },
]

const local = [
  { name: 'theme', purpose: 'Lembra se você prefere o tema claro, o escuro ou o do sistema.' },
  { name: 'tonebook.presets.v1', purpose: 'Os presets que você guarda no editor, inclusive os backups feitos antes de gravar no pedal.' },
  { name: 'tonebook.songs.v1', purpose: 'As músicas que você guarda a partir da IA.' },
  { name: 'tonebook.ia.v1', purpose: 'As conversas com a IA (texto, propostas e só o nome dos anexos).' },
  { name: 'tonebook.device-preset-names.v1, tonebook.device-reference.v1', purpose: 'Os nomes dos presets do seu pedal e os dados de referência dele, para não ler tudo de novo a cada visita.' },
  { name: 'tonebook.target-slot.v1, tonebook.connection-collapsed, tonebook.preset-grid-open', purpose: 'O preset de destino ao salvar e como você deixou os painéis.' },
]

const choiceLabel = computed(() => {
  if (!choice.value) return 'Você ainda não escolheu.'
  const kinds = choice.value.analytics ? 'o necessário e a análise de uso' : 'só o necessário'
  return `Você permitiu ${kinds} em ${formatDateTime(choice.value.decided_at)}.`
})
</script>

<template>
  <LegalPage
    title="Política de cookies"
    document="cookies"
    :summary="`Quais cookies e dados locais o site do ${appName} usa, para quê, por quanto tempo e como mudar a sua escolha.`"
  >
    <div class="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm">
        <ClientOnly fallback="Carregando a sua escolha…">
          {{ choiceLabel }}
        </ClientOnly>
      </p>
      <Button
        variant="outline"
        size="sm"
        class="shrink-0"
        @click="openPreferences"
      >
        Mudar preferências de cookies
      </Button>
    </div>

    <h2 id="o-que-sao">
      1. O que são cookies
    </h2>
    <p>
      Cookies são pequenos arquivos que o site guarda no seu navegador. Alguns são necessários; outros são opcionais e só
      funcionam se você permitir. O editor também guarda dados no armazenamento local do navegador, que funciona de forma
      parecida e aparece no fim desta página.
    </p>

    <h2 id="necessarios">
      2. Necessários
    </h2>
    <p>
      Este site não tem login, então o único cookie necessário é o que guarda a sua escolha. Ele não depende de
      consentimento, porque sem ele o aviso apareceria em toda visita.
    </p>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Nome
            </th>
            <th scope="col">
              Para que serve
            </th>
            <th scope="col">
              Duração
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>{{ appSlug }}_consent</code></td>
            <td>Guarda a sua escolha sobre cookies.</td>
            <td>1 ano</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 id="analise">
      3. {{ COOKIE_CATEGORY_LABELS.analytics.name }} (opcional)
    </h2>
    <p>
      Só com o seu consentimento carregamos o Microsoft Clarity, que registra cliques, rolagem e gravações da navegação para
      entendermos onde as páginas confundem. O texto digitado nos campos é mascarado antes de sair do seu navegador. Os
      dados ficam com a Microsoft, que atua como nossa operadora, e podem ser guardados fora do Brasil.
    </p>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Nome
            </th>
            <th scope="col">
              Para que serve
            </th>
            <th scope="col">
              Duração
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="cookie in clarity"
            :key="cookie.name"
          >
            <td><code>{{ cookie.name }}</code></td>
            <td>{{ cookie.purpose }}</td>
            <td>{{ cookie.duration }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Se você retirar o consentimento, o Clarity para de coletar e apaga os cookies dele no seu navegador.
    </p>

    <h2 id="outros">
      4. Outros serviços sem cookies de rastreamento
    </h2>
    <p>
      O Sentry recebe relatórios de erro técnico para corrigirmos falhas. Não grava cookies e os relatórios saem sem nome,
      e-mail ou IP.
    </p>

    <h2 id="armazenamento-local">
      5. Armazenamento local do navegador
    </h2>
    <p>
      Esses dados ficam só no seu navegador: não vão para o nosso servidor, a não ser o que você mandar à IA numa conversa.
    </p>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Nome
            </th>
            <th scope="col">
              Para que serve
            </th>
            <th scope="col">
              Duração
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in local"
            :key="item.name"
          >
            <td><code>{{ item.name }}</code></td>
            <td>{{ item.purpose }}</td>
            <td>Até você limpar os dados do site</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 id="como-mudar">
      6. Como mudar a sua escolha
    </h2>
    <p>
      Use o botão no topo desta página ou o link "Preferências de cookies" no rodapé de qualquer página. Você também pode
      apagar ou bloquear cookies nas configurações do navegador.
    </p>

    <h2 id="contato">
      7. Contato
    </h2>
    <p>
      Dúvidas sobre cookies ou privacidade? Escreva para
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>. Os detalhes sobre o tratamento dos seus dados
      estão na <NuxtLink to="/privacidade">política de privacidade</NuxtLink>.
    </p>
  </LegalPage>
</template>
