# Architecture Decisions

本文件用 ADR（Architecture Decision Record）格式记录关键技术决策。每条 ADR 包含状态、背景、决策、后果和替代方案。

## ADR-001: Monorepo + pnpm + Turborepo

**状态**：Accepted

**背景**：项目同时包含用户端、管理端、API、共享 UI、共享类型、配置和部署脚本。需要统一依赖管理、跨包类型复用、批量执行质量命令，并保持 GitHub 项目结构清晰。

**决策**：采用 pnpm workspace 管理 monorepo，使用 Turborepo 编排 `dev`、`build`、`lint`、`typecheck`、`test`、`test:e2e` 等任务。

**后果**：依赖安装更快，包之间的引用更明确，CI 和本地命令保持一致。代价是初学者需要理解 workspace filter、turbo pipeline 和包边界。

**替代方案**：单仓多目录但不用 workspace；Nx；独立多仓库。单仓无 workspace 会增加重复配置，Nx 更重，多仓库不利于当前示范项目的一次性验收。

## ADR-002: Next.js 用户端/Admin 与 NestJS API 分离

**状态**：Accepted

**背景**：平台需要同时支持学习端体验、后台管理体验和独立 API 能力。后台权限边界应清晰，API 也需要 Swagger、RBAC、审计、限流和可观测能力。

**决策**：用户端使用独立 Next.js app，管理端使用独立 Next.js app，后端 API 使用 NestJS。三者在 monorepo 内协作，通过 REST API 通信。

**后果**：前后台 UI 可以独立演进，API 可单独部署和横向扩展，权限逻辑集中在 NestJS。代价是本地开发需要同时启动三个服务，并处理 CORS、token 和环境变量一致性。

**替代方案**：单个 Next.js app 同时承载页面和 API；BFF 聚合服务；纯 NestJS SSR。单 Next.js 简化启动但弱化后端工程展示，BFF 会增加层次，NestJS SSR 不适合当前前后台分离目标。

## ADR-003: Prisma + PostgreSQL

**状态**：Accepted

**背景**：课程、章节、题库、试卷、考试记录、错题、学习进度、RBAC、审计日志之间关系复杂，需要明确 schema、外键、索引和类型安全查询。

**决策**：使用 Prisma 作为 ORM 和 schema 管理工具，PostgreSQL 作为主数据库。

**后果**：数据模型可读性好，TypeScript 类型推导完整，`db:push` 和 seed 便于本机演示。生产迁移时需要从 `db push` 转向正式 migration 流程，并管理 Prisma 版本升级。

**替代方案**：TypeORM、MikroORM、Drizzle、手写 SQL。TypeORM 装饰器模式适合 NestJS 但迁移体验较重，Drizzle 更轻但生成复杂关系查询成本更高，手写 SQL 对示范项目效率较低。

## ADR-004: Redis + BullMQ

**状态**：Accepted

**背景**：系统需要缓存、限流、会话相关能力，并预留考试提交后异步分析、学习统计聚合和邮件 mock 队列。

**决策**：使用 Redis 作为缓存和队列底座，BullMQ 作为任务队列。

**后果**：本机 Docker Compose 可快速演示异步架构，未来可把耗时统计和通知从请求链路中剥离。代价是需要维护 Redis 健康检查、队列失败重试和幂等策略。

**替代方案**：内存队列、RabbitMQ、Kafka、PostgreSQL job table。内存队列不可靠，Kafka 对当前场景过重，RabbitMQ 可靠但示范成本更高，PostgreSQL job table 简化依赖但吞吐和队列生态较弱。

## ADR-005: MinIO / S3-Compatible Storage

**状态**：Accepted

**背景**：课程封面、附件、导入导出文件等对象数据不应直接放入数据库。生产环境常用 S3 或兼容协议对象存储。

**决策**：本机使用 MinIO，并把存储服务抽象为 S3-compatible endpoint。

**后果**：开发环境可以完整演示上传、bucket、访问 URL 和对象存储配置；生产迁移到 S3、OSS、COS 等服务时主要调整环境变量。代价是 Docker Compose 多一个服务，首次启动需要 bucket 初始化。

**替代方案**：本地文件系统、数据库 bytea、直接绑定某云厂商 SDK。本地文件系统不利于横向扩展，数据库存大文件影响性能，绑定单厂商会降低可迁移性。

## ADR-006: JWT Access Token + Refresh Token Rotation

**状态**：Accepted

**背景**：平台需要支持登录、刷新、退出、会话管理、禁用用户即时失效和前后台访问控制。长期 access token 风险较高。

