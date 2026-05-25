# Acceptance Checklist

本清单用于从干净环境验证本地运行、Docker、数据库、前后台联调和端到端流程。

## 0. 前置检查

```bash
node -v
corepack enable
corepack prepare pnpm@9.15.0 --activate
pnpm -v
docker version
```

要求：

- Node.js 22+
- pnpm 9.15+
- Docker Desktop 已启动

## 1. 安装与静态校验

```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm --filter @md-learning/api exec dotenv -e ../../.env -- prisma validate
pnpm verify:quality
```

期望：所有命令退出码为 0。lint 可以有 warning，但不能有 error。

## 2. 本地中间件启动

```bash
pnpm verify:dev
docker compose ps
```

期望：

- `postgres` 为 healthy
- `redis` 为 healthy
- `minio` 为 healthy 或 running

`pnpm verify:dev` 会启动中间件、等待健康、执行 `pnpm db:push` 和 `pnpm db:seed`。如果 API 没有启动，它只会提示先运行 `pnpm dev`，不会把 API 未启动误判为数据库失败。

如果镜像拉取遇到 `EOF` 或 registry 访问失败，可临时覆盖镜像来源：

```bash
POSTGRES_IMAGE=postgres:13 \
MINIO_IMAGE=quay.io/minio/minio:RELEASE.2024-12-18T13-15-44Z \
NGINX_IMAGE=public.ecr.aws/nginx/nginx:1.27-alpine \
pnpm verify:dev
```

## 3. 数据库初始化

通常已由 `pnpm verify:dev` 自动完成。需要单独执行时：

```bash
pnpm db:push
pnpm db:seed
```

期望输出包含：

```text
Seed completed
Admin: admin@example.com / Admin123456!
Student: student@example.com / Student123456!
```

## 4. 本地前后台联调

```bash
pnpm dev
```

访问：

- 用户端：http://localhost:3000/login
- 管理端：http://localhost:3001/admin/login
- Swagger：http://localhost:4000/swagger
- Health：http://localhost:4000/health/ready
- Metrics：http://localhost:4000/metrics

手工验收：

- 学生可登录 `student@example.com / Student123456!`
- 可进入学习中心、课程详情、章节详情
- 可点击“标记完成”
- 可进入在线考试、开始考试、提交试卷、查看结果
- 可进入错题本
- 管理员可登录 `admin@example.com / Admin123456!`
- 管理端可查看用户、角色、课程、题库、试卷、审计、健康页

## 5. E2E 自动化

确保 `pnpm dev` 正在运行，另开终端执行：

```bash
pnpm verify:e2e
```

覆盖：

- 学生登录
- 查看课程
- 进入章节
- 完成章节
- 开始并提交考试
- 查看错题
- 管理员登录
- 后台创建课程、章节、题目、试卷

## 6. API Integration

确保 PostgreSQL 和 Redis 已启动，且 `.env` 指向本地中间件。通常 `pnpm verify:e2e` 已包含 API integration tests；需要单独执行时：

```bash
pnpm --filter @md-learning/api test:e2e
```

覆盖：

- 未登录拒绝
- 学生不能访问 admin API
- 学生不能访问他人考试记录
- refresh token rotation 与复用检测
- 禁用用户不能登录，已签发 token 也失效

## 7. Docker 全栈验收

```bash
pnpm verify:docker
docker compose exec api npx prisma db push
docker compose exec api npx prisma db seed
docker compose ps
```

访问 Nginx：

- 用户端：http://localhost:8080
- 管理端：http://localhost:8080/admin/login
- Swagger：http://localhost:8080/swagger

HA 演示：

```bash
docker compose -f docker-compose.yml -f docker-compose.ha.yml up -d --scale api=2
docker compose ps api
```

## 8. 常见故障

- `Cannot connect to Docker daemon`：启动 Docker Desktop 后重试。
- `DATABASE_URL not found`：确认根目录存在 `.env`，并由 `.env.example` 复制。
- `P1001 Can't reach database server`：确认 `docker compose up -d postgres` 已完成且 healthy。
- `node:22-alpine` 拉取失败：先运行 `docker pull node:22-alpine` 定位网络问题；在 Docker Desktop 配置适合当前网络的 registry mirror，或通过 `NODE_IMAGE=<reachable-node-22-alpine-image>` 覆盖基础镜像。
- 镜像拉取 `EOF`：换网络或用 `.env.docker` 中的 `NODE_IMAGE`、`POSTGRES_IMAGE`、`REDIS_IMAGE`、`MINIO_IMAGE`、`NGINX_IMAGE` 指定当前网络可访问的等价镜像。不要把私有 registry 写入仓库。
- 前端请求 401：确认登录后 localStorage 有 access token，或重新登录。
- 前端请求 CORS 报错：确认访问地址在 `CORS_ORIGINS` 中。
- MinIO 上传失败：先执行 `infra/scripts/create-minio-bucket.sh` 创建 bucket。
