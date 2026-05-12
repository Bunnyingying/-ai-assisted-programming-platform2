# ai-assisted-programming 项目整体分析

> 说明
> 1. 本文以当前仓库真实文件为准，不按最初 PRD 想象态描述。
> 2. `node_modules` 为第三方依赖，不纳入逐文件分析。
> 3. `course-sourse` 下课程资源文件数量较大、命名模式高度重复，因此采用“逐目录 + 逐课次 + 逐资源组”方式说明；核心代码、SQL、配置、分析文档则逐文件说明。

## 1. 项目定位

这个项目本质上是一个“AI 编程课程资源平台”原型，用来把本地离散的 11 课课程资源包平台化，形成一个可登录、可浏览、可检索、可预览、可下载、可提交作业、可按角色管理的教学资源系统。

从当前代码和文档来看，它不是一个通用在线 IDE，也不是完整 LMS，而是一个偏“课程资源整合 + 轻量作业流转 + 资源治理”的平台。项目的核心价值有三层：

1. 把 `course-sourse` 中原始课程包转成结构化课程与资源。
2. 给学生、教师、管理员提供不同入口和权限。
3. 用资源可见性与运行策略，解决“哪些资源适合前台展示、哪些 HTML 适合在线运行”的问题。

---

## 2. 项目当前已实现的功能

### 2.1 学生侧

1. 注册与登录
2. 课程列表浏览与关键词搜索
3. 课程详情查看
4. 资源详情查看
5. HTML / 图片 / 视频类资源预览
6. 单个资源下载
7. 查看我的下载记录
8. 提交作业
9. 查看我的作业提交记录

### 2.2 教师侧

1. 使用教师账号登录
2. 查看课程详情中的资源可见性统计
3. 在课程详情页切换某些资源是否对前台学生可见
4. 查看某门课的教学活动统计
5. 查看学生作业总体完成概览
6. 查看学生资源下载概览

### 2.3 管理员侧

1. 使用管理员账号登录
2. 进入资源审计页面
3. 查看资源总数、前台可见数、被隐藏数、可运行 HTML 数等统计
4. 对单个资源进行可见性/运行能力覆盖
5. 管理课程、资源、作业、提交记录的后端接口

### 2.4 系统支撑能力

1. Node 原生 HTTP 后端
2. PostgreSQL 数据模式与种子数据
3. 无数据库时的 mock 数据回退
4. 静态文件映射
5. JWT 鉴权
6. PBKDF2 密码哈希
7. 本地上传文件保存到 `backend-skeleton/uploads/submissions`

### 2.5 当前未完成或仅占位的能力

1. 整课打包下载接口存在，但 `download-all` 仍返回 `not_ready`
2. DTO 文件存在，但当前没有统一请求校验框架，主要还是 service 层手工校验
3. 前端没有拆组件或构建流程，逻辑集中在一个 `main.js`
4. 管理端虽然有多类 CRUD API，但当前前端重点实现的是资源审计页，而不是完整后台管理台

---

## 3. 模块划分

| 模块       | 目录                                 | 作用                               | 关键文件                                                           |
| -------- | ---------------------------------- | -------------------------------- | -------------------------------------------------------------- |
| 前端展示层    | `frontend-skeleton`                | 单页应用、路由、渲染、交互、调用 API             | `src/main.js`, `src/api.js`, `index.html`, `styles.css`        |
| 后端接入层    | `backend-skeleton/src/shared`      | HTTP 路由、鉴权、中间工具、静态文件分发           | `server.js`, `routes.js`, `auth.js`, `static.js`               |
| 认证模块     | `backend-skeleton/src/auth`        | 注册、登录、登出、当前用户、个人记录               | `handlers.js`, `service.js`                                    |
| 课程模块     | `backend-skeleton/src/courses`     | 课程列表、课程详情、教师教学活动、资源可见性调整         | `handlers.js`, `service.js`                                    |
| 资源模块     | `backend-skeleton/src/resources`   | 资源详情、下载、在线运行能力判断                 | `service.js`, `policy.js`                                      |
| 作业模块     | `backend-skeleton/src/assignments` | 作业详情、文本/链接/文件提交                  | `handlers.js`, `service.js`                                    |
| 管理模块     | `backend-skeleton/src/admin`       | 后台统计、资源审计、课程/资源/作业 CRUD          | `handlers.js`, `service.js`                                    |
| 数据访问层    | `backend-skeleton/src/db`          | PostgreSQL 访问、分页、SQL 更新语句生成、仓储查询 | `pool.js`, `helpers.js`, `repositories/*`                      |
| Mock 回退层 | `backend-skeleton/src/mock`        | 无数据库时从 SQL seed 构造演示数据           | `store.js`                                                     |
| 数据定义层    | 仓库根目录 SQL                          | 建表、迁移、初始数据、完整资源元数据               | `001_init_schema.up.sql`, `seed.sql`, `seed-full-metadata.sql` |
| 课程资产层    | `course-sourse`                    | 真实课程资料包、草稿课包、说明文档、反馈计划           | `submit-ai-course-files/*`, `drafts-course-files/*`            |

---

## 4. 技术实现方式

### 4.1 前端

前端不是 React/Vue，而是原生 `HTML + CSS + JavaScript` 单页应用：

1. `index.html` 提供整体页面骨架。
2. `styles.css` 提供完整视觉样式。
3. `src/main.js` 负责状态管理、hash 路由、页面渲染、事件绑定。
4. `src/api.js` 负责统一请求、token 注入、错误处理、登录态缓存。

关键实现特点：

1. 使用 `window.location.hash` 做路由，例如 `#/courses/:id`、`#/resources/:id`。
2. 使用 `localStorage` 保存 JWT token 和用户对象。
3. 前端在一个大文件里实现所有页面渲染函数，如课程列表、课程详情、资源详情、作业提交、教师概览、管理员审计。

### 4.2 后端

后端使用 Node 原生 `http` 模块，而不是 Express/Koa：

1. `server.js` 创建 HTTP 服务。
2. `routes.js` 用正则匹配路径和参数。
3. handler 负责解析请求并调用 service。
4. service 负责业务规则。
5. repository 负责 SQL 或 mock 数据访问。

这种结构本质上是手写版分层架构：

`HTTP -> route -> handler -> service -> repository -> DB/mock`

### 4.3 数据层

数据库使用 PostgreSQL，特点如下：

1. 所有主表均为 UUID 主键。
2. JSON 字段大量使用 `jsonb`，例如课程标签、技术栈、学习目标、作业提交类型。
3. `resources` 表增加了资源治理字段：
   - `admin_visibility_override`
   - `admin_runtime_override`
