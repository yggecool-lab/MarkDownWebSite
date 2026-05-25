# API

Swagger 文档启动 API 后访问：

```text
http://localhost:4000/swagger
```

核心分组：

- Auth：注册、登录、刷新、退出、修改密码、重置密码、当前用户。
- Courses：课程、章节、进度、收藏。
- Practice：练习提交、我的练习。
- Exams：试卷、开始考试、暂存答案、提交、考试记录。
- Wrong Questions：我的错题、复习、标记掌握。
- Dashboard：个人看板、管理看板。
- Admin：用户、角色、课程、章节、题库、试卷、记录、配置、审计、分析。

统一响应：

```json
{
  "requestId": "uuid",
  "data": {}
}
```

统一错误：

```json
{
  "requestId": "uuid",
  "error": {
    "statusCode": 400,
    "path": "/auth/login",
    "message": "Invalid credentials"
  }
}
```
