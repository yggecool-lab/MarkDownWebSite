import { expect, test } from '@playwright/test';

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

test.describe('student learning flow', () => {
  test('logs in, studies a chapter, submits an exam, and reviews wrong questions', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: '登录' }).click();
    await expect(page.getByRole('heading', { name: '学习总览' })).toBeVisible();

    await page.getByRole('link', { name: '学习中心' }).first().click();
    await expect(page.getByRole('heading', { name: '学习中心' })).toBeVisible();
    await page.locator('a[href^="/courses/"]').filter({ hasText: 'MD培训课堂' }).first().click();
    await expect(page.getByText('章节目录')).toBeVisible();
    await page.getByText('第 1 章：Markdown 基础语法').click();
    await expect(page.getByRole('heading', { name: 'Markdown 基础语法' })).toBeVisible();
    await page.getByRole('button', { name: /标记完成/ }).click();
    await expect(page.getByText('上次位置')).toBeVisible();

    await page.goto('/exams');
    await expect(page.getByRole('heading', { name: '在线考试' })).toBeVisible();
    await page.getByRole('link', { name: '开始考试' }).first().click();
    await expect(page.getByRole('button', { name: '提交试卷' })).toBeVisible();
    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: '提交试卷' }).click();
    await expect(page.getByText('考试结果')).toBeVisible();

    await page.goto('/wrong-questions');
    await expect(page.getByRole('heading', { name: '错题本' })).toBeVisible();
    await expect(page.getByText(/错误次数|暂无错题/).first()).toBeVisible();
  });
});

test.describe('admin content creation through back office API', () => {
  test('logs in as admin and creates course, chapter, question, and paper', async ({
    page,
    request,
  }) => {
    await page.goto('http://localhost:3001/admin/login');
    await page.getByRole('button', { name: '登录后台' }).click();
    await expect(page.getByRole('heading', { name: '管理首页' })).toBeVisible();

    const token = await page.evaluate(() => localStorage.getItem('adminAccessToken'));
    expect(token).toBeTruthy();
    const suffix = Date.now();

    const courseResponse = await request.post(`${apiUrl}/admin/courses`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: `E2E 课程 ${suffix}`,
        slug: `e2e-course-${suffix}`,
        summary: 'E2E 创建课程',
        status: 'PUBLISHED',
        tags: ['e2e'],
      },
    });
    expect(courseResponse.ok()).toBeTruthy();
    const course = (await courseResponse.json()).data;

    const chapterResponse = await request.post(`${apiUrl}/admin/courses/${course.id}/chapters`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        title: `E2E 章节 ${suffix}`,
        slug: `e2e-chapter-${suffix}`,
        markdown: '# E2E 章节\n\n用于端到端验收。',
        summary: 'E2E 章节',
        status: 'PUBLISHED',
        order: 99,
      },
    });
    expect(chapterResponse.ok()).toBeTruthy();
    const chapter = (await chapterResponse.json()).data;

    const questionResponse = await request.post(`${apiUrl}/admin/questions`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        courseId: course.id,
        chapterId: chapter.id,
        type: 'SINGLE',
        difficulty: 'EASY',
        stem: `E2E 题目 ${suffix}`,
        answer: ['A'],
        explanation: 'A 是正确答案',
        options: [
          { label: 'A', content: '正确', isCorrect: true },
          { label: 'B', content: '错误', isCorrect: false },
        ],
      },
    });
    expect(questionResponse.ok()).toBeTruthy();
    const question = (await questionResponse.json()).data;

    const paperResponse = await request.post(`${apiUrl}/admin/papers`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        courseId: course.id,
        title: `E2E 试卷 ${suffix}`,
        description: 'E2E 创建试卷',
        durationMin: 10,
        passScore: 10,
        questionIds: [question.id],
      },
    });
    expect(paperResponse.ok()).toBeTruthy();

    await page.goto('http://localhost:3001/admin/courses');
    await expect(page.getByText(`E2E 课程 ${suffix}`)).toBeVisible();
  });
});
