ARG NODE_IMAGE=node:22-alpine
FROM ${NODE_IMAGE} AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
ARG APP_NAME=web
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/${APP_NAME}/package.json apps/${APP_NAME}/package.json
COPY packages packages
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
ARG APP_NAME=web
COPY apps/${APP_NAME} apps/${APP_NAME}
RUN pnpm --filter @md-learning/${APP_NAME} build

FROM base AS runner
ARG APP_NAME=web
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/apps/${APP_NAME}/.next ./apps/${APP_NAME}/.next
COPY --from=build /app/apps/${APP_NAME}/public ./apps/${APP_NAME}/public
COPY --from=build /app/apps/${APP_NAME}/package.json ./apps/${APP_NAME}/package.json
WORKDIR /app/apps/${APP_NAME}
EXPOSE 3000 3001
CMD ["pnpm", "start"]
