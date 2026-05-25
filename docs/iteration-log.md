# Iteration Log

本文件记录项目从静态 HTML 单页应用升级为企业级全栈平台的 vibe coding 迭代过程。当前版本状态为 `v0.1.0-dev-verified`。

## 1. 静态版能力分析

**目标**：梳理已有「MD培训课堂 / MD学习课堂」静态版能力，确定哪些功能需要从前端内置状态升级为数据库驱动。

**完成内容**：识别学习中心、章节列表、Markdown 内容学习、即时练习、实时预览、在线考试、错题复习、学习记录、移动端/桌面端视图切换等核心功能。

**验证命令**：静态版以人工功能走查为主，无后端验证命令。

**发现问题**：章节、题库和学习数据写在前端代码或 localStorage 中，无法后台管理、多人协作、审计或跨设备同步。

**修复动作**：把静态功能拆分为课程、章节、题库、试卷、考试记录、错题、学习进度、用户和角色等后端模型。

**遗留风险**：静态版视觉和交互细节需要持续迁移，首版重点保证核心业务闭环。

## 2. 企业级全栈提示词生成

**目标**：把产品需求、技术栈、数据模型、API、前端页面、部署、安全、测试和文档要求整理为一次可执行的工程生成提示词。

**完成内容**：明确 monorepo、Next.js、NestJS、Prisma、PostgreSQL、Redis、BullMQ、MinIO、Nginx、Docker Compose、JWT、RBAC、Swagger、Playwright、CI 等要求。

**验证命令**：提示词本身通过结构审查验证，重点检查模块覆盖和验收标准是否完整。

**发现问题**：需求范围很大，如果一次追求全部生产级细节，容易拖慢可运行闭环。

**修复动作**：采用“先跑通 MVP，再补企业级边界”的策略，优先实现可登录、可学习、可考试、可管理、可验收。

**遗留风险**：部分高级业务能力仍需要在后续版本深化，例如复杂随机组卷、导入导出和精细学习分析。

## 3. Monorepo 初版生成

**目标**：生成可提交 GitHub 的全栈 monorepo 初版。

**完成内容**：创建 `apps/web`、`apps/admin`、`apps/api`、`packages/ui`、`packages/types`、`infra`、`docs`，补齐 Docker Compose、Prisma schema、seed、Swagger、CI、README 和基础测试。

**验证命令**：

```bash
pnpm install
pnpm db:generate
pnpm --filter @md-learning/api exec dotenv -e ../../.env -- prisma validate
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

**发现问题**：首版工程能通过静态质量命令，但运行级验收仍依赖 Docker Desktop、中间件、seed 和前后台联调。

**修复动作**：保留完整工程结构，后续阶段集中补运行验收和越权测试。

**遗留风险**：Docker 完整镜像构建依赖 registry 网络，首版无法在 Docker Desktop 未启动时完成全链路验证。

## 4. 安全/RBAC/refresh token 修复

**目标**：补强鉴权和越权边界，避免学生访问 admin API、他人考试记录或禁用后继续使用 token。

**完成内容**：JWT strategy 校验用户状态、软删除和 session；refresh token rotation 支持复用检测和 token family 撤销；后台接口补 method-level permissions；RBAC guard 合并 class 与 method 权限点。

**验证命令**：

```bash
pnpm --filter @md-learning/api test:e2e
pnpm typecheck
pnpm lint
```

**发现问题**：仅依赖登录态不足以区分后台权限；禁用用户如果只在登录时校验，会留下已签发 token 的风险。

**修复动作**：在 token validate 阶段查询用户和 session 状态，并补 API integration tests 覆盖越权场景。

**遗留风险**：更复杂的权限模型如数据范围、组织层级和 ABAC 仍未引入。

## 5. API Integration 与 Playwright E2E 补齐

**目标**：把核心运行路径自动化，减少只靠手工验收的不确定性。

**完成内容**：API integration 覆盖未登录拒绝、学生禁止访问 admin API、学生禁止访问他人考试记录、refresh rotation、禁用用户拒绝登录和 token 失效；Playwright 覆盖学生登录、课程、章节、完成学习、考试、错题，以及管理员登录后创建课程、章节、题目、试卷。

**验证命令**：

```bash
pnpm --filter @md-learning/api test:e2e
pnpm --filter @md-learning/web test:e2e
pnpm --filter @md-learning/admin test:e2e
```

**发现问题**：考试结果页需要题目详情，但 API 返回的 answer 未 include question/options；Playwright 默认 Chromium 下载受网络影响。

**修复动作**：修复考试详情查询结构；Playwright 配置支持使用本机 Chrome channel。

**遗留风险**：E2E 依赖本机浏览器和服务端口，CI 环境仍需保证浏览器安装和服务启动策略。

## 6. Docker Desktop 启动后的运行级验收

**目标**：在本机 Docker Desktop 可用后，完成中间件、数据库、前后台联调和 E2E 验收。

**完成内容**：启动 Postgres、Redis、MinIO；执行 `db:push`、`db:seed`；启动 `pnpm dev`；验证 API health、Web login、Admin login；复跑 API integration、web/admin Playwright E2E、typecheck、lint、test、build。

**验证命令**：

```bash
docker compose up -d postgres redis minio
pnpm db:push
pnpm db:seed
pnpm dev
curl http://localhost:4000/health/ready
pnpm --filter @md-learning/api test:e2e
pnpm --filter @md-learning/web test:e2e
pnpm --filter @md-learning/admin test:e2e
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