4. 提供两个辅助视图：
   - `v_course_resource_counts`
   - `v_assignment_submission_counts`

### 4.4 资源文件层

项目不是把资源存进数据库，而是数据库只存元数据，实际文件仍在 `course-sourse` 下。后端通过 `shared/static.js` 做三类映射：

1. `/files/*` -> 原始资源文件
2. `/runtime/*` -> 可在线运行的 HTML
3. `/media/*` -> 图片、视频等可预览资源
4. `/uploads/*` -> 学生上传文件

### 4.5 Mock 模式

如果没有配置 PostgreSQL：

1. `db/pool.js` 无法建立连接池
2. `mock/store.js` 会读取 `seed.sql` 和 `seed-full-metadata.sql`
3. mock 层会解析 SQL `INSERT` 语句，构造 `users/courses/resources/assignments/submissions/downloadLogs`
4. 课程真实文件还会被扫描一次，补齐 `file_url`、`preview_url`、`file_size`、`resource_type`

所以这个项目即使数据库没启动，仍能以“演示数据模式”跑起来。

### 4.6 安全与鉴权

1. JWT 由 `shared/jwt.js` 手工生成与校验，签名算法为 `HS256`
2. 密码哈希由 `shared/password.js` 用 `PBKDF2-SHA256` 实现
3. `shared/auth.js` 从 `Authorization: Bearer ...` 解析登录用户
4. `routes.js` 可以配置 `public`、`requiresAuth`、`roles`
5. `ALLOW_DEV_AUTH=true` 时仍兼容开发态身份兜底

---

## 5. 交互逻辑

### 5.1 用户主流程

1. 用户进入平台，默认先看到登录/注册页。
2. 登录成功后，前端把 token 存入 `localStorage`。
3. 前端通过 `GET /api/me` 刷新当前用户信息。
4. 用户进入课程列表，调用 `GET /api/courses`。
5. 点击某门课，调用 `GET /api/courses/:id`。
6. 点击某资源，调用 `GET /api/resources/:id`。
7. 下载资源时调用 `POST /api/resources/:id/download`，后端记录下载日志。
8. 提交作业时调用 `POST /api/assignments/:id/submissions`，支持 text/link/file。

### 5.2 教师流程

1. 教师登录后，导航中会出现教学概览页。
2. 进入某课程详情时，后端返回全部资源而不是仅前台可见资源。
3. 教师可以切换资源前台可见性，对应 `PATCH /api/courses/:id/resources/visibility`。
4. 教学活动统计来自 `GET /api/courses/:id/teaching-activity`。

### 5.3 管理员流程

1. 管理员登录后进入资源审计页。
2. 前端调用 `GET /api/admin/resource-audit` 获取全局资源审计数据。
3. 点击某资源可查看审计详情。
4. 覆盖可见性/运行状态时，调用 `PATCH /api/admin/resource-audit/:id`。

### 5.4 关键调用链

```mermaid
flowchart LR
    A["frontend-skeleton/index.html"] --> B["frontend-skeleton/src/main.js"]
    B --> C["frontend-skeleton/src/api.js"]
    C --> D["backend-skeleton/src/server.js"]
    D --> E["backend-skeleton/src/shared/routes.js"]
    E --> F["handlers.js"]
    F --> G["service.js"]
    G --> H["db/repositories/*.js"]
    H --> I["PostgreSQL"]
    H --> J["mock/store.js"]
    G --> K["resources/policy.js"]
    D --> L["shared/static.js"]
    L --> M["course-sourse/*"]
    L --> N["backend-skeleton/uploads/*"]
```

### 5.5 典型业务链路对应关系

| 用户动作      | 前端文件                                                            | 后端文件                                                                         | 数据/资源层                                                   |
| --------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| 注册/登录     | `frontend-skeleton/src/main.js`, `frontend-skeleton/src/api.js` | `auth/handlers.js`, `auth/service.js`, `shared/jwt.js`, `shared/password.js` | `users-repository.js`, `users` 表                         |
| 课程列表      | `frontend-skeleton/src/main.js`                                 | `courses/handlers.js`, `courses/service.js`                                  | `courses-repository.js`, `courses/resources/assignments` |
| 课程详情      | `frontend-skeleton/src/main.js`                                 | `courses/service.js`, `resources/policy.js`                                  | `courses`、`resources`、`assignments`                      |
| 资源详情/预览   | `frontend-skeleton/src/main.js`                                 | `resources/service.js`, `resources/policy.js`, `shared/static.js`            | `resources` 表 + `course-sourse` 文件                       |
| 下载资源      | `frontend-skeleton/src/api.js`                                  | `resources/service.js`                                                       | `resources-repository.js`, `download_logs`               |
| 提交作业      | `frontend-skeleton/src/main.js`                                 | `assignments/handlers.js`, `assignments/service.js`, `shared/parse-body.js`  | `assignments`、`submissions`、`uploads/submissions`        |
| 教师调整资源可见性 | `frontend-skeleton/src/main.js`                                 | `courses/service.js`                                                         | `resources-repository.js`, `admin_visibility_override`   |
| 管理员资源审计   | `frontend-skeleton/src/main.js`                                 | `admin/service.js`, `resources/policy.js`                                    | `resources` 表、课程包文件、审计规则                                 |

---

## 6. 目录与文件说明

