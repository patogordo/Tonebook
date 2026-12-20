# AGENTS.md

Editor web da LIVTRA NanoCore (Nuxt 4 SPA + rota de IA no Nitro). O README explica o produto e o deploy; aqui ficam
as regras para mexer.

## Rodar e testar

```bash
pnpm install && cp .env.example .env
pnpm dev                                  # http://localhost:3300
pnpm lint && pnpm typecheck && pnpm test && pnpm test:headers
pnpm build && pnpm test:e2e               # Playwright no servidor de produção
```

## Regras do pedal (não negociáveis)

- Gravar na memória do pedal só com clique em "Salvar no pedal" (ou na proposta da IA) e confirmação. Nada grava
  sozinho, nem ao trocar de preset, nem ao sair de um campo.
- Antes de gravar, backup do preset de destino; depois, ler a memória e conferir (`savePatchToSlot`).
- SysEx só o que o app oficial (ToneCommand) manda. Nada de firmware nem de comando de escrita desconhecido.
- Teste em pedal real só nos presets combinados com o dono (padrão: 64). Testes automáticos usam o simulador; o e2e
  tira o Web MIDI do navegador.
- Tudo que vem de fora (IA, arquivo importado, localStorage) passa pelo validador (`checkTone`, `validatePatch`).

## Onde mexer

- Protocolo: `packages/protocol` (consumido como TypeScript). Achado novo do protocolo vai para
  `docs/livtra/MIDI_MAPPING_NOTES.md`.
- Editor: `app/components/editor/*`, estado em `app/composables/useNanocore.ts`, textos em `app/i18n/pt-BR.json`.
- IA: `server/utils/ia/*` (modelo, ferramentas, prompt, laço) e `server/api/ia/chat.post.ts`; cliente em
  `app/components/ia/*` e `app/utils/ia.ts`.
- Cabeçalhos de segurança: `security-headers.ts`, com teste em `security-headers.test.ts`.

## Não edite

`layers/base/**`, `shared/errors/**` e `shared/validation/**` vêm do template base. Mude lá e copie.

## Regras gerais

- Textos em português, com acentos. Identificadores em inglês.
- Nunca imprima, logue ou mande ao navegador a `AI_API_KEY`. Nada de dado pessoal nos prompts.
- Limite conhecido vira comentário `shortcut: <o limite>, <quando melhorar>`.
