<script setup lang="ts">
// Revise com o jurídico antes de publicar: operadores, prazos e canais
// precisam refletir a operação real. Mudou o texto? Suba LEGAL_VERSIONS.privacy.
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
    :summary="`Como o ${appName} trata seus dados pessoais, por que, por quanto tempo e como você exerce os seus direitos previstos na Lei Geral de Proteção de Dados (Lei 13.709/2018).`"
  >
    <h2 id="quem-somos">
      1. Quem cuida dos seus dados
    </h2>
    <p>
      O controlador dos dados é a <strong>{{ legal.companyName }}</strong>{{ companyDetails }}, responsável pelo {{ appName }} ({{ siteUrl }}).
    </p>
    <p>
      O encarregado pelo tratamento de dados pessoais<template v-if="legal.dpoName">
        é {{ legal.dpoName }} e
      </template> atende pelo e-mail
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>. É por esse canal que você fala com a gente sobre
      qualquer assunto desta política.
    </p>

    <h2 id="dados">
      2. Quais dados tratamos e por quê
    </h2>
    <p>
      Tratamos só o necessário para oferecer o serviço com segurança. A tabela mostra cada grupo de dados, a finalidade e a
      base legal da LGPD (art. 7º) que autoriza o uso.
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
            <td>Nome, e-mail e senha (guardamos apenas um resumo criptográfico dela, nunca a senha)</td>
            <td>Criar e manter a sua conta, confirmar o e-mail e permitir o acesso</td>
            <td>Execução de contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Celular (opcional)</td>
            <td>Avisar por SMS quando houver um acesso novo à sua conta</td>
            <td>Execução de contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Endereço IP, navegador, identificador aleatório do aparelho, data e hora de cada acesso e de cada tentativa de login</td>
            <td>Proteger a conta, limitar tentativas repetidas, avisar sobre acessos novos e cumprir a guarda de registros de acesso</td>
            <td>Obrigação legal (art. 7º, II, e art. 15 do Marco Civil da Internet) e legítimo interesse (art. 7º, IX)</td>
          </tr>
          <tr>
            <td>Configuração da verificação em duas etapas, chaves de acesso (passkeys) e códigos de recuperação</td>
            <td>Confirmar que é você quem está entrando</td>
            <td>Execução de contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Registro das ações feitas na conta (quem fez, o quê, quando e de onde)</td>
            <td>Mostrar a sua atividade recente, investigar uso indevido e responder a questionamentos</td>
            <td>Legítimo interesse (art. 7º, IX) e exercício regular de direitos (art. 7º, VI)</td>
          </tr>
          <tr>
            <td>Aceites dos termos, da privacidade e das escolhas de cookies (versão, data, IP e navegador)</td>
            <td>Comprovar o consentimento e saber qual versão você aceitou</td>
            <td>Obrigação legal (art. 8º, § 2º)</td>
          </tr>
          <tr>
            <td>Nome, permissões e último uso das chaves de API e dos assistentes de IA que você conectar</td>
            <td>Dar a esses acessos só as permissões que você escolheu e permitir que você os revogue</td>
            <td>Execução de contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Nome, e-mail e foto da conta Google ou GitHub (só se você entrar por elas)</td>
            <td>Criar a conta ou entrar sem senha</td>
            <td>Execução de contrato (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Cliques, rolagem e gravações de navegação com os campos mascarados (Microsoft Clarity)</td>
            <td>Entender onde as pessoas travam e melhorar as telas</td>
            <td>Consentimento (art. 7º, I), que você dá ou recusa no aviso de cookies</td>
          </tr>
          <tr>
            <td>Relatórios técnicos de erro, sem nome, e-mail, senha ou IP (Sentry)</td>
            <td>Descobrir e corrigir falhas</td>
            <td>Legítimo interesse (art. 7º, IX)</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Não vendemos dados pessoais e não usamos os seus dados para publicidade. Não tratamos dados sensíveis (art. 5º, II) e
      pedimos que você não os coloque no serviço.
    </p>

    <h2 id="compartilhamento">
      3. Com quem compartilhamos
    </h2>
    <p>
      Para o serviço funcionar, alguns fornecedores tratam dados em nosso nome, como operadores, seguindo as nossas instruções
      e contratos com obrigações de sigilo e segurança.
    </p>
    <ul>
      <li>Provedores de nuvem que hospedam o sistema, o banco de dados e os arquivos (por exemplo, Amazon Web Services e Vercel).</li>
      <li>Serviços de envio de e-mail e SMS, para as mensagens da conta (confirmação, redefinição de senha, alertas de acesso).</li>
      <li>Cloudflare Turnstile, que confere se quem está entrando ou se cadastrando é uma pessoa e não um robô.</li>
      <li>Sentry, que recebe os relatórios de erro já sem dados pessoais.</li>
      <li>Microsoft Clarity, só se você permitir a análise de uso.</li>
      <li>Google e GitHub, só se você escolher entrar por eles.</li>
    </ul>
    <p>
      Também podemos fornecer dados a autoridades públicas quando a lei ou uma ordem judicial exigir. Nesses casos,
      entregamos apenas o que foi pedido.
    </p>

    <h2 id="internacional">
      4. Transferência para fora do Brasil
    </h2>
    <p>
      Parte desses fornecedores guarda dados em servidores fora do Brasil, principalmente nos Estados Unidos e na União
      Europeia. Essas transferências seguem o art. 33 da LGPD e usam as cláusulas contratuais padrão aprovadas pela ANPD
      (Resolução CD/ANPD nº 19/2024) ou garantias equivalentes oferecidas pelos fornecedores.
    </p>

    <h2 id="retencao">
      5. Por quanto tempo guardamos
    </h2>
    <ul>
      <li><strong>Conta e perfil</strong> enquanto a conta existir. Quando você exclui a conta, apagamos os dados dela, menos o que a lei manda guardar.</li>
      <li><strong>Sessões</strong> expiram 7 dias depois do último uso e são apagadas em seguida.</li>
      <li><strong>Registros de acesso e tentativas de login</strong> por 6 meses, como exige o Marco Civil da Internet.</li>
      <li><strong>Registro de ações na conta e comprovantes de aceite</strong> por até 5 anos depois do fim da conta, o prazo para eventuais reclamações (art. 27 do Código de Defesa do Consumidor).</li>
      <li><strong>Dados da análise de uso</strong> pelo prazo definido pela Microsoft para o Clarity. Se você retirar o consentimento, a coleta para na hora.</li>
    </ul>

    <h2 id="direitos">
      6. Seus direitos
    </h2>
    <p>
      O art. 18 da LGPD garante a você os direitos abaixo, a qualquer momento e sem custo.
    </p>
    <ul>
      <li>confirmação de que tratamos seus dados e acesso a eles;</li>
      <li>correção de dados incompletos, inexatos ou desatualizados;</li>
      <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;</li>
      <li>portabilidade dos dados a outro fornecedor;</li>
      <li>eliminação dos dados tratados com base no seu consentimento;</li>
      <li>informação sobre com quem compartilhamos os dados e sobre a possibilidade de não dar o consentimento;</li>
      <li>revogação do consentimento e oposição a um tratamento que você considere irregular;</li>
      <li>revisão de decisões tomadas só por meios automáticos (art. 20), como um bloqueio por excesso de tentativas.</li>
    </ul>
    <p>
      Boa parte disso você faz sozinho na sua conta: corrigir o perfil, ver a atividade e os acessos, mudar as escolhas de
      cookies e excluir a conta. Para o resto, escreva para
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>. Podemos pedir uma confirmação de identidade
      antes de atender e respondemos em até 15 dias. Se não ficar satisfeito, você também pode reclamar à Autoridade Nacional
      de Proteção de Dados (ANPD).
    </p>

    <h2 id="seguranca">
      7. Como protegemos os dados
    </h2>
    <p>
      As senhas são guardadas só como resumo criptográfico, todo o tráfego usa conexão criptografada (HTTPS) e as sessões
      podem ser encerradas por você a qualquer momento. Oferecemos verificação em duas etapas e chaves de acesso (passkeys),
      avisamos quando a conta é acessada de um aparelho novo e limitamos tentativas repetidas de login. Dentro da empresa, o
      acesso aos dados depende do cargo de cada pessoa e fica registrado.
    </p>
    <p>
      Se acontecer um incidente de segurança que possa causar risco ou dano relevante a você, avisaremos você e a ANPD, como
      manda o art. 48 da LGPD.
    </p>

    <h2 id="cookies">
      8. Cookies
    </h2>
    <p>
      Usamos cookies necessários para o site funcionar e, só com a sua permissão, cookies de análise de uso. A lista completa
      e o botão para mudar a escolha estão na <NuxtLink to="/cookies">política de cookies</NuxtLink>.
    </p>

    <h2 id="menores">
      9. Crianças e adolescentes
    </h2>
    <p>
      O serviço é destinado a pessoas com 18 anos ou mais. Não coletamos de propósito dados de crianças e adolescentes. Se
      soubermos que isso aconteceu, apagaremos os dados.
    </p>

    <h2 id="alteracoes">
      10. Mudanças nesta política
    </h2>
    <p>
      A data da versão em vigor fica no topo desta página. Quando a mudança for relevante, pediremos que você leia e aceite a
      versão nova no próximo acesso.
    </p>

    <h2 id="contato">
      11. Contato
    </h2>
    <p>
      Mande dúvidas, pedidos ou reclamações sobre privacidade para
      <a :href="`mailto:${legal.privacyEmail}`">{{ legal.privacyEmail }}</a>.
    </p>
  </LegalPage>
</template>
