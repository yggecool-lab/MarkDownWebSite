ARG NODE_IMAGE=node:22-alpine
FROM ${NODE_IMAGE} AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
ARG APP_NAME=web
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/${APP_NAME}/package.json apps/${APP_NAME}/package.json
COPY packages packages
RUN HUSKY=0 pnpm install --frozen-lockfile

FROM deps AS build
ARG APP_NAME=web
COPY apps/${APP_NAME} apps/${APP_NAME}
RUN pnpm --filter @md-learning/${APP_NAME} build

FROM base AS runner
ARG APP_NAME=web
ENV NODE_ENV=production
ENV APP_PORT=3000
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/${APP_NAME}/node_modules ./apps/${APP_NAME}/node_modules
COPY --from=build /app/apps/${APP_NAME}/.next ./apps/${APP_NAME}/.next
COPY --from=build /app/apps/${APP_NAME}/public ./apps/${APP_NAME}/public
COPY --from=build /app/apps/${APP_NAME}/package.json ./apps/${APP_NAME}/package.json
WORKDIR /app/apps/${APP_NAME}
EXPOSE 3000 3001
CMD ["sh", "-c", "node node_modules/next/dist/bin/next start -p ${APP_PORT}"]
