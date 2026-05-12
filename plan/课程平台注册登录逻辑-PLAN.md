# 课程平台注册登录逻辑

## Summary
把当前“前端切身份 + 后端 dev token”的演示式鉴权，升级为真实账号体系。保留 `teacher/admin/student` 角色分层，但注册只开放给学生，教师和管理员由后台建号。

## Key Changes
- 后端新增 `POST /api/auth/register`、`POST /api/auth/login`、`POST /api/auth/logout`、`GET /api/me`。
- `users.password_hash` 存加盐哈希，登录时只做哈希校验，不保存明文密码。
- 登录成功后返回 `JWT Bearer token`，前端放到 `localStorage`，请求统一带 `Authorization: Bearer ...`。
- 首屏先走“登录门”，未登录不能进课程列表；登录后再按角色进入对应导航和权限。
- 继续沿用现有 `users / submissions / download_logs` 关系，角色权限仍按 `teacher/admin/student` 控制课程、作业、后台能力。
- 保留 `ALLOW_DEV_AUTH` 作为本地开发兜底，但正式流程默认走真实账号。

## Test Plan
- 注册成功后能登录并拿到 `/api/me` 的当前用户信息。
- 重复邮箱、弱密码、错误密码、停用账号都要拦截。
- 学生只能访问学生区；教师/管理员权限接口仍受角色约束。
- 退出后 token 清空，再访问受限接口应返回 401。

## Assumptions
- 仅学生可自助注册。
- 采用 JWT，不上服务端 session 表。
- 这是在当前项目的课程资源平台场景下做的登录门，不做复杂的第三方登录或邮箱验证。
