import { PrismaClient, CourseStatus, Difficulty, QuestionType } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const permissions: Array<[string, string]> = [
  ['admin:access', '访问后台'],
  ['dashboard:admin', '查看管理看板'],
  ['user:manage', '管理用户'],
  ['role:manage', '管理角色权限'],
  ['course:manage', '管理课程章节'],
  ['question:manage', '管理题库'],
  ['paper:manage', '管理试卷'],
  ['exam:read', '查看考试记录'],
  ['analytics:read', '查看学习分析'],
  ['system:manage', '管理系统配置'],
  ['audit:read', '查看审计日志'],
];

const chapters = [
  {
    slug: 'markdown-foundation',
    title: '第 1 章：Markdown 基础语法',
    summary: '标题、段落、强调、引用与分隔线。',
    practicePrompt: '用 Markdown 写一段团队学习公告，至少包含二级标题、加粗、引用和列表。',
    markdown: `# Markdown 基础语法

Markdown 用纯文本表达结构，适合学习笔记、工程文档和知识库。

## 标题

使用 \`#\` 表示标题层级：

\`\`\`markdown
# 一级标题
## 二级标题
### 三级标题
\`\`\`

## 段落与强调

普通文本之间空一行形成段落。用 \`**加粗**\` 强调重点，用 \`*斜体*\` 标记补充说明。

> 企业文档优先追求可读、可维护和可检索。

---

完成本章后，你应该能写出结构清晰的 Markdown 笔记。`,
  },
  {
    slug: 'lists-and-tasks',
    title: '第 2 章：列表与任务清单',
    summary: '有序列表、无序列表、嵌套列表和任务列表。',
    practicePrompt: '写一份 Markdown 学习计划，包含 3 个阶段和任务勾选项。',
    markdown: `# 列表与任务清单

列表是培训资料中最常见的信息组织方式。

## 无序列表

- 学习语法
- 完成练习
- 参加考试

## 有序列表

1. 阅读章节
2. 提交练习
3. 复习错题

## 任务清单

- [x] 搭建学习环境
- [ ] 完成 Markdown 表格练习
- [ ] 通过在线考试`,
  },
  {
    slug: 'links-images',
    title: '第 3 章：链接、图片与资源引用',
    summary: '链接、图片、相对路径和资源管理规范。',
    practicePrompt: '创建一份资源索引，包含 2 个链接和 1 张图片引用说明。',
    markdown: `# 链接、图片与资源引用

链接使用 \`[文本](URL)\`，图片使用 \`![替代文本](URL)\`。

## 示例

\`\`\`markdown
[OpenAPI 文档](https://swagger.io/specification/)
![课程封面](/images/course-cover.png)
\`\`\`

资源引用要关注安全和可访问性：链接文本要明确，图片必须提供替代文本。`,
  },
  {
    slug: 'code-blocks',
    title: '第 4 章：代码块与语法高亮',
    summary: '行内代码、围栏代码块和工程文档示例。',
    practicePrompt: '写一个包含 TypeScript 函数和说明文字的 Markdown 片段。',
    markdown: `# 代码块与语法高亮

行内代码适合短标识，例如 \`pnpm dev\`。

围栏代码块适合展示完整示例：

\`\`\`ts
export function sum(a: number, b: number) {
  return a + b;
}
\`\`\`

工程文档应标注语言，便于高亮、复制和自动检查。`,
  },
  {
    slug: 'tables',
    title: '第 5 章：表格',
    summary: '用表格表达对比、清单和配置项。',
    practicePrompt: '写一个课程配置表，包含字段名、类型、说明三列。',
    markdown: `# 表格

表格适合结构化信息。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| title | string | 课程标题 |
| status | enum | 草稿、发布、下线 |
| order | number | 排序值 |

保持表格列数克制，过宽内容应拆成小节。`,
  },
  {
    slug: 'toc-and-doc-structure',
    title: '第 6 章：目录与文档结构',
    summary: '用标题层级生成 TOC，让长文档可导航。',
    practicePrompt: '设计一份 README 目录，覆盖启动、测试、部署和安全。',
    markdown: `# 目录与文档结构

长文档需要稳定的标题层级。

## 推荐结构

1. 背景与目标
2. 快速启动
3. 核心流程
4. 常见问题

不要跳级使用标题。良好的结构能让 TOC、搜索和知识库索引更准确。`,
  },
  {
    slug: 'mermaid-diagrams',
    title: '第 7 章：Mermaid 图表',
    summary: '用 Mermaid 表达流程图和架构图。',
    practicePrompt: '画一个学习流程 Mermaid 图：登录、选择课程、学习章节、考试、复习错题。',
    markdown: `# Mermaid 图表

Mermaid 可以用文本生成图表。

\`\`\`mermaid
flowchart LR
  A[登录] --> B[学习中心]
  B --> C[章节学习]
  C --> D[即时练习]
  D --> E[在线考试]
  E --> F[错题复习]
\`\`\`

图表应该服务于理解，不要替代清晰文字。`,
  },
  {
    slug: 'enterprise-markdown',
    title: '第 8 章：企业级 Markdown 规范',
    summary: '安全渲染、版本管理、审核发布和知识沉淀。',
    practicePrompt: '写一份企业 Markdown 发布规范，包含安全、审核、版本和归档。',
    markdown: `# 企业级 Markdown 规范

企业平台中的 Markdown 不只是文本，还涉及权限、安全、版本和审计。

## 必备要求

- 内容草稿、发布、下线状态清晰
- 变更保留版本记录
- 渲染时进行 sanitize，防止 XSS
- 关键操作写入审计日志
- 图片和附件进入对象存储

## 发布流程

\`\`\`mermaid
sequenceDiagram
  author->>teacher: 提交章节草稿
  teacher->>api: 审核并发布
  api->>audit: 写入审计日志
  student->>web: 阅读已发布内容
\`\`\``,
  },
];

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.examAnswer.deleteMany();
  await prisma.examAttempt.deleteMany();
  await prisma.wrongQuestion.deleteMany();
  await prisma.examPaperQuestion.deleteMany();
  await prisma.examPaper.deleteMany();
  await prisma.questionKnowledgePoint.deleteMany();
  await prisma.questionOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.knowledgePoint.deleteMany();
  await prisma.practiceSubmission.deleteMany();
  await prisma.learningEvent.deleteMany();
  await prisma.learningProgress.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.chapterVersion.deleteMany();
  await prisma.chapter.deleteMany();
  await prisma.course.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.levelRule.deleteMany();
  await prisma.userPointLog.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.session.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.userRole.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.systemConfig.deleteMany();

  for (const [code, name] of permissions) {
    await prisma.permission.create({ data: { code, name } });
  }

  const allPermissions = await prisma.permission.findMany();
  const permissionIds: Record<string, string> = Object.fromEntries(
    allPermissions.map((item) => [item.code, item.id]),
  );

  const roleDefinitions = [
    { code: 'super_admin', name: '超级管理员', permissions: permissions.map(([code]) => code) },
    {
      code: 'admin',
      name: '管理员',
      permissions: permissions.map(([code]) => code).filter((code) => code !== 'role:manage'),
    },
    {
      code: 'teacher',
      name: '讲师',
      permissions: [
        'admin:access',
        'dashboard:admin',
        'course:manage',
        'question:manage',
        'paper:manage',
        'exam:read',
        'analytics:read',
      ],
    },
    { code: 'student', name: '学员', permissions: [] },
    {
      code: 'auditor',
      name: '审计员',
      permissions: ['admin:access', 'audit:read', 'analytics:read'],
    },
  ];

  for (const roleDefinition of roleDefinitions) {
    await prisma.role.create({
      data: {
        code: roleDefinition.code,
        name: roleDefinition.name,
        permissions: {
          create: roleDefinition.permissions.map((code) => ({
            permissionId: permissionIds[code] as string,
          })),
        },
      },
    });
  }

  const roles: Record<string, { id: string }> = Object.fromEntries(
    (await prisma.role.findMany()).map((role) => [role.code, role]),
  );
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: '平台管理员',
      passwordHash: await argon2.hash('Admin123456!'),
      roles: { create: { roleId: roles.super_admin!.id } },
    },
  });
  const student = await prisma.user.create({
    data: {
      email: 'student@example.com',
      name: '示范学员',
      passwordHash: await argon2.hash('Student123456!'),
      roles: { create: { roleId: roles.student!.id } },
    },
  });

  const course = await prisma.course.create({
    data: {
      title: 'MD培训课堂',
      slug: 'md-learning-classroom',
      summary: '从 Markdown 基础到企业级知识库规范的系统课程。',
      description: '升级自静态版 MD 学习课堂，覆盖学习、练习、考试、错题和学习记录。',
      status: CourseStatus.PUBLISHED,
      tags: ['Markdown', '工程文档', '知识库'],
      order: 1,
    },
  });

  const createdChapters: Array<{ id: string }> = [];
  for (const [index, chapter] of chapters.entries()) {
    const created = await prisma.chapter.create({
      data: {
        courseId: course.id,
        title: chapter.title,
        slug: chapter.slug,
        summary: chapter.summary,
        markdown: chapter.markdown,
        practicePrompt: chapter.practicePrompt,
        status: CourseStatus.PUBLISHED,
        order: index + 1,
        estimatedMinutes: 12,
        revisions: {
          create: {
            title: chapter.title,
            markdown: chapter.markdown,
            version: 1,
            note: 'seed initial content',
          },
        },
      },
    });
    createdChapters.push(created);
    await prisma.knowledgePoint.create({
      data: {
        courseId: course.id,
        chapterId: created.id,
        name: chapter.title.replace(/^第 \\d+ 章：/, ''),
      },
    });
  }

  const q1 = await prisma.question.create({
    data: {
      courseId: course.id,
      chapterId: createdChapters[0]!.id,
      type: QuestionType.SINGLE,
      difficulty: Difficulty.EASY,
      stem: 'Markdown 中用于表示二级标题的语法是？',
      answer: ['B'],
      explanation: '二级标题使用两个 # 号。',
      options: {
        create: [
          { label: 'A', content: '# 标题', isCorrect: false, order: 1 },
          { label: 'B', content: '## 标题', isCorrect: true, order: 2 },
          { label: 'C', content: '### 标题', isCorrect: false, order: 3 },
          { label: 'D', content: '**标题**', isCorrect: false, order: 4 },
        ],
      },
    },
  });
  const q2 = await prisma.question.create({
    data: {
      courseId: course.id,
      chapterId: createdChapters[1]!.id,
      type: QuestionType.MULTI,
      difficulty: Difficulty.MEDIUM,
      stem: '以下哪些属于 Markdown 列表能力？',
      answer: ['A', 'B', 'C'],
      explanation: 'Markdown 支持无序列表、有序列表和任务清单。',
      options: {
        create: [
          { label: 'A', content: '无序列表', isCorrect: true, order: 1 },
          { label: 'B', content: '有序列表', isCorrect: true, order: 2 },
          { label: 'C', content: '任务清单', isCorrect: true, order: 3 },
          { label: 'D', content: '数据库索引', isCorrect: false, order: 4 },
        ],
      },
    },
  });
  const q3 = await prisma.question.create({
    data: {
      courseId: course.id,
      chapterId: createdChapters[6]!.id,
      type: QuestionType.JUDGE,
      difficulty: Difficulty.EASY,
      stem: 'Mermaid 可以用文本描述流程图。',
      answer: ['true'],
      explanation: 'Mermaid 的核心价值是用文本生成图表。',
      options: {
        create: [
          { label: 'true', content: '正确', isCorrect: true, order: 1 },
          { label: 'false', content: '错误', isCorrect: false, order: 2 },
        ],
      },
    },
  });
  const q4 = await prisma.question.create({
    data: {
      courseId: course.id,
      chapterId: createdChapters[7]!.id,
      type: QuestionType.SHORT,
      difficulty: Difficulty.HARD,
      stem: '简述企业平台渲染 Markdown 时为什么需要 sanitize。',
      answer: ['sanitize'],
      explanation: 'sanitize 能移除危险 HTML 和脚本，降低 XSS 风险。',
      score: 10,
    },
  });

  await prisma.examPaper.create({
    data: {
      courseId: course.id,
      title: 'Markdown 企业应用入门考试',
      description: '覆盖 Markdown 基础、列表、Mermaid 与安全规范。',
      durationMin: 30,
      passScore: 24,
      maxAttempts: 0,
      status: CourseStatus.PUBLISHED,
      questions: {
        create: [
          { questionId: q1.id, score: 8, order: 1 },
          { questionId: q2.id, score: 8, order: 2 },
          { questionId: q3.id, score: 8, order: 3 },
          { questionId: q4.id, score: 10, order: 4 },
        ],
      },
    },
  });

  await prisma.badge.createMany({
    data: [
      {
        code: 'first_exam',
        name: '首次考试',
        description: '完成第一次在线考试',
        icon: 'GraduationCap',
      },
      { code: 'perfect_score', name: '满分达人', description: '考试获得满分', icon: 'Trophy' },
      {
        code: 'seven_days',
        name: '连续学习 7 天',
        description: '连续 7 天产生学习记录',
        icon: 'Flame',
      },
    ],
  });

  await prisma.levelRule.createMany({
    data: [
      { level: 1, minXp: 0, title: '入门学员' },
      { level: 2, minXp: 100, title: '进阶学员' },
      { level: 3, minXp: 300, title: '文档能手' },
      { level: 4, minXp: 800, title: '知识库专家' },
    ],
  });

  await prisma.systemConfig.createMany({
    data: [
      {
        key: 'site',
        category: 'general',
        public: true,
        value: { name: 'MD培训课堂', logo: '', brandColor: '#0ea5a4' },
      },
      { key: 'register', category: 'auth', public: true, value: { enabled: true } },
      {
        key: 'passwordPolicy',
        category: 'security',
        public: false,
        value: { minLength: 8, requireSymbol: true },
      },
      {
        key: 'pointRules',
        category: 'gamification',
        public: false,
        value: { chapterComplete: 10, passExam: 30, wrongReview: 5 },
      },
    ],
  });

  await prisma.learningProgress.create({
    data: {
      userId: student.id,
      courseId: course.id,
      chapterId: createdChapters[0]!.id,
      completed: true,
      completedAt: new Date(),
      durationSeconds: 900,
    },
  });

  console.log('Seed completed');
  console.log('Admin: admin@example.com / Admin123456!');
  console.log('Student: student@example.com / Student123456!');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
