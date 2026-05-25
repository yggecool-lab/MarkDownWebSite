# Security

## Implemented

- JWT access token + refresh token。
- Refresh token rotation，检测复用后撤销同 family token。
- argon2 密码 hash。
- 修改密码要求旧密码，并撤销历史 refresh token。
- 登录接口限流。
- 后台接口 RBAC。
- Helmet 安全响应头。
- CORS 白名单。
- DTO 校验与 Prisma 参数化查询降低注入风险。
- Markdown 服务端 sanitize，前端使用 rehype-sanitize。
- 上传文件类型和大小校验。
- 用户只能访问自己的考试、错题和学习记录。
- 管理操作写入 `AuditLog`，记录 actor/action/target。

## CSRF Strategy

当前 API 使用 Bearer token，不依赖浏览器自动携带 Cookie，CSRF 风险较低。若生产改为 HttpOnly Cookie，应启用 SameSite、CSRF token 和来源校验。

## XSS Strategy

Markdown 内容进入数据库后，API 返回前进行 sanitize；前端渲染时再次使用 rehype-sanitize。管理员内容编辑仍需保留审计和版本记录。