## 6.1 仓库根目录

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `001_init_schema.up.sql` | 初始化数据库主 schema | `seed.sql`, `seed-full-metadata.sql`, `README-DB-Setup.md` | 创建 `users/courses/resources/assignments/submissions/download_logs` 与视图 |
| `001_init_schema.down.sql` | 回滚主 schema | `001_init_schema.up.sql` | 删除视图、触发器、表、函数 |
| `002_resource_admin_overrides.up.sql` | 给资源表增加后台覆盖字段 | `resources/policy.js`, `admin/service.js` | 增加 `admin_visibility_override` 与 `admin_runtime_override` |
| `002_resource_admin_overrides.down.sql` | 回滚资源覆盖字段迁移 | `002_resource_admin_overrides.up.sql` | 删除覆盖字段和索引 |
| `db-schema-draft.sql` | 早期数据库草案 | `Prd.md`, `PRD-Implementation-Breakdown.md` | 保存 schema 设计思路，不建议与正式 migration 混用 |
| `Prd.md` | 产品需求文档 | `PRD-Implementation-Breakdown.md`, SQL 文件 | 定义项目目标、角色、页面、功能边界 |
| `PRD-Implementation-Breakdown.md` | PRD 的实现拆分文档 | `Prd.md` | 将产品设计拆成页面、接口、表结构和开发顺序 |
| `README-DB-Setup.md` | 数据库执行说明 | 所有 SQL 文件 | 指导 schema 初始化、seed 导入和校验 |
| `seed.sql` | 基础种子数据 | `001_init_schema.up.sql`, `mock/store.js` | 写入用户、课程、基础资源、作业、提交、下载日志 |
| `seed-full-metadata.sql` | 完整资源元数据种子 | `resources/policy.js`, `mock/store.js`, 审计文档 | 写入 141 条资源元数据，支撑平台主要展示 |
| `resource-runtime-visibility-audit.md` | 资源前台可见性与在线运行审计报告 | `resources/policy.js`, `admin/service.js` | 定义哪些资源隐藏、哪些 HTML 降级为仅说明 |
| `resource-url-alignment-report.md` | 资源 URL 与真实文件对齐校验报告 | `shared/static.js`, `config.js` | 证明 `file_url/preview_url` 与本地文件可映射 |
| `seed-full-metadata-report.md` | 资源元数据总览报告 | `seed-full-metadata.sql` | 按 11 课统计资源类型与内容构成 |
| `SNAPSHOT-NOTES.md` | 当前工作区快照说明 | `plan/课程平台注册登录逻辑-PLAN.md` | 记录当前版本状态与回退步骤 |
| `plan/课程平台注册登录逻辑-PLAN.md` | 登录注册改造计划 | `backend-skeleton/src/auth/*`, `frontend-skeleton/src/*` | 说明 JWT 登录注册逻辑与测试计划 |
| `.obsidian/app.json` | Obsidian 工作区配置 | `.obsidian/*` | 编辑器配置，不参与业务逻辑 |
| `.obsidian/appearance.json` | Obsidian 外观配置 | `.obsidian/*` | 编辑器配置 |
| `.obsidian/community-plugins.json` | Obsidian 插件配置 | `.obsidian/*` | 编辑器配置 |
| `.obsidian/core-plugins.json` | Obsidian 核心插件配置 | `.obsidian/*` | 编辑器配置 |
| `.obsidian/workspace.json` | Obsidian 工作区布局 | `.obsidian/*` | 编辑器配置 |

---

## 6.2 `backend-skeleton` 目录

### 6.2.1 顶层文件

| 路径                                                     | 作用          | 关联文件                                  | 实现/支撑功能                                                     |
| ------------------------------------------------------ | ----------- | ------------------------------------- | ----------------------------------------------------------- |
| `backend-skeleton/package.json`                        | 后端依赖与脚本     | `src/server.js`                       | 定义 `npm start` / `npm run dev`，依赖 `pg`                      |
| `backend-skeleton/package-lock.json`                   | 锁定后端依赖版本    | `package.json`                        | 保证安装一致性                                                     |
| `backend-skeleton/README.md`                           | 后端说明文档      | SQL、`src/*`                           | 介绍启动方式、鉴权方式、静态映射                                            |
| `backend-skeleton/.env.example`                        | 环境变量模板      | `src/config.js`, `src/jwt.js`         | 定义 `PORT`、`DATABASE_URL`、`AUTH_JWT_SECRET`、`ALLOW_DEV_AUTH` |
| `backend-skeleton/backend-start.err.txt`               | 本地启动错误输出    | 启动过程                                  | 运行日志                                                        |
| `backend-skeleton/backend-start.out.txt`               | 本地启动标准输出    | 启动过程                                  | 运行日志                                                        |
| `backend-skeleton/server.err.log`                      | 服务错误日志      | 启动过程                                  | 运行日志                                                        |
| `backend-skeleton/server.out.log`                      | 服务输出日志      | 启动过程                                  | 运行日志                                                        |
| `backend-skeleton/scripts/import-course-resources.mjs` | 一次性课程资源导入脚本 | `courses`、`resources`、`course-sourse` | 扫描正式课包并把资源导入数据库                                             |

### 6.2.2 `src` 核心入口与共享层

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/server.js` | 后端总入口 | `config.js`, `shared/routes.js`, `shared/auth.js`, `shared/static.js` | 创建 HTTP 服务、处理 CORS、分发 API 与静态资源 |
| `backend-skeleton/src/config.js` | 统一配置 | `shared/static.js`, `db/pool.js`, `mock/store.js` | 定义端口、前端根目录、课程包根目录、上传目录、开发用户 |
| `backend-skeleton/src/shared/routes.js` | 路由注册表 | 各模块 `handlers.js` | 把 URL/方法映射到 handler，并定义公开路由与角色限制 |
| `backend-skeleton/src/shared/auth.js` | 鉴权解析 | `shared/jwt.js`, `users-repository.js` | 解析 Bearer token，拿到当前用户并校验角色 |
| `backend-skeleton/src/shared/static.js` | 静态资源映射 | `config.js`, `course-sourse`, `frontend-skeleton` | 处理 `/files`、`/runtime`、`/media`、`/uploads`、前端静态页 |
| `backend-skeleton/src/shared/system-handlers.js` | 健康检查 handler | `db/pool.js`, `mock/store.js` | 提供 `/api/health`，返回 DB 状态和当前数据模式 |
| `backend-skeleton/src/shared/http-error.js` | 统一业务错误对象 | 全部 service | 用 `HttpError` 和 `assert` 把业务错误转成 HTTP 状态 |
| `backend-skeleton/src/shared/jwt.js` | 手写 JWT 工具 | `auth/service.js`, `shared/auth.js` | 生成与校验 JWT |
| `backend-skeleton/src/shared/password.js` | 密码哈希工具 | `auth/service.js` | 负责密码加盐 PBKDF2 哈希和校验 |
| `backend-skeleton/src/shared/parse-body.js` | 请求体解析器 | `auth/handlers.js`, `assignments/handlers.js`, `admin/handlers.js` | 解析 JSON、表单、multipart 并保存上传文件 |
| `backend-skeleton/src/shared/response.js` | 响应包装器 | 全部 handler | 统一 `ok/created/noContent` 返回格式 |

### 6.2.3 `src/auth`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/auth/dto.js` | 登录请求结构草图 | `auth/handlers.js` | 仅声明 `email/password` 形状，未做强约束 |
| `backend-skeleton/src/auth/handlers.js` | 认证接口 handler | `shared/parse-body.js`, `auth/service.js` | 注册、登录、登出、当前用户、我的下载、我的提交 |
| `backend-skeleton/src/auth/service.js` | 认证业务层 | `users-repository.js`, `shared/jwt.js`, `shared/password.js` | 注册学生、密码强度校验、登录校验、返回 JWT 载荷 |

