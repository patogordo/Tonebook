<script setup lang="ts">
// Revise com o jurídico antes de publicar e descreva o seu produto na seção 2.
// Mudou o texto? Suba LEGAL_VERSIONS.terms.
const { appName, siteUrl, supportEmail, legal } = useRuntimeConfig().public
const contactEmail = supportEmail || legal.privacyEmail
</script>

<template>
  <LegalPage
    title="Termos de uso"
    document="terms"
    :summary="`As regras para usar o ${appName}. Ao criar uma conta ou usar o serviço, você concorda com estes termos e com a política de privacidade.`"
  >
    <h2 id="sobre">
      1. Sobre estes termos
    </h2>
    <p>
      Estes termos regulam o uso do {{ appName }}, oferecido pela <strong>{{ legal.companyName }}</strong><template v-if="legal.companyDocument">
        (CNPJ {{ legal.companyDocument }})
      </template> em {{ siteUrl }}. Leia com atenção. Se não concordar com alguma
      regra, não use o serviço. Os dados pessoais são tratados como descrito na
      <NuxtLink to="/privacidade">política de privacidade</NuxtLink>, que faz parte destes termos.
    </p>

    <h2 id="servico">
      2. O serviço
    </h2>
    <p>
      O {{ appName }} é uma plataforma online acessada pelo navegador e pela API. Ele muda com o tempo. Podemos
      incluir, mudar ou tirar funcionalidades e avisamos com antecedência quando a mudança afetar o uso que você faz dele.
    </p>

    <h2 id="conta">
      3. Sua conta
    </h2>
    <ul>
      <li>Para criar uma conta você precisa ter 18 anos ou mais e informar dados verdadeiros.</li>
      <li>A conta é pessoal. Não compartilhe a senha, os códigos de verificação nem as chaves de API.</li>
      <li>Você responde pelo que for feito com a sua conta. Se perceber um acesso que não reconhece, troque a senha e encerre as outras sessões na área de segurança.</li>
      <li>Recomendamos ligar a verificação em duas etapas ou usar uma chave de acesso (passkey).</li>
    </ul>

    <h2 id="uso">
      4. O que não é permitido
    </h2>
    <ul>
      <li>Usar o serviço para algo ilegal ou que viole direitos de outras pessoas.</li>
      <li>Tentar acessar contas, dados ou partes do sistema sem autorização, ou testar a segurança sem um acordo por escrito com a gente.</li>
      <li>Sobrecarregar o serviço, contornar os limites de uso ou automatizar o acesso fora da API oficial.</li>
      <li>Enviar vírus, código malicioso ou conteúdo que prejudique o funcionamento do serviço.</li>
      <li>Revender ou sublicenciar o serviço sem autorização.</li>
    </ul>

    <h2 id="api">
      5. API e assistentes de IA
    </h2>
    <p>
      Você pode criar chaves de API e conectar assistentes de IA à sua conta, sempre com as permissões que escolher. Cada
      chave e cada conexão age em seu nome. Guarde as chaves com cuidado, dê só as permissões necessárias e revogue o que não
      usa mais. As chamadas têm limites por minuto e por dia para proteger o serviço; ao passar do limite, a API responde com o
      tempo de espera.
    </p>

    <h2 id="disponibilidade">
      6. Disponibilidade
    </h2>
    <p>
      Trabalhamos para manter o serviço no ar o tempo todo, mas ele pode ficar indisponível por manutenção, falhas de
      fornecedores ou motivos fora do nosso controle. Manutenções programadas são avisadas
      antes sempre que possível.
    </p>

    <h2 id="propriedade">
      7. Propriedade intelectual
    </h2>
    <p>
      O software, a marca, o visual e os textos do {{ appName }} pertencem à {{ legal.companyName }} ou a quem nos licenciou.
      Você recebe uma licença pessoal, limitada e revogável para usar o serviço conforme estes termos. Os dados e arquivos que
      você coloca no serviço continuam sendo seus.
    </p>

    <h2 id="responsabilidade">
      8. Responsabilidade
    </h2>
    <p>
      Respondemos pelos danos que causarmos nos termos da lei, inclusive do Código de Defesa do Consumidor quando ele se
      aplicar. Não respondemos por danos causados por uso em desacordo com estes termos, por senhas ou chaves compartilhadas
      por você, nem por falhas de serviços de terceiros que você conectar à sua conta.
    </p>

    <h2 id="encerramento">
      9. Suspensão e encerramento
    </h2>
    <p>
      Você pode excluir a sua conta quando quiser, na área de privacidade da conta. Podemos suspender ou encerrar uma conta
      que viole estes termos ou a lei. Quando possível, avisamos antes e explicamos o motivo, e você pode contestar pelo
      e-mail de contato.
    </p>

    <h2 id="comunicacao">
      10. Comunicações
    </h2>
    <p>
      Falamos com você pelo e-mail cadastrado e, se você informar um celular, por SMS. As mensagens de segurança (confirmação
      de e-mail, redefinição de senha, aviso de acesso novo) fazem parte do serviço e não podem ser desligadas.
    </p>

    <h2 id="alteracoes">
      11. Mudanças nestes termos
    </h2>
    <p>
      A data da versão em vigor fica no topo desta página. Quando mudarmos algo relevante, você verá a versão nova e precisará
      aceitá-la para continuar usando o serviço.
    </p>

    <h2 id="lei">
      12. Lei e foro
    </h2>
    <p>
      Estes termos seguem as leis do Brasil. Fica eleito o foro do seu domicílio para resolver qualquer conflito sobre eles.
    </p>

    <h2 id="contato">
      13. Contato
    </h2>
    <p>
      Fale com a gente pelo e-mail <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>.
    </p>
  </LegalPage>
</template>
