# Build from the repository root: docker build -f apps/qup-api/Dockerfile .

FROM node:26.13.1-trixie-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS base
COPY --from=ghcr.io/pnpm/pnpm:12.21.0@sha256:168feba88e6a1684c99a62cbf4fe361d4e683e2a6c920d3b0acde7e15a28b62d /opt/pnpm /opt/pnpm
ENV PATH=/opt/pnpm:$PATH
WORKDIR /repo

FROM base AS build
ENV HUSKY=0 NX_DAEMON=false NX_NO_CLOUD=true
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY patches ./patches
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm fetch --frozen-lockfile --store-dir /pnpm/store
COPY . .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --offline --frozen-lockfile --store-dir /pnpm/store
RUN pnpm nx run @m0n0lab/qup-api:build
# Not --offline: BuildKit can empty the store cache mount while the fetch layer stays cached.
# install still passes (fetch left the packages in node_modules), but deploy reads the store.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm deploy --filter @m0n0lab/qup-api --prod --prefer-offline --store-dir /pnpm/store /deploy

# Not `nx run :dev`: that would also run dev:migrate, the migrate service's job.
FROM build AS dev
# Compose Watch sync replaces each file, so tsx's inotify watch can keep the dead inode; polling stats the path.
ENV CHOKIDAR_USEPOLLING=1
RUN chown -R node:node /repo/apps/qup-api/src
USER node
CMD ["pnpm", "--filter", "@m0n0lab/qup-api", "dev"]

# From the bare Node image, not base, so the runtime carries no pnpm.
FROM node:26.13.1-trixie-slim@sha256:abe7e5a82b61a8ef67b315b85497c9e65173387ccf2f4a029248184b8e020be5 AS prod
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /deploy ./
USER node
CMD ["node", "dist/index.mjs"]
