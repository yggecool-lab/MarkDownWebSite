# Architecture

本项目采用前后台分离的 monorepo 架构。用户端、管理端和 API 独立部署，Nginx 作为统一入口。

## Runtime

- Web：面向学员，提供学习、练习、考试、错题、记录。
- Admin：面向管理员、讲师、审计员，提供内容管理和运营分析。
- API：NestJS REST API，统一认证、授权、业务逻辑、审计和 OpenAPI。
- PostgreSQL：核心业务数据。
- Redis：缓存、限流、队列。
- BullMQ：异步任务，包含考试分析、学习聚合、邮件 mock。
- MinIO：本地 S3-compatible 对象存储。

## Request Flow

1. Nginx 接收请求并转发到 Web/Admin/API。
2. API 通过 requestId 记录结构化日志。
3. JwtAuthGuard 校验登录态，PermissionsGuard 校验后台权限。
4. DTO + ValidationPipe 校验输入。
5. Service 访问 Prisma，写操作记录 AuditLog。
6. 考试提交等事件进入 BullMQ 异步处理。

## Scalability

`docker-compose.ha.yml` 展示 API 多副本扩展。生产环境可以迁移到 Kubernetes：

- API 无状态横向扩容。
- PostgreSQL 使用托管服务或主从架构。
- Redis 使用哨兵或云托管 Redis。
- MinIO 替换为 S3、OSS、COS 等兼容服务。
