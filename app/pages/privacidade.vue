<!-- Substitui a política da camada (que descreve contas e login): este site não tem conta; o que sai do navegador é a conversa com a IA.
     Revise com o jurídico antes de publicar. Mudou o texto? Suba LEGAL_VERSIONS.privacy em shared/legal.ts (no fullstack). -->
<script setup lang="ts">
const { appName, siteUrl, legal } = useRuntimeConfig().public
// Montado aqui: no template, a quebra de linha antes da vírgula vira espaço.
const companyDetails = [
  legal.companyDocument && `, inscrita no CNPJ sob o nº ${legal.companyDocument}`,
  legal.address && `, com sede em ${legal.address}`,
].filter(Boolean).join('')
</script>

<template>
  <LegalPage
    title="Política de privacidade"
    document="privacy"
    :summary="`Como o ${appName} trata os seus dados pessoais, por que, por quanto tempo e como você exerce os direitos da Lei Geral de Proteção de Dados (Lei 13.709/2018).`"
  >
    <h2 id="quem-somos">
      1. Quem cuida dos seus dados
    </h2>
    <p>
      O controlador dos dados é a <strong>{{ legal.companyName }}</strong>{{ companyDetails }}, responsável por este site
      ({{ siteUrl }}).
    </p>
    <p>
      O encarregado pelo tratamento de dados pessoais<template v-if="legal.dpoName">
        é {{ legal.dpoName }} e
      </template> atende pelo e-mail
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>.
    </p>

    <h2 id="dados">
      2. Quais dados tratamos e por quê
    </h2>
    <p>
      Este site não tem cadastro nem login. O editor conversa com o pedal direto do seu navegador, pelo cabo USB ou pelo
      Bluetooth: nada disso passa pelo nosso servidor. Presets, músicas, conversas e gravações ficam no seu navegador.
      Tratamos só o que aparece na tabela, com a finalidade e a base legal da LGPD (art. 7º) de cada grupo.
    </p>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">
              Dados
            </th>
            <th scope="col">
              Para que usamos
            </th>
            <th scope="col">
              Base legal
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>O que você escreve e anexa numa conversa com a IA, junto do timbre que está no editor e do nome do preset ativo</td>
            <td>Montar ou ajustar o timbre que você pediu. Passa pelo nosso servidor só para chegar ao modelo de IA e não é guardado nele</td>
            <td>Execução do serviço que você pediu (art. 7º, V)</td>
          </tr>
          <tr>
            <td>A resposta de outra IA que você cola no Tonebook (depois de usar "Copiar prompt")</td>
            <td>Achar e conferir os timbres dela. Passa pelo nosso servidor só para a conferência, não vai a nenhum modelo de IA e não é guardada</td>
            <td>Execução do serviço que você pediu (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Endereço IP, navegador, página pedida, data e hora, nos registros do servidor que hospeda o site; o IP também fica até 10 minutos na memória do servidor para limitar o número de perguntas à IA</td>
            <td>Manter o site no ar, evitar abuso da IA e cumprir a guarda de registros de acesso</td>
            <td>Obrigação legal (art. 7º, II, e art. 15 do Marco Civil da Internet) e legítimo interesse (art. 7º, IX)</td>
          </tr>
          <tr>
            <td>A sua escolha sobre cookies, guardada no seu navegador</td>
            <td>Respeitar essa escolha nas próximas visitas</td>
            <td>Obrigação legal (art. 8º, § 2º)</td>
          </tr>
          <tr>
            <td>Cliques, rolagem e gravações de navegação com os campos mascarados (Microsoft Clarity)</td>
            <td>Entender onde as pessoas travam e melhorar as páginas</td>
            <td>Consentimento (art. 7º, I), que você dá ou recusa no aviso de cookies</td>
          </tr>
          <tr>
            <td>Relatórios técnicos de erro, sem nome, e-mail ou IP (Sentry)</td>
            <td>Descobrir e corrigir falhas do site</td>
            <td>Legítimo interesse (art. 7º, IX)</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Não vendemos dados pessoais e não usamos os seus dados para publicidade. A IA não precisa de nenhum dado pessoal:
      não escreva nem anexe dados seus ou de outras pessoas, e nada de dados sensíveis (art. 5º, II).
    </p>

    <h2 id="compartilhamento">
      3. Com quem compartilhamos
    </h2>
    <p>
      Alguns fornecedores tratam dados em nosso nome, como operadores, seguindo as nossas instruções:
    </p>
    <ul>
      <li>o provedor que hospeda o site (por exemplo, a Vercel);</li>
      <li>
        o gateway de IA da Kilo Code e o provedor do modelo escolhido por ele, que recebem a conversa para gerar a resposta.
        Os modelos gratuitos podem guardar o que recebem e usar para melhorar os próprios modelos, conforme as regras de cada
        provedor: por isso, não mande dados pessoais à IA;
      </li>
      <li>a Microsoft, pelo Clarity, só se você permitir a análise de uso;</li>
      <li>o Sentry, que recebe os relatórios de erro já sem dados pessoais.</li>
    </ul>
    <p>
      Também podemos fornecer dados a autoridades públicas quando a lei ou uma ordem judicial exigir, e só o que for pedido.
    </p>

    <h2 id="internacional">
      4. Transferência para fora do Brasil
    </h2>
    <p>
      Esses fornecedores guardam ou processam dados fora do Brasil, principalmente nos Estados Unidos e na União Europeia.
      Essas transferências seguem o art. 33 da LGPD e usam as cláusulas contratuais padrão aprovadas pela ANPD (Resolução
      CD/ANPD nº 19/2024) ou garantias equivalentes oferecidas pelos fornecedores.
    </p>

    <h2 id="retencao">
      5. Por quanto tempo guardamos
    </h2>
    <ul>
      <li><strong>Conversas com a IA</strong>: no nosso servidor, só durante a resposta. No seu navegador, até você apagar a conversa. No fornecedor da IA, pelo prazo das regras dele.</li>
      <li><strong>Registros de acesso</strong> por 6 meses, como exige o Marco Civil da Internet.</li>
      <li><strong>Presets, músicas e preferências</strong> no seu navegador, até você apagar ou limpar os dados do site.</li>
      <li><strong>Escolha de cookies</strong> por 1 ano no seu navegador, ou até você mudá-la.</li>
      <li><strong>Dados da análise de uso</strong> pelo prazo definido pela Microsoft para o Clarity. Se você retirar o consentimento, a coleta para na hora.</li>
    </ul>

    <h2 id="direitos">
      6. Seus direitos
    </h2>
    <p>
      O art. 18 da LGPD garante a você, a qualquer momento e sem custo: confirmação de que tratamos seus dados e acesso a
      eles; correção; anonimização, bloqueio ou eliminação do que for desnecessário; portabilidade; eliminação do que foi
      tratado com o seu consentimento; informação sobre com quem compartilhamos; revogação do consentimento e oposição a um
      tratamento que você considere irregular.
    </p>
    <p>
      Para exercer qualquer um deles, escreva para <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>.
      O que está só no seu navegador você mesmo apaga, nas conversas, nos presets ou limpando os dados do site. Podemos
      pedir uma confirmação de identidade antes de atender e respondemos em até 15 dias. Você também pode reclamar à
      Autoridade Nacional de Proteção de Dados (ANPD).
    </p>

    <h2 id="seguranca">
      7. Como protegemos os dados
    </h2>
    <p>
      Todo o tráfego usa conexão criptografada (HTTPS), o site envia cabeçalhos que bloqueiam scripts de terceiros não
      autorizados, a chave da IA fica só no servidor e o servidor não guarda as conversas. Se acontecer um incidente de segurança
      que possa causar risco ou dano relevante a você, avisaremos você e a ANPD, como manda o art. 48 da LGPD.
    </p>

    <h2 id="cookies">
      8. Cookies
    </h2>
    <p>
      Usamos um cookie necessário, para guardar a sua escolha, e, só com a sua permissão, os cookies do Clarity. A lista
      completa e o botão para mudar a escolha estão na <NuxtLink to="/cookies">política de cookies</NuxtLink>.
    </p>

    <h2 id="alteracoes">
      9. Mudanças nesta política
    </h2>
    <p>
      A data da versão em vigor fica no topo desta página. Quando a mudança for relevante, avisaremos neste site.
    </p>

    <h2 id="contato">
      10. Contato
    </h2>
    <p>
      Mande dúvidas, pedidos ou reclamações sobre privacidade para
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>.
    </p>
  </LegalPage>
</template>