### 6.2.4 `src/courses`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/courses/dto.js` | 课程列表查询结构草图 | `courses/handlers.js` | 声明 `keyword/tag/resource_type/page/page_size` |
| `backend-skeleton/src/courses/handlers.js` | 课程接口 handler | `courses/service.js`, `shared/parse-body.js` | 课程列表、课程详情、整课下载占位、教师可见性修改、教学活动、默认作业 |
| `backend-skeleton/src/courses/service.js` | 课程业务层 | `courses-repository.js`, `assignments-repository.js`, `resources-repository.js`, `resources/policy.js` | 过滤已发布课程、自动创建默认作业、拼课程详情、教师资源可见性变更 |

### 6.2.5 `src/resources`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/resources/dto.js` | 资源响应结构草图 | `resources/service.js` | 描述资源响应的关键字段 |
| `backend-skeleton/src/resources/handlers.js` | 资源接口 handler | `resources/service.js` | 资源详情、下载、运行态查询 |
| `backend-skeleton/src/resources/service.js` | 资源业务层 | `resources-repository.js`, `resources/policy.js` | 校验资源可见性、生成运行信息、记录下载日志 |
| `backend-skeleton/src/resources/policy.js` | 资源治理规则核心 | `resources/service.js`, `courses/service.js`, `admin/service.js` | 根据文件类型、路径、依赖、覆盖字段决定前台是否可见和是否可运行 |

### 6.2.6 `src/assignments`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/assignments/dto.js` | 作业提交结构草图 | `assignments/handlers.js` | 声明 `text/file/link` 三种提交方式 |
| `backend-skeleton/src/assignments/handlers.js` | 作业接口 handler | `shared/parse-body.js`, `assignments/service.js` | 获取作业详情、接收作业提交 |
| `backend-skeleton/src/assignments/service.js` | 作业业务层 | `assignments-repository.js`, `shared/http-error.js` | 校验作业状态和提交类型，写入文本/链接/文件提交 |

### 6.2.7 `src/admin`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/admin/handlers.js` | 后台接口 handler | `admin/service.js`, `shared/parse-body.js` | 仪表盘、资源审计、课程 CRUD、资源 CRUD、作业 CRUD、提交查询 |
| `backend-skeleton/src/admin/service.js` | 后台业务层 | `repositories/*`, `resources/policy.js` | 汇总全局统计、跑资源审计、处理资源覆盖字段、封装后台列表与修改逻辑 |

### 6.2.8 `src/db`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/db/pool.js` | PostgreSQL 连接池 | `config.js`, `system-handlers.js`, 所有 repository | 创建连接池、执行 SQL、健康检查 |
| `backend-skeleton/src/db/helpers.js` | 分页与 SQL 工具 | 所有 repository | 统一分页、列表结果包装、通用 `UPDATE` 语句生成 |
| `backend-skeleton/src/db/repositories/users-repository.js` | 用户仓储 | `auth/service.js`, `shared/auth.js` | 查用户、建学生账号、查个人下载/提交记录 |
| `backend-skeleton/src/db/repositories/courses-repository.js` | 课程仓储 | `courses/service.js` | 课程列表、课程详情、课程资源、课程作业、课程教学活动、课程 CRUD |
| `backend-skeleton/src/db/repositories/resources-repository.js` | 资源仓储 | `resources/service.js`, `courses/service.js`, `admin/service.js` | 资源详情/列表、资源 CRUD、资源可见性批量更新、下载日志写入 |
| `backend-skeleton/src/db/repositories/assignments-repository.js` | 作业仓储 | `assignments/service.js`, `admin/service.js`, `courses/service.js` | 作业详情、作业 CRUD、提交写入、提交记录查询 |
| `backend-skeleton/src/db/repositories/admin-repository.js` | 后台总览仓储 | `admin/service.js` | 返回课程数、资源数、下载数、提交数和最近提交 |

### 6.2.9 `src/mock`

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `backend-skeleton/src/mock/store.js` | Mock 数据中心 | `db/repositories/*`, `seed.sql`, `seed-full-metadata.sql`, `course-sourse` | 解析 SQL seed、扫描课程包文件、构造 mock 资源、提供分页与 mock CRUD |

---

## 6.3 `frontend-skeleton` 目录

| 路径                               | 作用       | 关联文件                                 | 实现/支撑功能                               |
| -------------------------------- | -------- | ------------------------------------ | ------------------------------------- |
| `frontend-skeleton/package.json` | 前端包定义    | `index.html`, `src/*`                | 仅声明 ESM，没有单独构建脚本                      |
| `frontend-skeleton/README.md`    | 前端说明文档   | `backend-skeleton`                   | 说明前端由后端直接托管                           |
| `frontend-skeleton/index.html`   | 前端页面骨架   | `styles.css`, `src/main.js`          | 提供侧边栏、搜索、状态栏、主内容容器                    |
| `frontend-skeleton/styles.css`   | 前端完整样式表  | `index.html`, `src/main.js`          | 定义布局、登录页、卡片、表格、审计页、响应式样式              |
| `frontend-skeleton/src/api.js`   | API 访问层  | 后端所有 `/api/*`                        | 统一 fetch、注入 Bearer token、处理 401 和本地会话 |
| `frontend-skeleton/src/main.js`  | 前端核心应用逻辑 | `api.js`, `index.html`, `styles.css` | 所有页面渲染、hash 路由、状态、事件、教师/管理员页面         |

### 6.3.1 `main.js` 内部功能块

`frontend-skeleton/src/main.js` 是当前前端最核心的文件，内部主要由这些函数簇组成：

它可以理解为一个“单文件 SPA 内核”，把状态、视图生成、交互绑定和路由调度全部集中在一个文件里。整体不是按组件拆分，而是按“函数簇”拆分。这样做的好处是原型推进快，代价是文件规模较大、后续维护复杂度会提高。

#### 1. 状态与页面外壳控制函数簇

这一簇函数位于文件最前部，围绕全局状态 `state` 和固定 DOM 节点工作，承担的是“应用外壳”和“跨页面状态”管理职责。

核心函数：

- `resetPageState`
- `isProtectedHash`
- `setSidebarAuthenticated`
- `setAuthPageChrome`
- `renderSessionSummary`
- `renderAuthenticatedShell`
- `switchAuthMode`

作用说明：

