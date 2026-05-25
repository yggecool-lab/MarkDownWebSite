# Vibe Coding Guide

本项目适合作为工程化 vibe coding 示范：

1. 先定义产品边界：学习、练习、考试、错题、后台内容管理。
2. 再定义企业约束：认证、RBAC、审计、可观测、容器化、CI。
3. 用 Prisma schema 锁定业务模型。
4. 用 seed 固化演示数据，确保任何人 clone 后都能复现。
5. 前端先跑通核心路径，再逐步补交互细节。
6. 每次 AI 生成后执行 typecheck、lint、test 和本地启动验证。

建议提交顺序：

- `feat: bootstrap monorepo and infrastructure`
- `feat: implement api auth rbac and learning domain`
- `feat: implement web learning experience`
- `feat: implement admin console`
- `test: add ci and verification docs`
