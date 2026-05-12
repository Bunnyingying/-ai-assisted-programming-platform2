# Backend Skeleton

可运行的 Node.js + PostgreSQL 后端骨架，直接对应当前课程平台 PRD。

## 已实现

- PostgreSQL 连接池与仓储层
- 课程列表 / 课程详情
- 资源详情 / 下载登记 / HTML 运行信息
- 作业详情 / 文本、链接、文件提交
- 后台仪表盘与基础 CRUD 骨架
- 前端静态站点托管
- 课程资源静态映射
  - `/files/*`
  - `/runtime/*`
  - `/media/*`
  - `/uploads/*`

## 启动

1. 准备 PostgreSQL 并执行：
   - `D:\ai-assisted-programming\001_init_schema.up.sql`
   - `D:\ai-assisted-programming\seed.sql`
   - `D:\ai-assisted-programming\seed-full-metadata.sql`
2. 复制 `.env.example` 为本地环境变量配置。
3. 执行：

```bash
npm start
```

启动后访问：

- `http://localhost:3001/`
- `http://localhost:3001/api/health`

## 认证说明

当前后端默认使用真实账号登录：

- `POST /api/auth/register`：仅学生可自助注册
- `POST /api/auth/login`：邮箱 + 密码登录，返回 JWT Bearer token
- `POST /api/auth/logout`：退出登录
- `GET /api/me`：返回当前登录用户

默认种子账号：

- `admin@example.com` / `Admin123!`
- `teacher@example.com` / `Teacher123!`
- `student@example.com` / `Student123!`

`ALLOW_DEV_AUTH=true` 时仍兼容旧的开发 token 或 `x-dev-user-id` 头，但不再在“无 token”时自动放行学生身份。