- `resetPageState` 用于在切换用户、登录态失效、登出、重新进入系统时清空管理员审计缓存、教师资源可见性草稿和课程活动缓存，避免上一个页面状态污染下一个页面。
- `isProtectedHash` 用来判断当前 hash 是否需要登录后才能访问。当前逻辑非常直接，只有 `#/auth` 是公开页，其余都视为受保护页面。
- `setSidebarAuthenticated` 控制搜索框、搜索按钮和登出按钮的可用状态，让未登录用户看得到框架，但不能使用课程检索和登出入口。
- `setAuthPageChrome` 用于登录页和系统页的“页面外壳切换”。登录页要隐藏搜索、分区导航和顶部状态条，而进入系统后再恢复这些外壳元素。
- `renderSessionSummary` 负责侧边栏当前用户信息卡片。未登录时显示提示文案，已登录时显示姓名、角色和邮箱。
- `renderAuthenticatedShell` 是一个外壳恢复函数，登录成功后统一恢复导航、会话卡和可用的侧边栏搜索。
- `switchAuthMode` 只负责切换 `login/register` 两种模式，它本身不渲染页面，而是配合 `renderAuthPage` 使用。

这一组函数的本质是：先把“页面框架”和“全局状态”稳定下来，后面的页面函数才只需要关心本页内容。

#### 2. 基础工具函数簇

这一簇函数属于所有页面都会反复调用的底层能力，既包含文本安全输出，也包含页面标题、提示状态和常见格式化逻辑。

核心函数：

- `escapeHtml`
- `setTitle`
- `setStatus`
- `formatDateTime`
- `formatFileSize`
- `pill`
- `joinTags`
- `reasonLabel`

作用说明：

- `escapeHtml` 是最基础的安全函数。由于整个前端大量使用 `innerHTML` 拼接模板字符串，如果不转义接口返回文本，就会把原始内容直接插进 DOM，存在注入风险。
- `setTitle` 同时负责浏览器标题和页面主标题区域。这样每个页面只需要调用一次，就能统一更新 `<title>`、页头标题和上下文说明。
- `setStatus` 是统一的页面提示通道。它既能控制全局顶部状态栏，也能在登录页存在内联状态框时优先写入登录表单下方的提示区，因此避免了不同页面各自维护一套消息提示逻辑。
- `formatDateTime` 统一把接口中的时间字段转成中文本地时间展示。
- `formatFileSize` 负责把字节转成 B/KB/MB，更适合资源详情页展示。
- `pill` 是一个小型 UI 片段生成函数，用于生成状态标签、角色标签、数量标签等。
- `joinTags` 用于把课程标签数组渲染成标签列表；如果数组为空，则渲染 fallback。
- `reasonLabel` 用于资源策略场景，在“有中文标签就显示中文标签，没有就退回代码值”的场景里做统一兜底。

这组函数的价值在于，它们不直接承担业务，但决定了整份前端代码是否能保持统一输出和一致交互。

#### 3. 通用 UI 渲染函数簇

这一簇函数负责生成可复用的 HTML 片段，是 `main.js` 内部的“模板层”。页面函数不会手写所有 HTML，而是尽量调用这些片段生成器。

核心函数：

- `renderMetricCard`
- `renderTable`
- `bindPageTitleLink`
- `getRoleNavigation`
- `renderNavigation`
- `renderSectionNav`
- `bindSectionNav`
- `renderCourseCard`
- `renderResourceCard`
- `renderAssignmentCard`
- `renderTeacherOverviewCard`
- `renderProgressRows`

作用说明：

- `renderMetricCard` 负责概览页中的数字指标卡片，例如课程数、下载数、提交数。
- `renderTable` 是最重要的通用视图函数之一。它接收标题、数据行和列定义，生成统一样式的表格，很多页面最终都只是把各自的数据喂给这个函数。
- `bindPageTitleLink` 给页头标题绑定“回到首页”的交互，避免重复在每个页面手动写一遍事件。
- `getRoleNavigation` 根据 `student/teacher/admin` 三种角色生成不同导航项，是角色差异化导航的源头。
- `renderNavigation` 根据当前 hash 和当前角色，把侧边栏导航真正渲染出来。
- `renderSectionNav` 和 `bindSectionNav` 负责页内分区导航，也就是点击顶部小导航后平滑滚动到指定 section 的逻辑。
- `renderCourseCard`、`renderResourceCard`、`renderAssignmentCard` 是三类最基础的内容卡片，分别服务于课程列表、课程详情资源区和作业区。
- `renderTeacherOverviewCard` 负责教师总览页中的课程概览卡片，把某门课的活跃学生数、提交总数、完成率汇总到一个卡片里。
- `renderProgressRows` 用于把统计结果可视化为横向条形进度列，当前被教师作业概览页和下载概览页复用。

这组函数的意义是把“长什么样”与“做什么”分开。页面函数主要组织数据和流程，通用 UI 函数负责统一外观和结构。

#### 4. 课程与资源详情辅助函数簇

这一簇函数负责连接课程、资源、作业之间的局部逻辑，是页面函数的业务助手。

核心函数：

- `getPrimaryAssignment`
- `buildFallbackAssignment`
- `renderResourcePreview`
- `bindCardClicks`
- `renderBackButtonState`
- `updateScrollTopButton`
- `updateStickyToolbarState`

作用说明：

- `getPrimaryAssignment` 用于在资源详情页或课程详情页快速拿到当前课的主作业。
- `buildFallbackAssignment` 很重要。它解决了“某门课数据库里暂时没有作业配置，但学生仍需要有一个可提交入口”的问题。当前做法是在前端构造一个 fallback 作业卡片，点击后再调用后端 `ensureCourseAssignment` 真正生成默认作业。
- `renderResourcePreview` 是资源详情页的核心分流函数。它根据后端返回的 `runtime.enabled` 和资源类型，决定当前资源应该：
  - 用 `iframe` 在线运行
  - 直接展示图片
  - 还是只显示“说明/下载”占位区
- `bindCardClicks` 负责资源卡片整卡点击跳转，但同时排除按钮、链接、表单控件，避免误触。
- `renderBackButtonState`、`updateScrollTopButton`、`updateStickyToolbarState` 管的是页面级微交互：返回按钮是否显示、回顶按钮何时出现、吸顶工具栏和返回按钮的停靠样式。

这组函数本质上让“课程、资源、作业”之间的用户流转更顺，不需要每个页面都重新拼这套细节。

#### 5. 登录注册页面函数簇

这一簇几乎全部围绕 `renderAuthPage` 展开。

核心函数：

- `renderAuthPage`

配套依赖：

- `switchAuthMode`
- `setAuthPageChrome`
- `setStatus`
- `renderMetricCard`

作用说明：

