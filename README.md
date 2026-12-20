# Tonebook

Editor web para a pedaleira **LIVTRA NanoCore** (e a Mosaic, que fala o mesmo protocolo) com timbres de músicas, ajuste
ao vivo, gravação de verdade na memória do pedal e uma IA que monta o preset igual ao timbre de uma música.

Projeto independente, sem ligação com a LIVTRA. O protocolo, os transportes MIDI e o editor vêm do
[livtra-nanocore-editor](https://github.com/lucanenni/livtra-nanocore-editor) (MIT, Luca Nenni), portado de React para
Vue; a ideia dos timbres de músicas vem do Tonebook original. A casca (Nuxt 4, shadcn-vue, páginas legais, cookies,
Clarity, Sentry, cabeçalhos de segurança) é o template "landing" dos templates base.

## O que tem

- **Editor completo** (`/`): conexão por USB (Web MIDI), Bluetooth (Web Bluetooth) ou simulador; presets do pedal;
  cadeia com arrastar; editor de cada bloco com knobs; presets locais com importar e exportar; perfis AMP/FX2 e IR;
  configurações globais; afinador; referência de CC; atividade MIDI.
- **Músicas**: 9 timbres prontos (`shared/songs.ts`) e os que a IA guardar. "Enviar ao pedal" muda o som ao vivo, sem
  gravar.
- **Salvar no pedal**: grava o que está na tela (timbre, cadeia e nome) num preset (padrão 64), só com clique e
  confirmação. Antes guarda um backup do preset nos presets locais; depois lê a memória do pedal e confere bloco por
  bloco (`packages/protocol/src/device/savePreset.ts`). Desligar e ligar o pedal não perde mais o preset.
- **IA** (`/ia`): chat com streaming, anexos e menu "/" (`/musica`, `/ajustar`, `/explicar`, `/ajuda`). A IA consulta o
  catálogo de blocos e propõe um timbre, que o servidor valida antes de mostrar. O cartão da proposta aplica no pedal,
  guarda nas músicas ou salva num preset. Conversas ficam no navegador; o servidor não guarda nada. "Copiar prompt"
  leva as mesmas regras e o catálogo para outra IA (ChatGPT, Claude, Gemini…); "Colar resposta" traz os timbres dela,
  conferidos pelo mesmo validador (`POST /api/ia/colar`, sem modelo).
- **Backup** (aba Presets): baixa e restaura num JSON tudo o que fica no navegador (presets locais, músicas, conversas,
  nomes dos presets do pedal e preferências), conferido em `shared/backup.ts`.
- **Gravar vídeo** tocando, direto no navegador.

## Rodar

Node 24 e pnpm 11 (`corepack enable`). Chrome ou Edge (Web MIDI com SysEx e Web Bluetooth).

```bash
pnpm install
cp .env.example .env   # preencha AI_API_KEY para usar a IA
pnpm dev               # http://localhost:3300
```

| Comando | O que faz |
| --- | --- |
| `pnpm dev` | Desenvolvimento na porta 3300. |
| `pnpm build` / `pnpm preview` | Build de produção (`.output`) e o servidor Node dele. |
| `pnpm lint`, `pnpm typecheck` | ESLint e vue-tsc. |
| `pnpm test` | Vitest: protocolo, transportes MIDI, validação de timbre e a rota da IA. |
| `pnpm test:headers` | Testes dos cabeçalhos de segurança. |
| `pnpm test:e2e` | Playwright no build de produção, com o editor no simulador (nunca toca num pedal ligado). |
| `pnpm og` | Refaz `public/og.png` a partir da tela do editor. |
| `pnpm mcp:build` | Servidor MCP da Livtra (`packages/mcp`), para um assistente mexer no pedal pelo USB. |
| `pnpm docker:up` | Imagem Node em http://localhost:3301, com o `.env` lido quando o servidor sobe. |

## IA

API compatível com a da OpenAI (chat completions com `stream` e `tools`). Padrão: gateway da Kilo com modelos
gratuitos, em ordem de preferência, pulando para o próximo quando um falha. Variáveis em `.env.example`:
`AI_API_KEY`, `AI_BASE_URL`, `AI_MODELS`, `AI_VISION_MODELS`. A chave só existe no servidor e é lida quando ele sobe:
não entra no build nem no navegador. A rota `POST /api/ia/chat` aceita só a própria origem, limita tamanho e
perguntas por IP e responde por SSE. As instruções ficam em `shared/iaPrompt.ts`, que também gera o prompt do "Copiar
prompt".

## Deploy

- **Vercel**: `vercel.json` já usa `pnpm build`. Cadastre `AI_API_KEY` (e as outras do `.env.example`) no projeto.
- **Docker**: `Dockerfile` (Node 24, só o `.output` na imagem final) e `docker-compose.yml`.

O app é uma SPA (`ssr: false`) porque Web MIDI e Web Bluetooth só existem no navegador; o servidor serve as páginas
e a rota da IA.

## Estrutura

- `packages/protocol`: tudo do pedal que não depende de navegador (modelo dos blocos, SysEx, leitura e gravação,
  upload de perfis). Fonte da Livtra, mais o salvar verificado.
- `packages/mcp`: servidor MCP da Livtra.
- `app/midi`: transportes Web MIDI, Bluetooth e simulador. `app/composables/useNanocore.ts`: o estado do editor.
- `app/components/editor`: o editor. `app/components/ia` e `server/utils/ia`: o chat.
- `shared/tone.ts`: o formato compacto de timbre (músicas e IA) e o validador. `shared/songs.ts`: as músicas prontas.
- `docs/livtra`: notas de engenharia reversa da Livtra. `docs/protocolo.md` e `docs/timbres.md`: do Tonebook.
