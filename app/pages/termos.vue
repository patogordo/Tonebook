<!-- Substitui os termos da camada (que regulam a conta e a API): aqui, o uso do editor e da IA.
     Revise com o jurídico antes de publicar. Mudou o texto? Suba LEGAL_VERSIONS.terms em shared/legal.ts (no fullstack). -->
<script setup lang="ts">
const { appName, siteUrl, supportEmail, legal } = useRuntimeConfig().public
const contactEmail = supportEmail || legal.privacyEmail
</script>

<template>
  <LegalPage
    title="Termos de uso"
    document="terms"
    :summary="`As regras para usar o ${appName}, o editor e a IA.`"
  >
    <h2 id="sobre">
      1. Sobre estes termos
    </h2>
    <p>
      Estes termos regulam o uso do site {{ siteUrl }}, mantido por <strong>{{ legal.companyName }}</strong><template v-if="legal.companyDocument">
        (CNPJ {{ legal.companyDocument }})
      </template>. Ao navegar por ele, você concorda com estas regras e com a
      <NuxtLink to="/privacidade">política de privacidade</NuxtLink>.
    </p>

    <h2 id="site">
      2. O que o site oferece
    </h2>
    <p>
      O {{ appName }} é um editor gratuito para a pedaleira LIVTRA NanoCore: liga ao pedal pelo navegador, sugere timbres de
      músicas, deixa ajustar ao vivo, salvar presets e pedir a uma IA que monte um timbre. É um projeto independente, sem
      ligação com a LIVTRA, baseado no editor de código aberto
      <a
        href="https://github.com/lucanenni/livtra-nanocore-editor"
        target="_blank"
        rel="noopener"
      >livtra-nanocore-editor</a> (licença MIT).
    </p>

    <h2 id="pedal">
      3. O seu pedal
    </h2>
    <p>
      O editor só grava na memória do pedal quando você clica em salvar e confirma, e antes guarda um backup do preset que
      será sobrescrito nos presets locais do navegador. Mesmo assim, use por sua conta e risco: o protocolo do pedal não é
      documentado pela fabricante e uma versão nova do firmware pode mudar o comportamento. Não respondemos por presets
      perdidos nem por danos ao equipamento.
    </p>

    <h2 id="ia">
      4. A IA
    </h2>
    <p>
      Os timbres da IA são sugestões, geradas por modelos gratuitos de terceiros, e podem errar: ouça e ajuste antes de
      tocar alto ou gravar. O serviço da IA pode ficar indisponível, ter limite de perguntas ou mudar de modelo sem aviso.
    </p>

    <h2 id="uso">
      5. Uso permitido
    </h2>
    <p>
      Não é permitido tentar invadir o site, sobrecarregá-lo, usar a IA de forma automatizada ou para outra finalidade que
      não seja montar timbres, nem mandar a ela conteúdo ilegal ou dados de outra pessoa.
    </p>

    <h2 id="propriedade">
      6. Marcas e conteúdo
    </h2>
    <p>
      LIVTRA e NanoCore são marcas da fabricante. Os nomes de amplificadores, caixas, músicas e artistas citados pertencem aos
      seus donos e aparecem só para descrever o timbre. O código do editor segue a licença MIT.
    </p>

    <h2 id="responsabilidade">
      7. Disponibilidade e responsabilidade
    </h2>
    <p>
      O site pode ficar fora do ar por manutenção ou por falhas de fornecedores. Não respondemos por danos causados por uso
      em desacordo com estes termos nem pelo conteúdo de sites de terceiros para os quais houver link.
    </p>

    <h2 id="alteracoes">
      8. Mudanças nestes termos
    </h2>
    <p>
      A data da versão em vigor fica no topo desta página. A versão nova vale a partir da publicação.
    </p>

    <h2 id="lei">
      9. Lei e foro
    </h2>
    <p>
      Estes termos seguem a lei brasileira. Se você for consumidor, vale o foro do seu domicílio, como garante o Código de
      Defesa do Consumidor.
    </p>

    <h2 id="contato">
      10. Contato
    </h2>
    <p>
      Fale com a gente pelo e-mail <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a>.
    </p>
  </LegalPage>
</template>