- `renderAuthPage` 会根据当前 `state.authMode` 判断是渲染登录页还是注册页。
- 登录模式下，它会显示三个默认种子账号，方便本地测试。
- 注册模式下，它会展示额外的姓名字段和密码强度提示，并明确注册只对学生开放。
- 它不仅生成表单本身，还负责绑定：
  - 登录/注册提交事件
  - 登录/注册模式切换事件
  - 登录页内联状态提示

从代码组织上看，这个函数等于“登录页控制器 + 登录页模板 + 登录页事件绑定器”的合体。

#### 6. 学生端页面函数簇

这一簇是普通学生用户最常走的功能主链，围绕课程浏览、资源查看、作业提交和个人记录展开。

核心函数：

- `renderCourseList`
- `renderCourseDetail`
- `renderResourceDetail`
- `openAssignmentPanel`
- `renderMySubmissions`
- `renderMyDownloads`

作用说明：

- `renderCourseList` 调用 `api.listCourses`，显示课程列表，是学生进入平台后的默认主页面。
- `renderCourseDetail` 是最关键的业务汇聚页。它会：
  - 获取课程详情
  - 展示课程介绍和资源列表
  - 如果当前角色是学生，渲染作业区
  - 如果当前角色是教师，则转入教师面板逻辑
- `renderResourceDetail` 会获取资源详情，并额外拿一次课程详情，以便在资源页里也能让学生直接发起本课作业提交。
- `openAssignmentPanel` 是一个局部弹出式作业流。它不是跳去新页面，而是在当前页面底部插入一个提交面板，支持 `text/link/file` 三种提交方式，并通过 `FormData` 调后端接口。
- `renderMySubmissions` 用统一表格渲染学生自己的提交记录。
- `renderMyDownloads` 用统一表格渲染学生自己的资源下载记录。

这一组函数形成的主链路是：

课程列表 -> 课程详情 -> 资源详情/作业提交 -> 我的作业/我的下载

#### 7. 教师端页面与数据聚合函数簇

这一簇是 `main.js` 里最有“管理前端”味道的一部分，不只负责渲染，还承担了前端聚合分析职责。

核心函数：

- `syncCourseVisibilityDraft`
- `getDraftVisibleValue`
- `getChangedCourseVisibilityPayload`
- `getCourseVisibilityDraftStats`
- `buildCourseSectionNavItems`
- `renderTeacherVisibilityPanel`
- `renderTeacherActivityPanel`
- `bindTeacherActivityPanelActions`
- `bindTeacherVisibilityPanel`
- `loadTeacherActivities`
- `renderTeacherSubmissionsOverview`
- `renderTeacherDownloadsOverview`

这一簇可以再分成两层：

第一层：单门课程内的教师控制

- `syncCourseVisibilityDraft` 把后端返回的资源可见性状态同步到前端草稿 `Map`。
- `getDraftVisibleValue` 读取某个资源当前的草稿状态。
- `getChangedCourseVisibilityPayload` 对比“草稿状态”和“后端原始状态”，只提取真正改动过的资源，避免无效提交。
- `getCourseVisibilityDraftStats` 用当前草稿状态重新计算可见/隐藏数量，支持教师边改边看统计变化。
- `buildCourseSectionNavItems` 根据教师或学生身份决定课程详情页的页内导航结构。
- `renderTeacherVisibilityPanel` 渲染教师资源开关面板，提供单项切换、全显、全隐、重置和保存按钮。
- `renderTeacherActivityPanel` 展示当前课的学生作业完成情况、最近提交、最近下载。
- `bindTeacherVisibilityPanel` 和 `bindTeacherActivityPanelActions` 则把面板中的按钮和开关真正绑定成可操作行为。

第二层：跨课程教师概览

- `loadTeacherActivities` 负责批量拉取每一门课的教学活动，并写入缓存。
- `renderTeacherSubmissionsOverview` 把每门课的教学活动重新组织成“课程维度 + 学生维度”的作业完成概览页。
- `renderTeacherDownloadsOverview` 把活动数据重新组织成资源下载概览页。

也就是说，这组函数不只是“把后端返回什么就显示什么”，而是把接口原始数据二次聚合成教师看板，这是一层前端轻分析逻辑。

#### 8. 管理员资源审计函数簇

这一簇围绕资源治理展开，是管理员侧最关键的逻辑集合。

核心函数：

- `getAuditFilteredRows`
- `renderAuditDrawer`
- `renderAdminResourceAudit`

作用说明：

- `getAuditFilteredRows` 是纯数据过滤函数。它根据当前课次筛选、可见性原因筛选、运行降级原因筛选和“仅看人工修改”开关，从完整审计数据中筛出四类数据集：
  - 按课统计
  - 隐藏资源列表
  - 运行降级列表
  - 人工覆盖资源列表
- `renderAuditDrawer` 是资源审计详情抽屉。用户点击某条资源后，它负责显示该资源的：
  - 所属课程
  - 资源类型
  - 可见性原因
  - 运行状态原因
  - 原始文件路径
  - 预览路径
  - 以及两个后台覆盖字段的编辑表单
- `renderAdminResourceAudit` 是整个管理员审计页面的主渲染器。它负责：
  - 首次拉取审计数据
  - 渲染总览指标
  - 渲染筛选器
  - 渲染多个审计表格
  - 绑定筛选变化事件
  - 绑定打开抽屉、关闭抽屉、保存覆盖设置等事件

这一组函数的核心价值，是把后端 `resources/policy.js` 计算出来的资源治理结果变成一个前端可操作界面。

#### 9. 路由、会话恢复与总调度函数簇

这是整个文件最核心的控制中心，决定应用如何启动、如何根据 hash 切页、如何恢复登录态。

核心函数：

- `refreshSession`
- `renderRoute`

配套函数：

- `renderBackButtonState`
- `bindSectionNav`
- `updateScrollTopButton`
- `updateStickyToolbarState`

作用说明：

- `refreshSession` 负责登录态恢复：
  - 如果没有 token，则清空当前用户并禁用侧边栏搜索
  - 如果有 token，则调用 `api.getMe()` 获取当前用户，并刷新已登录外壳
- `renderRoute` 是整个应用的总调度器。它会：
  - 先刷新会话
  - 再读取当前 hash
  - 判断当前应该进入哪个页面渲染函数
  - 在出现 `401` 时强制回到登录页
  - 在其他异常时渲染错误占位

它相当于这个单文件 SPA 的前端控制器。当前支持的主要路由包括：

- `#/auth`
- `#/`
- `#/courses/:id`
- `#/resources/:id`
- `#/me/submissions`
- `#/me/downloads`
- `#/teacher/submissions-overview`
- `#/teacher/downloads-overview`
- `#/admin/resource-audit`

