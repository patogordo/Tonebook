<script setup lang="ts">
import { COOKIE_CATEGORY_LABELS } from '#shared/legal'

// Mudou a lista? Atualize a tabela e suba LEGAL_VERSIONS.cookies (o banner volta para todos).
const { appName, appSlug, legal } = useRuntimeConfig().public
const { choice, openPreferences } = useCookieConsent()

const own = [
  { name: `${appSlug}.session_token`, purpose: 'Mantém você conectado depois de entrar.', duration: '7 dias' },
  { name: `${appSlug}.session_data`, purpose: 'Cópia assinada da sessão, para responder mais rápido.', duration: '5 minutos' },
  { name: `${appSlug}.two_factor`, purpose: 'Guarda a etapa do login em duas etapas enquanto você digita o código.', duration: '10 minutos' },
  { name: `${appSlug}.trust_device`, purpose: 'Lembra que você pediu para confiar neste aparelho e não pedir o código de novo.', duration: '30 dias' },
  { name: `${appSlug}.state`, purpose: 'Protege o login com Google ou GitHub contra falsificação.', duration: 'Alguns minutos' },
  { name: `${appSlug}_consent`, purpose: 'Guarda a sua escolha sobre cookies.', duration: '1 ano' },
]

const clarity = [
  { name: '_clck', purpose: 'Identificador do Clarity para juntar as visitas do mesmo navegador.', duration: '1 ano' },
  { name: '_clsk', purpose: 'Junta as páginas vistas na mesma sessão.', duration: '1 dia' },
  { name: 'CLID', purpose: 'Identifica o navegador entre sites que usam o Clarity.', duration: '1 ano' },
  { name: 'MUID', purpose: 'Identificador usado pelos serviços da Microsoft.', duration: '1 ano' },
  { name: 'ANONCHK, SM, MR', purpose: 'Controles internos da Microsoft para a coleta.', duration: 'Da sessão a 7 dias' },
]

const choiceLabel = computed(() => {
  if (!choice.value) return 'Você ainda não escolheu.'
  const kinds = choice.value.analytics ? 'necessários e análise de uso' : 'só os necessários'
  return `Você permitiu ${kinds} em ${formatDateTime(choice.value.decided_at)}.`
})
</script>

<template>
  <LegalPage
    title="Política de cookies"
    document="cookies"
    :summary="`Quais cookies e dados locais o ${appName} usa, para quê, por quanto tempo e como mudar a sua escolha.`"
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
      Cookies são pequenos arquivos que o site guarda no seu navegador. Alguns são indispensáveis, como o que mantém você
      conectado. Outros são opcionais e só funcionam se você permitir. Também guardamos alguns dados no armazenamento local do
      navegador, que funciona de forma parecida e aparece no fim desta página.
    </p>

    <h2 id="necessarios">
      2. {{ COOKIE_CATEGORY_LABELS.necessary.name }}
    </h2>
    <p>
      {{ COOKIE_CATEGORY_LABELS.necessary.description }} Usamos estes cookies com base no legítimo interesse e na execução do
      contrato, por isso eles não dependem do seu consentimento.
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
            v-for="cookie in own"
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
      Em produção, os cookies de sessão levam o prefixo <code>__Secure-</code> no nome e só trafegam por conexão
      criptografada.
    </p>

    <h2 id="analise">
      3. {{ COOKIE_CATEGORY_LABELS.analytics.name }} (opcional)
    </h2>
    <p>
      Só com o seu consentimento carregamos o Microsoft Clarity, que registra cliques, rolagem e gravações da navegação para
      entendermos onde as telas confundem. O texto digitado nos campos é mascarado antes de sair do seu navegador. Os dados
      ficam com a Microsoft, que atua como nossa operadora, e podem ser guardados fora do Brasil.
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
    <ul>
      <li>O Sentry recebe relatórios de erro técnico para corrigirmos falhas. Não grava cookies e os relatórios saem sem nome, e-mail, senha ou IP.</li>
      <li>O Cloudflare Turnstile confere se quem entra ou se cadastra é uma pessoa. Analisa sinais técnicos do navegador naquele momento e não é usado para publicidade.</li>
    </ul>

    <h2 id="armazenamento-local">
      5. Armazenamento local do navegador
    </h2>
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
            <td><code>{{ appSlug }}_device_id</code></td>
            <td>Código aleatório deste aparelho, usado para avisar você quando a conta for acessada de um aparelho novo e para registrar de onde veio cada ação.</td>
            <td>Até você limpar os dados do site</td>
          </tr>
          <tr>
            <td><code>theme</code></td>
            <td>Lembra se você prefere o tema claro, o escuro ou o do sistema.</td>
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
      apagar ou bloquear cookies nas configurações do navegador; se bloquear os necessários, não será possível entrar na conta.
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
