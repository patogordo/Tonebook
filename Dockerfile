# syntax=docker/dockerfile:1
#
# O Tonebook é uma SPA servida por um servidor Node pequeno (Nitro), que também tem a rota da IA
# (`/api/ia/chat`) com a chave do provedor. A imagem final leva só o .output, sem pnpm nem código-fonte.
#
#   pnpm docker:up     (http://localhost:3301)
#
# As variáveis NUXT_PUBLIC_* entram no HTML no build, então o .env vai para o build como secret:
# é lido ali e não fica em nenhuma camada. A chave da IA (AI_API_KEY) é lida quando o servidor
# sobe: passe pelo `env_file` do compose (docker-compose.yml), nunca no build.
#   docker build --secret id=env,src=.env -t tonebook .

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-bookworm-slim AS build
ENV PNPM_HOME=/pnpm CI=true
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/protocol/package.json packages/protocol/package.json
COPY packages/mcp/package.json packages/mcp/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch --frozen-lockfile
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --offline
RUN --mount=type=secret,id=env,target=/app/.env,required=false pnpm build

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0
WORKDIR /app
COPY --from=build /app/.output ./.output
USER node
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8080/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", ".output/server/index.mjs"]