#### 10. 底部全局事件入口

文件底部不是新的页面函数，而是整个应用真正开始运转的入口。

这里统一注册了：

- 搜索按钮点击
- 搜索框回车
- 返回按钮点击
- 回到顶部按钮点击
- 登出按钮点击
- `hashchange`
- `scroll`

最后执行的初始化顺序是：

1. `renderSessionSummary()`
2. `setSidebarAuthenticated(api.isAuthenticated())`
3. `updateScrollTopButton()`
4. `updateStickyToolbarState()`
5. `renderRoute()`

这意味着 `main.js` 的运行方式是：

浏览器事件/URL 变化 -> `renderRoute()` -> 具体页面渲染函数 -> 页面内局部绑定函数 -> 用户触发 API 调用 -> 状态更新 -> 再次渲染页面

#### 11. 这一结构的意义

从结构上看，`main.js` 同时承担：

1. 页面路由器
2. 页面模板集合
3. 页面级状态管理器
4. 教师端前端聚合分析层
5. 管理员资源治理操作台

所以 6.3.1 所说的“内部功能块”，本质上不是简单的函数分类，而是一个单文件应用里从底层工具到页面控制器的完整分层：

- 上层是状态和通用工具
- 中层是 UI 片段和局部交互
- 下层是页面渲染器
- 最底部是路由调度和事件入口

这种结构非常适合快速原型，但如果后续继续扩展，最自然的演进方向会是把：

- 通用 UI 片段拆出去
- 学生/教师/管理员页面拆出去
- 路由与会话控制再单独拆一层

---

## 6.4 `course-sourse` 目录

### 6.4.1 目录定位

这个目录是项目最重要的“原始内容源”，它不是附属素材，而是平台资源的真实来源。它直接影响三类数据：

1. `courses`
2. `resources`
3. HTML 资源的运行/降级规则

`backend-skeleton/src/config.js` 把两个路径设为课程包根目录：

1. `course-sourse/submit-ai-course-files/ai-course-dev-resource-pack-v1.0-20260430`
2. `course-sourse/drafts-course-files`

### 6.4.2 顶层说明类文件

| 路径 | 作用 | 关联文件 | 实现/支撑功能 |
| --- | --- | --- | --- |
| `course-sourse/submit-ai-course-files/AI课程整体梳理与分析.md` | 课程整体说明文档 | `Prd.md`, `seed-full-metadata-report.md` | 帮助理解 11 课资源包结构 |
| `course-sourse/submit-ai-course-files/课程情况.txt` | 课程情况说明 | `seed.sql`, `Prd.md` | 提供课程内容和交付背景 |
| `course-sourse/submit-ai-course-files/课程内容完整分析报告_v2-workbuddy.docx` | 课程分析报告 | `AI课程整体梳理与分析.md` | 课程总体分析材料 |
| `course-sourse/submit-ai-course-files/中小学人工智能课程与《中小学人工智能通识教育指南（2025年版）》逐课对照分析2.0版.docx` | 课程与指南对照分析 | 课程整体分析文件 | 对课程内容做规范对照 |
| `course-sourse/drafts-course-files/课程目录.txt` | 草稿课程目录说明 | 草稿课包目录 | 描述 drafts 目录组织 |
| `course-sourse/反馈与计划/5-8课计划.md` | 中段课程计划文档 | 草稿课包 | 课程调整计划 |
| `course-sourse/反馈与计划/初版课程目录.docx` | 初版课程目录 | `课程目录.txt` | 早期目录结构文档 |
| `course-sourse/反馈与计划/老师反馈的核心要点（通俗版）3.24版.md` | 教师反馈整理 | PRD、草稿目录 | 反映课程迭代意见来源 |

### 6.4.3 正式课包 `submit-ai-course-files/ai-course-dev-resource-pack-v1.0-20260430`

这部分是平台主要资源来源，共 11 个课次目录，当前统计文件数如下：

| 课次目录                              | 文件数 | 主要文件组                                                         | 与平台的关系                                         |
| --------------------------------- | --: | ------------------------------------------------------------- | ---------------------------------------------- |
| `01课 AI编程解决实际生活小问题_数学方程式检验器`      |  29 | 课件、教学设计、任务单、自评表、问题手册、AI 使用说明、多个 HTML、旧版网页依赖文件                 | 对应 `lesson_no=1`；大量 `_files` 和 `.下载` 文件会被策略层隐藏 |
| `02课 AI 编程打造个性化生活小助手_我的每日作息规划网页`  |   8 | 课件、教学设计、任务单、自评表、问题手册、AI 说明、2 个 HTML                           | 对应 `lesson_no=2`；以纯前端页面为主                      |
| `03课 模拟光的反射与折射_简单页面交互与判断`         |   9 | 课件、教学设计、任务单、自评表、FAQ、微课视频、AI 说明、2 个 HTML                       | 对应 `lesson_no=3`；前端交互教学示例                      |
| `04课 智能时间屏保_条件判断与状态管理`            |   9 | 课件、任务单、教学设计、自评表、FAQ、AI 说明、HTML、版本对比文档                         | 对应 `lesson_no=4`；状态管理示例                        |
| `05课 RFID刷卡开锁系统_基于条件判断的身份识别与状态响应` |  18 | 课件、教学设计、任务单、自评表、问题手册、AI 说明、3 个 HTML、网页依赖碎片                    | 对应 `lesson_no=5`；含保存网页遗留依赖文件                   |
| `06课 空间几何透视切割实验室_空间想象与三维可视化的编程表达` |  11 | 课件、教学设计、任务单、自评表、问题手册、微课、AI 说明、4 个 HTML                        | 对应 `lesson_no=6`；多页面几何可视化                      |
| `07课 全息地球手势互动系统_手势识别与三维交互`        |   8 | 课件、教学设计、任务单、自评表、问题手册、AI 说明、HTML、浏览器说明                         | 对应 `lesson_no=7`；HTML 依赖摄像头/MediaPipe，策略上应降级   |
| `08课 微观天气图_API调用与数据可视化`           |  14 | 课件、教学设计、任务单、自评表、API 教程、FAQ、AI 说明、Excel、HTML、预览图               | 对应 `lesson_no=8`；HTML 依赖高德天气 API               |
| `09课 AI天气智能问答系统_接入大语言模型`          |  12 | 课件、教学设计、任务单、自评表、智谱 API 教程、教师演示网页、预览图                          | 对应 `lesson_no=9`；HTML 依赖天气 API 与大模型接口          |
| `10课 3D校园星空留言板_打通前端界面与后端数据的逻辑链路`  |  13 | 课件、教学设计、任务单、自评表、FAQ、微课、AI 说明、HTML、`app.py`、`messages.db`、启动说明 | 对应 `lesson_no=10`；这是最明显的“前端 + 后端 + 数据库”组合资源    |
| `11课 综合项目_智慧校园导览系统`               |  10 | 课件、教学设计、任务单、自评表、bug 速查、校园平面图、教师网页、API 教程                      | 对应 `lesson_no=11`；综合项目，依赖地图/天气/大模型等外部能力        |

