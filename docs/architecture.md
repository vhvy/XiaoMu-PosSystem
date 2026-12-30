# 系统架构

小牧采用客户端和服务端分离的架构。管理端与收银端共用一个 Web 应用，门店内的各台终端连接同一个服务端。服务端集中处理身份认证、业务规则和数据读写。

```text
管理端 /admin ─┐
               ├── HTTP /api ──→ Bun + Hono ── Drizzle ORM ──→ PostgreSQL
收银端 /pos ───┘
```

业务请求通过 HTTP 传输。客户端另通过 WebSocket 连接 `/ws`，用心跳检测服务器连接状态，断线后自动重连。

## 仓库结构

仓库使用 TypeScript 和 ESM，通过 pnpm workspace 管理应用与共享包，由 Turborepo 编排开发和构建任务。

| 目录 | 职责 |
| --- | --- |
| [apps/web](../apps/web/) | React 客户端，包含启动页、登录、管理端工作台和收银端 |
| [apps/server](../apps/server/) | Bun 服务端，提供 Hono 接口、WebSocket 连接和 PostgreSQL 数据访问 |
| [packages/shared](../packages/shared/) | 前后端共用的 Zod 校验规则、类型和权限常量 |

## 跨包依赖与 RPC 类型

```text
packages/shared
  ├── @repo/shared/schema      ──→ apps/server、apps/web
  └── @repo/shared/constants   ──→ apps/server、apps/web

apps/server/src/rpc.ts ──→ dist/rpc.d.ts ──→ @repo/server/rpc ──→ apps/web
```

服务端从 [API 路由](../apps/server/src/routes/index.ts) 推导 [ApiType](../apps/server/src/rpc.ts)。[Web 客户端](../apps/web/src/libs/rpc.ts) 通过 `import type` 引用它，供 Hono RPC 推断请求参数和响应结构，服务端运行时代码留在服务端。

首次构建或契约变化后，在仓库根目录运行 `pnpm --filter @repo/server build` 生成声明，再验证 Web。根目录 `pnpm dev` 通过 Turborepo 同时启动 `@repo/server` 的 `dev:types` 监听任务。单独启动 Vite 时需自行确保声明已更新。

## 应用分层

**客户端**由 TanStack Router 组织页面和登录守卫。`routes/` 负责页面装配，`features/` 按业务组织组件和数据请求。TanStack Query 缓存服务端数据，Zustand 管理会话、连接和工作台状态。

**服务端**由 Hono 挂载 `/api` 下的路由。`routes/` 按客户端分组，`middleware/` 负责鉴权，`modules/` 按业务划分。模块内的路由处理参数校验和响应，服务层执行业务规则并组织数据库事务。

**数据库**使用 PostgreSQL。Drizzle 表定义集中在 [db/schema](../apps/server/src/db/schema/)，结构变更通过[迁移脚本](../apps/server/drizzle/)管理。数据库约束保证编码唯一、关联有效等数据规则，跨表写入由服务层协调。

## 认证与授权

登录后，客户端用 Bearer 令牌访问受保护的接口。刷新时通过 `/api/auth/me` 恢复用户身份、所属端和权限。

服务端先验证会话，再检查会话所属端和账号类型是否匹配 `/api/admin` 或 `/api/pos`。业务接口可进一步检查操作权限或超级管理员身份。普通账号的权限来自同类型且已启用的角色。前端据此显示菜单和操作入口，服务端独立校验每次请求。