**发现问题**：API dev script 没有加载根目录 `.env`；Docker Hub 拉取 `redis`、`postgres:16-alpine`、`node:22-alpine` 时出现 EOF 或长时间卡住。

**修复动作**：API dev 改为通过 `dotenv -e ../../.env` 启动；compose 支持中间件镜像变量覆盖；记录 registry 降级说明。

**遗留风险**：完整 Docker 应用镜像构建仍受 registry 网络影响，未完成全栈容器镜像构建验收。

## 7. 验收脚本化

**目标**：把人工验收步骤沉淀为可重复脚本，降低新环境运行成本。

**完成内容**：新增 `verify-dev.sh`、`verify-quality.sh`、`verify-e2e.sh`、`verify-docker-build.sh`，并接入 npm scripts：`pnpm verify:dev`、`pnpm verify:quality`、`pnpm verify:e2e`、`pnpm verify:docker`。

**验证命令**：

```bash
bash -n infra/scripts/verify-dev.sh infra/scripts/verify-quality.sh infra/scripts/verify-e2e.sh infra/scripts/verify-docker-build.sh
pnpm verify:dev
pnpm verify:quality
pnpm verify:e2e
```

**发现问题**：`verify-dev` 在默认镜像拉取不稳定时会卡在 compose pull 阶段；API 未启动时 health 检查容易被误解为数据库失败。

**修复动作**：脚本增加 Docker daemon 检查、服务 healthy 等待、API 未启动提示和镜像拉取失败说明。

**遗留风险**：`verify:docker` 仍需要成功拉取 Node 基础镜像才能完成完整应用镜像构建。

## 8. Docker Registry 网络问题与镜像覆盖方案

**目标**：在不写死私有 registry 的前提下，为 Docker registry 不稳定提供清晰降级路径。

**完成内容**：Dockerfile 支持 `ARG NODE_IMAGE=node:22-alpine`；compose 支持 `NODE_IMAGE`、`POSTGRES_IMAGE`、`REDIS_IMAGE`、`MINIO_IMAGE`、`NGINX_IMAGE` 覆盖；新增 `.env.docker.example`；README 和验收清单补充 Docker Desktop registry mirror 和镜像覆盖说明。

**验证命令**：

```bash
docker compose config --quiet
NODE_IMAGE=node:22-alpine docker compose -f docker-compose.yml -f docker-compose.ha.yml config --quiet
POSTGRES_IMAGE=postgres:13 MINIO_IMAGE=quay.io/minio/minio:RELEASE.2024-12-18T13-15-44Z NGINX_IMAGE=public.ecr.aws/nginx/nginx:1.27-alpine pnpm verify:dev
```

**发现问题**：当前网络下 `postgres:16-alpine` 和 `node:22-alpine` 仍可能卡住或失败。

**修复动作**：把镜像覆盖做成环境变量，文档强调不提交私有镜像源，并建议先用 `docker pull node:22-alpine` 定位网络问题。

**遗留风险**：网络不稳定时，完整 Docker 构建仍需要用户配置可访问 mirror 或可访问的等价 Node 基础镜像。

## 9. 当前版本状态：v0.1.0-dev-verified

**目标**：固化本机开发链路已验证状态，作为 GitHub 展示和后续迭代基线。

**完成内容**：

- 本机 Docker 中间件 healthy。
- `db:push` / `db:seed` 通过。
- `pnpm dev` 通过。
- API/Web/Admin E2E 通过。
- `typecheck` / `lint` / `test` / `build` 通过。
- 验收脚本 `verify:dev` / `verify:quality` / `verify:e2e` 通过。
- 完整 Docker 应用镜像构建因 registry 网络待验证。

**验证命令**：

```bash
POSTGRES_IMAGE=postgres:13 MINIO_IMAGE=quay.io/minio/minio:RELEASE.2024-12-18T13-15-44Z NGINX_IMAGE=public.ecr.aws/nginx/nginx:1.27-alpine pnpm verify:dev
pnpm verify:quality
pnpm dev
pnpm verify:e2e
```

**发现问题**：完整 `pnpm verify:docker` 需要可用的 `node:22-alpine` 或 `NODE_IMAGE` 替代镜像。

**修复动作**：将当前版本定义为 dev-verified，而不是 docker-verified，避免夸大验收范围。

**遗留风险**：全栈容器镜像构建、Nginx 容器入口和 API 多副本运行仍需在 registry 稳定后验证。

## 10. 后续计划：v0.2.0-docker-verified

**目标**：完成完整 Docker 应用镜像构建和 Nginx 全栈入口验收，将项目状态推进到 docker-verified。

**完成内容**：尚未开始，计划围绕 Docker build、Compose full stack、Nginx route、API 多副本和容器内 seed 流程展开。

**验证命令**：

```bash
docker pull node:22-alpine
pnpm verify:docker
docker compose exec api npx prisma db push
docker compose exec api npx prisma db seed
docker compose -f docker-compose.yml -f docker-compose.ha.yml up -d --scale api=2
docker compose ps
```

**发现问题**：当前最大不确定性是 registry 网络与基础镜像拉取速度。

**修复动作**：后续应在稳定网络或配置 Docker Desktop registry mirror 后复测，必要时在本地 `.env.docker` 中指定 `NODE_IMAGE`。

**遗留风险**：容器化 Next.js runtime、Nginx 代理路径、Swagger 路由和 API healthcheck 在完整镜像构建成功前仍需最终确认。