### 6.4.4 草稿课包 `drafts-course-files`

这部分不是当前平台主课包，但仍然被后端配置为课程资源搜索根目录之一，主要用于补充、对照和演示：

| 目录 | 文件数 | 主要内容 | 与平台关系 |
| --- | ---: | --- | --- |
| `第11课 综合项目` | 30 | 教师演示网页、API 教程、PPT、图片素材、实现指南 | 对照正式第 11 课，补充综合项目实现资料 |
| `第3课 模拟光的反射与折射—简单页面交互与判断` | 8 | 草稿 HTML、PPT、教学设计、任务单、视频 | 对照正式第 3 课 |
| `第4课 智能时间屏保—条件判断与状态管理` | 8 | 草稿 HTML、PPT、教学设计、任务单 | 对照正式第 4 课 |
| `第7课 全息地球手势互动系统—手势识别与三维交互` | 19 | 草稿网页、PDF、PPT、图片素材 | 用于第 7 课手势地球项目的补充 |
| `第8课 微观天气图——API调用与数据可视化` | 26 | 教师网页、素材工程、HTML/CSS/JS、Excel、预览图、PPT | 对第 8 课的更细实现资料 |
| `第9课 AI天气智能问答系统——接入大语言模型` | 32 | 教师网页、API 教程、图片素材、多版 PPT、构造思路 | 对第 9 课的多版本资料和说明 |

### 6.4.5 课程资源与平台表结构的映射关系

| 课程包中的东西 | 平台中映射到哪里 | 说明 |
| --- | --- | --- |
| 课次目录 | `courses.lesson_no` | 目录名前缀决定课次 |
| 每个文件 | `resources` 表中的一条资源记录 | 文件名、类型、大小、可预览地址、排序会被映射 |
| HTML 文件 | `resources.resource_type=html` | 其中一部分可进入 `/runtime/*` |
| 图片/视频 | `/media/*` | 前端可直接预览 |
| Word/PPT/PDF/Excel/TXT | `/files/*` | 主要走“说明 + 下载”模式 |
| `app.py`、`messages.db`、API 教程 | `runtime_notes_json`、策略判断 | 用于提示本地依赖，不适合在线直接运行 |

---

## 6.5 项目中的分析/验证文档与代码的关系

| 文档 | 主要服务对象 | 反映到代码中的位置 |
| --- | --- | --- |
| `Prd.md` | 产品设计 | 前端页面结构、后端接口边界、数据库实体 |
| `PRD-Implementation-Breakdown.md` | 开发拆解 | SQL 设计、页面设计、接口清单 |
| `resource-url-alignment-report.md` | 静态资源路径校验 | `shared/static.js`, `config.js` |
| `resource-runtime-visibility-audit.md` | 资源展示与运行策略 | `resources/policy.js`, `admin/service.js`, 前端资源展示 |
| `seed-full-metadata-report.md` | 资源总表统计 | `seed-full-metadata.sql`, mock/store, 资源列表 |
| `README-DB-Setup.md` | 数据初始化 | `db/pool.js`, SQL 种子、健康检查 |
| `SNAPSHOT-NOTES.md` | 回滚与状态说明 | 当前前后端实现状态，不直接参与业务 |

---

## 7. 当前实现中的关键设计点

### 7.1 资源策略不是简单的文件存在判断

当前项目最关键的不是“资源能不能找到”，而是“资源应不应该展示、应不应该在线运行”。这正是 `backend-skeleton/src/resources/policy.js` 的价值所在。

它综合考虑：

1. 文件类型
2. 路径命名
3. 是否旧版网页依赖文件
4. 是否依赖摄像头、API Key、Flask、SQLite、外部大模型
5. 管理员是否手工覆盖可见性/运行状态

最后给前端的是：

1. `is_visible_frontend`
2. `visibility_reason`
3. `effective_runtime_enabled`
4. `runtime_reason`

### 7.2 Mock 模式做得很重

很多项目的 mock 只是写几条假 JSON；这个项目不是。它直接：

1. 读 SQL seed
2. 解析真实 `INSERT`
3. 扫描真实课程文件
4. 计算文件类型、大小、预览地址、运行提示

所以 mock 数据模式已经非常接近真实业务形态。

### 7.3 前端是“单文件应用”

`frontend-skeleton/src/main.js` 同时承担：

1. 路由器
2. 状态管理器
3. 页面渲染器
4. 组件模板库
5. 教师后台逻辑
6. 管理员审计逻辑

这使得原型推进很快，但后续维护成本会升高。

### 7.4 课程包是平台的真实数据源

当前平台不是“先有平台，再上传资源”，而是“先有课程包，再围绕课程包建立平台”。所以：

1. `course-sourse` 是业务核心，不是附件目录
2. `seed-full-metadata.sql` 和 `mock/store.js` 都围绕它工作
3. `static.js` 也围绕它做 URL 映射

---

## 8. 当前实现状态观察

### 8.1 已经跑通的核心闭环

1. 注册/登录/登出
2. JWT 登录态恢复
3. 课程列表 -> 课程详情 -> 资源详情
4. 资源下载记录
5. 作业提交记录
6. 教师教学活动统计
7. 管理员资源审计
8. 无数据库时的 mock 演示

### 8.2 仍然可继续优化的点

1. `download-all` 仍是占位实现
2. 前端文件过于集中，建议后续拆分页面模块
3. DTO 只是静态说明，还没有统一校验层
4. 后端路由允许教师访问部分 admin 审计接口，但当前前端审计页主要按管理员入口组织，角色体验还有进一步统一空间
5. `course-sourse` 中草稿目录与正式目录同时在静态映射根内，后续需要更明确的内容边界

---

## 9. 一句话总结

这个项目已经不是单纯的“课程资料展示页”，而是一个带有真实课程资源治理逻辑的教学平台原型：前端用原生单页方式承载展示与交互，后端用手写分层架构承载鉴权、课程、资源、作业和审计，数据库与课程包文件共同构成数据源，而 `resources/policy.js` 是把“原始文件堆”转成“可教学、可展示、可管理的平台资源”的关键枢纽。
