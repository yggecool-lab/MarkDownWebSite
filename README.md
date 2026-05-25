# MD Learning Enterprise

企业级 Markdown 学习培训平台，用作 vibe coding 工程示范项目。项目从静态版「MD培训课堂 / MD学习课堂」升级为前后台分离、数据库驱动、可观测、可部署的完整工程。

## 架构

```text
Browser
  -> Nginx :8080
    -> Web Next.js :3000
    -> Admin Next.js :3001
    -> API NestJS :4000
      -> PostgreSQL :5432
      -> Redis :6379
      -> BullMQ queues
      -> MinIO S3-compatible storage :9000
```

Monorepo 使用 pnpm workspace + Turborepo：

- `apps/api`：NestJS、Prisma、Swagger、JWT、RBAC、BullMQ、Health、Metrics。
- `apps/web`：用户端学习平台，Next.js 15 + React + Tailwind + TanStack Query。
- `apps/admin`：后台管理系统，独立 Next.js app，后台路由和权限隔离。
- `packages/ui`：shadcn/ui 风格基础组件。
- `packages/types`：共享业务类型。
- `infra`：Dockerfile、Nginx、备份脚本。
- `docs`：架构、ADR、迭代日志、数据库、部署、安全、验收清单、演示脚本、vibe coding 指南。

## 快速启动

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm verify:dev
pnpm dev
```

访问地址：

- 用户端：http://localhost:3000
- 管理端：http://localhost:3001/admin/login
- API：http://localhost:4000
- Swagger：http://localhost:4000/swagger
- Metrics：http://localhost:4000/metrics
- MinIO Console：http://localhost:9001

启动前确认 Docker Desktop 已运行。完整验收步骤见 [docs/acceptance-checklist.md](/Users/geyaguang/Desktop/jiagou/docs/acceptance-checklist.md)，关键技术决策见 [docs/architecture-decisions.md](/Users/geyaguang/Desktop/jiagou/docs/architecture-decisions.md)，迭代记录见 [docs/iteration-log.md](/Users/geyaguang/Desktop/jiagou/docs/iteration-log.md)，演示讲稿见 [docs/demo-script.md](/Users/geyaguang/Desktop/jiagou/docs/demo-script.md)。

默认账号：

- 管理员：`admin@example.com` / `Admin123456!`
- 学员：`student@example.com` / `Student123456!`

## Docker Compose 一键演示

```bash
cp .env.example .env
pnpm verify:docker
docker compose exec api npx prisma db push
docker compose exec api npx prisma db seed
```

Nginx 入口：http://localhost:8080

Docker 模式下前端镜像使用 `NEXT_PUBLIC_API_URL=http://localhost:8080/api`，Nginx 会把 `/api/*` 转发给 API 容器。本地 `pnpm dev` 模式默认使用 `http://localhost:4000`。

如果 Docker Hub 拉取不稳定，可以临时覆盖基础镜像，例如：

```bash
docker pull node:22-alpine
cp .env.docker.example .env.docker
NODE_IMAGE=<reachable-node-22-alpine-image> \
POSTGRES_IMAGE=postgres:13 \
MINIO_IMAGE=quay.io/minio/minio:RELEASE.2024-12-18T13-15-44Z \
NGINX_IMAGE=public.ecr.aws/nginx/nginx:1.27-alpine \
pnpm verify:docker
```

HA 演示：

```bash
docker compose -f docker-compose.yml -f docker-compose.ha.yml up -d --scale api=2
```

## 常用命令

```bash
pnpm dev          # 同时启动 web/admin/api
pnpm build        # 构建所有应用
pnpm lint         # ESLint
pnpm typecheck    # TypeScript 类型检查
pnpm test         # 单元/API 测试
pnpm test:e2e     # Playwright E2E，需要先启动 pnpm dev
pnpm verify:dev     # 启动中间件、等待健康、db:push、db:seed
pnpm verify:quality # typecheck、lint、test、build
pnpm verify:e2e     # API integration、web E2E、admin E2E
pnpm verify:docker  # compose config、build、up、Nginx/API/Web/Admin 检查
pnpm db:generate  # 生成 Prisma Client
pnpm db:push      # 本地快速同步 schema
pnpm db:seed      # 初始化课程、题库、账号
make backup       # PostgreSQL dump 到 infra/backups
```

API integration tests：

```bash
pnpm verify:dev
pnpm --filter @md-learning/api test:e2e
```

Playwright E2E：

```bash
pnpm dev
pnpm verify:e2e
```

## 核心功能

- 用户端：Dashboard、课程章节、Markdown 渲染、练习编辑预览、考试、错题、学习记录、排行榜、个人中心。
- 管理端：用户、角色权限、课程章节、题库、试卷、考试记录、分析、系统配置、审计日志、健康检查。
- 安全：JWT access/refresh、refresh rotation、argon2、RBAC、Helmet、CORS、限流、ValidationPipe、Markdown sanitize、审计日志、软删除。
- 可观测：结构化日志、requestId、`/health`、`/health/ready`、`/health/live`、`/metrics`。
- 队列：考试提交后异步分析、学习统计聚合预留、密码重置邮件 mock。

## 故障排查

- `Cannot connect to Docker daemon`：启动 Docker Desktop。
- `DATABASE_URL not found`：从 `.env.example` 复制根目录 `.env`。
- `Can't reach database server`：确认 `docker compose up -d postgres` 后健康检查通过。
- Docker 镜像拉取 `EOF`：先执行 `docker pull node:22-alpine` 判断基础镜像是否可达；如不可达，在 Docker Desktop 配置适合当前网络的 registry mirror，或用 `NODE_IMAGE=<reachable-node-22-alpine-image>` 覆盖构建基础镜像。不要把私有镜像源提交到仓库。
- 中间件镜像拉取失败：用 `POSTGRES_IMAGE`、`MINIO_IMAGE`、`NGINX_IMAGE` 等环境变量指定当前网络可访问的等价镜像。
- 前端 CORS 报错：确认访问域名在 `.env` 的 `CORS_ORIGINS` 中。
- Swagger 404：本地直连访问 `http://localhost:4000/swagger`，Docker/Nginx 访问 `http://localhost:8080/swagger`。
- E2E 登录失败：先执行 `pnpm db:seed`，确认默认账号存在。

## GitHub 提交流程

```bash
git add .
git commit -m "feat: bootstrap md learning enterprise platform"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

CI 会执行 install、Prisma generate/push/seed、lint、typecheck、test、build 和 Docker build。
