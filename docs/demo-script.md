# Demo Script

本脚本用于 10-15 分钟技术演示，展示 MD Learning Enterprise 作为 vibe coding 企业级工程示范项目的产品能力、工程结构和交付质量。

## 0. 演示前准备

建议提前完成安装、数据库初始化和种子数据，避免把等待时间留给观众。

```bash
cp .env.example .env
pnpm install
pnpm verify:dev
pnpm verify:quality
pnpm dev
```

另开终端预热 E2E：

```bash
pnpm verify:e2e
```

准备访问地址：

- 用户端：http://localhost:3000/login
- 管理端：http://localhost:3001/admin/login
- Swagger：http://localhost:4000/swagger
- Health：http://localhost:4000/health/ready
- MinIO Console：http://localhost:9001

默认账号：

- 学员：`student@example.com` / `Student123456!`
- 管理员：`admin@example.com` / `Admin123456!`

## 1. 开场：项目定位，约 1 分钟

介绍项目目标：

- 从静态 Markdown 学习页面升级为前后台分离系统。
- 使用 Next.js、NestJS、Prisma、PostgreSQL、Redis、MinIO、Nginx、Docker Compose。
- 覆盖登录鉴权、RBAC、审计、Swagger、E2E、CI、可观测和部署脚本。

打开 README，指出 monorepo 结构：

- `apps/web` 用户端。
- `apps/admin` 管理端。
- `apps/api` 后端 API。
- `packages/*` 共享包。
- `infra/*` 部署、Nginx、脚本。
- `docs/*` 架构、安全、数据库、验收与演示文档。

## 2. 用户端演示，约 4 分钟

打开 http://localhost:3000/login。

1. 使用学员账号登录。
2. 进入 Dashboard，展示学习总览、进度、考试、错题等汇总卡片。
3. 点击学习中心，进入课程列表。
4. 打开 `MD培训课堂`，展示章节目录。
5. 进入第一章，展示 Markdown 正文、代码块、目录和章节内容。
6. 点击“标记完成”，展示学习进度写入。
7. 进入在线考试，选择试卷并开始考试。
8. 提交试卷，展示分数、正确率、用时和错题解析。
9. 进入错题本，展示错题自动收集、错误次数和掌握状态。

讲解点：

- 学习进度、考试记录和错题不再保存在 localStorage，而是数据库驱动。
- 前端使用统一 API client、token 鉴权和响应状态处理。
- Markdown 内容来自后台配置，适合持续运营课程。

## 3. 后台管理演示，约 3 分钟

打开 http://localhost:3001/admin/login。

1. 使用管理员账号登录。
2. 进入管理首页，展示用户数、课程数、考试数、活跃度、通过率等概览。
3. 打开课程管理，展示课程列表、搜索和管理入口。
4. 进入章节管理，展示章节列表和 Markdown 内容维护入口。
5. 打开题库管理，展示题型、难度、答案和解析字段。
6. 打开试卷管理，展示试卷、时长、及格线和题目关联。
7. 打开审计日志，说明后台写操作会记录 actor、action、target、ip、userAgent。

讲解点：

- 后台路由独立于用户端 app。
- 后台 API 使用 RBAC 权限点，不只是前端隐藏菜单。
- 课程、章节、题库和试卷构成完整内容运营闭环。

## 4. API 与数据模型演示，约 2 分钟

打开 Swagger：http://localhost:4000/swagger。

展示模块：

- Auth：登录、刷新、退出、改密、重置密码。
- Courses 和 Chapters：课程、章节、收藏、进度。
- Exams：开始考试、暂存答案、提交、结果。
- Wrong Questions：错题复习和掌握状态。
- Admin：用户、课程、题库、试卷、审计、分析。

打开 Prisma schema：

```bash
code apps/api/prisma/schema.prisma
```

讲解点：

- User、Role、Permission、Session、RefreshToken 支撑登录和 RBAC。
- Course、Chapter、Question、ExamPaper、ExamAttempt 支撑学习和考试。
- WrongQuestion、LearningProgress、LearningEvent 支撑学习分析。
- AuditLog、UploadFile、SystemConfig 支撑企业后台治理。

## 5. 工程能力演示，约 3 分钟

展示质量脚本：

```bash
pnpm verify:quality
pnpm verify:e2e
```

说明：

- `verify:quality` 覆盖 typecheck、lint、unit/API tests、build。
- `verify:e2e` 会先检查 api/web/admin 是否可访问，再跑 API integration、web E2E、admin E2E。
- API integration 覆盖未登录拒绝、学生禁止访问 admin、禁止访问他人考试、refresh rotation、禁用用户拒绝登录。
- Playwright 覆盖学员学习考试闭环和后台创建课程、章节、题目、试卷。

展示 Docker Compose：

```bash
docker compose ps
docker compose config --quiet
```

讲解点：

- Nginx 统一入口，转发用户端、管理端、API 和 Swagger。
- Redis 用于缓存、限流和 BullMQ 队列。
- MinIO 作为 S3-compatible 对象存储。
- PostgreSQL 有 healthcheck。
- `docker-compose.ha.yml` 展示 API 多副本横向扩展方式。

展示 CI：

```bash
code .github/workflows/ci.yml
```

讲解点：

- CI 覆盖 install、Prisma、lint、typecheck、test、build 和 Docker build。
- 本地脚本与 CI 命令保持一致，降低“本地能跑，CI 失败”的概率。

## 6. Docker Registry 备用说明，约 1 分钟

如果现场网络无法拉取 Docker Hub 镜像，按以下降级路径处理：

```bash
docker pull node:22-alpine
cp .env.docker.example .env.docker
NODE_IMAGE=<reachable-node-22-alpine-image> pnpm verify:docker
```

说明：

- `NODE_IMAGE` 只改变 Docker build 基础镜像，不改变应用架构。
- `POSTGRES_IMAGE`、`REDIS_IMAGE`、`MINIO_IMAGE`、`NGINX_IMAGE` 可在 `.env.docker` 中按需覆盖。
- 不把私有镜像源写入仓库，避免泄露内部 registry 信息。
- Docker Desktop registry mirror 应在本机 Docker 设置中配置，而不是写死到代码库。

## 7. 收束，约 1 分钟

总结项目价值：

- 产品上覆盖学习、练习、考试、错题、后台运营和分析。
- 技术上覆盖前后台分离、REST API、数据库建模、鉴权权限、队列、对象存储、可观测和部署。
- 工程上具备脚本化验收、E2E、CI、Docker Compose 和文档，适合作为企业级 vibe coding 示范项目。
