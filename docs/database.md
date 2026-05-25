# Database

数据库使用 PostgreSQL + Prisma。

## Core Models

- 用户与权限：`User`、`Role`、`Permission`、`UserRole`、`RolePermission`。
- 鉴权会话：`Session`、`RefreshToken`、`PasswordResetToken`。
- 内容：`Course`、`Chapter`、`ChapterVersion`、`KnowledgePoint`。
- 题库考试：`Question`、`QuestionOption`、`ExamPaper`、`ExamPaperQuestion`、`ExamRule`、`ExamAttempt`、`ExamAnswer`。
- 学习：`LearningProgress`、`LearningEvent`、`PracticeSubmission`、`WrongQuestion`。
- 激励：`Badge`、`UserBadge`、`LevelRule`、`UserPointLog`。
- 系统：`Favorite`、`UploadFile`、`SystemConfig`、`AuditLog`。

## Local Migration

开发环境推荐：

```bash
pnpm db:generate
pnpm db:push
pnpm db:seed
```

生产环境推荐使用 Prisma migration：

```bash
pnpm --filter @md-learning/api prisma migrate dev --name init
pnpm --filter @md-learning/api prisma migrate deploy
```

所有核心表包含 `id`、`createdAt`、`updatedAt`，内容与用户等高风险表包含 `deletedAt` 软删除字段。