**决策**：使用短期 JWT access token 和 refresh token rotation。refresh token 存储 hash，刷新后轮换；检测到已撤销 refresh token 复用时撤销同一 token family。

**后果**：降低 token 泄露后的长期风险，支持会话撤销和禁用用户失效。代价是后端需要维护 Session/RefreshToken 状态，前端需要处理刷新失败后的重新登录。

**替代方案**：纯 session cookie、长期 JWT、OAuth/OIDC 外部身份提供商。纯 session cookie 简化撤销但跨端 API 示例不够直观，长期 JWT 安全性较弱，OIDC 更生产化但超出本示范项目范围。

## ADR-007: RBAC 权限模型

**状态**：Accepted

**背景**：后台包含用户、角色、课程、题库、试卷、审计和系统配置等敏感操作，不能只依赖前端菜单隐藏。

**决策**：采用 User、Role、Permission、UserRole、RolePermission 的 RBAC 模型，NestJS Guard 在后端校验权限点。

**后果**：权限边界集中、可审计、可扩展，学生无法访问 admin API 或他人数据。代价是新增管理复杂度，需要维护权限点命名和角色授权。

**替代方案**：简单角色字段、ABAC、策略引擎。简单角色字段难以支撑细粒度后台权限，ABAC 更灵活但实现复杂，策略引擎适合更大规模组织。

## ADR-008: Markdown Sanitize 安全渲染

**状态**：Accepted

**背景**：课程内容来自后台 Markdown 编辑，存在 XSS 风险。学习端需要渲染代码块、表格、链接和图表，同时不能信任原始 HTML。

**决策**：Markdown 渲染前后执行安全处理，限制危险 HTML、脚本、事件属性和不可信 URL，前端以受控组件展示内容。

**后果**：保留 Markdown 学习体验，同时降低 XSS 风险。代价是部分高级 HTML 能力会被限制，需要在文档中明确支持范围。

**替代方案**：完全禁止 HTML、信任管理员输入、服务端预渲染白名单。完全禁止 HTML 最安全但表达力下降，信任输入风险过高，服务端预渲染仍需 sanitize。

## ADR-009: Docker Compose 做本机企业级架构演示

**状态**：Accepted

**背景**：项目需要在本机 Mac 上演示接近企业部署的组件组合，包括 PostgreSQL、Redis、MinIO、API、Web、Admin、Nginx 和 API 多副本示例。

**决策**：使用 Docker Compose 和 `docker-compose.ha.yml` 做本机企业级架构演示。

**后果**：上手成本低，适合教学、验收和 GitHub 展示；未来迁移到 Kubernetes 时可以复用服务边界和环境变量设计。代价是 Compose 不是生产级编排，registry 网络不稳定会影响镜像构建。

**替代方案**：纯本机进程、Kubernetes、Helm、Terraform。纯本机无法完整演示中间件拓扑，Kubernetes 对本项目阶段过重，Terraform 适合云资源而非本机演示。

## ADR-010: Playwright + API Integration Tests 做运行验收

**状态**：Accepted

**背景**：仅通过 typecheck、lint、unit test 无法证明登录、课程、章节、考试、错题和后台创建内容的运行链路可用，也无法覆盖越权风险。

**决策**：使用 API integration tests 覆盖鉴权和越权场景，使用 Playwright 覆盖用户端和管理端关键路径。

**后果**：运行级质量更可信，能尽早发现接口响应结构、页面跳转和权限边界问题。代价是 E2E 依赖本机服务和浏览器环境，执行时间比单元测试长。

**替代方案**：只做单元测试、只做手工验收、Postman collection。只做单元测试覆盖不到真实页面，手工验收不可重复，Postman 对 UI 行为无覆盖。

## ADR-011: Nginx 统一入口和未来高可用扩展

**状态**：Accepted

**背景**：本机演示需要一个统一入口展示用户端、管理端、API、Swagger，并为 API 多副本和未来高可用迁移保留路径。

**决策**：使用 Nginx 作为统一反向代理入口，转发 `/`、`/admin`、`/api`、`/swagger`，并在 HA compose 中保留 API 横向扩展示例。

**后果**：访问路径接近生产部署，前端可以通过同源 `/api` 访问后端，未来可引入负载均衡、TLS、压缩、缓存和灰度策略。代价是本地调试多了一层代理配置，需要保持 Docker 模式和 dev 模式 API URL 一致。

**替代方案**：前端直连 API、Traefik、Caddy、云负载均衡。前端直连不利于统一入口，Traefik/Caddy 自动化能力强但示范项目中 Nginx 更常见，云负载均衡不适合本机演示。
