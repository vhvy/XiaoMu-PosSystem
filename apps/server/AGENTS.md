# @repo/server

服务端使用 Bun 运行 Hono，依赖由仓库的 pnpm workspace 管理。按业务划分模块，收银端和管理端共享业务逻辑。以下路径相对于本包，目录和文件按需创建。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| `src/index.ts` | Bun 启动入口，处理 `/ws` 的 WebSocket 升级，将 HTTP 请求交给 Hono。 |
| `src/app.ts` | 创建并具名导出 Hono 实例 `app`，注册全局中间件、错误处理和路由。导入时不监听端口或发布服务。 |
| `src/routes/` | `index.ts` 组装 API，`admin.ts` 和 `pos.ts` 分别挂载端级中间件和业务路由。 |
| `src/middleware/` | 放置跨模块复用的认证、权限检查、请求日志等中间件。 |
| `src/modules/<业务名>/` | 按业务命名，如 `auth`、`product`、`order`。每个模块维护自己的接口、校验规则、业务逻辑和数据访问。 |
| `src/db/`、`drizzle/` | 前者管理数据库连接、表结构和关系，后者存放 Drizzle 迁移。 |
| `src/config/`、`src/infrastructure/` | 前者维护服务配置，后者封装 WebSocket 等基础设施。 |
| `src/libs/`、`src/types/` | 放置跨模块通用工具和服务端公共类型。仅单个模块使用的代码留在模块内。 |

跨目录导入优先使用 `#src/*`，同目录可用相对路径。显式写出 `.ts` 扩展名，仅导入类型时使用 `import type`。

## 业务模块分层

- 路由文件处理 HTTP 请求，使用 `@repo/shared/schema` 中的共用规则或模块内规则校验参数，向 Service 传入已校验的数据和必要的用户信息，最后构造响应。由 Hono 处理函数承担 Controller 职责。
- 两端接口有差异时，在同一模块内拆为 `admin.route.ts` 和 `pos.route.ts`。例如商品模块共用查询逻辑，收银端只返回可售商品和允许展示的字段，避免泄露成本价。
- `service.ts` 实现业务规则、数据范围校验和事务编排。使用普通参数和返回值，不依赖 Hono 的 `Context`。跨模块协作通过对方的业务接口完成。
- 事务回调及接收 `tx` 的辅助函数内只能使用传入的 `tx` 连接，禁止混用外部 `db`（已由根目录 `eslint.config.ts` 的 `local/no-db-in-transaction` 校验）；事务内调用的查询或校验辅助函数必须显式接收 `tx` 参数。
- 简单查询可直接写在 Service 中。查询复杂或需要复用时，提取到 `repository.ts`，负责数据库读写，保留数据访问范围限制。

## 路由与权限

- 用 `app.route()` 逐层挂载前缀。由 `app.ts` 挂载 `/api`，`routes/index.ts` 分组，端级路由挂载资源路径，模块内只写相对路径。例如 `/api` → `/pos` → `/products` → `/barcode/:barcode`。
- 登录接口为 `/api/auth/login`，恢复当前身份使用受会话保护的 `/api/auth/me`。逐个声明公开接口，避免将整个认证分组设为公开。
- 管理端和收银端先用 `sessionAuth()` 验证会话，再用 `requireClient("admin")` 或 `requireClient("pos")` 检查端和账号类型。接口按业务要求使用 `requirePermission(...)` 或 `requireSuperAdmin()`，权限码从 `@repo/shared/constants` 引用。
- 路径前缀和前端菜单只用于分组与展示。服务端根据可信身份校验数据访问范围，不能直接信任客户端提交的账号类型或权限。例如退款还要检查订单状态和可退金额。

## 开发与验证

- 在仓库根目录运行 `pnpm --filter @repo/server dev` 可手动启动热重载。自动验证时无需启动开发服务器。
- 在仓库根目录运行 `pnpm --filter @repo/server exec tsc -p tsconfig.json --noEmit` 和 `pnpm exec eslint apps/server/src apps/server/tests`。
- 用 `pnpm --filter @repo/server test` 执行 Bun 隔离测试。数据库用例参考 [商品分类测试](tests/product-category.test.ts) 使用独立的 PGlite 实例。用 `app.request()` 验证接口，按范围覆盖正常访问、未登录、权限不足、跨端访问及失败后的数据状态。
- 修改 RPC 路由、请求或响应类型后，运行 `pnpm --filter @repo/server build` 生成 `dist/rpc.d.ts`，再验证 Web。开发时可用 `pnpm --filter @repo/server dev:types` 监听生成。单独执行 `--noEmit` 不会刷新声明。
- 在本包目录使用 Hono CLI 前先运行 `bunx hono --help`。需要直接验证具名导出的 `app` 时，可用 `bun -e 'import { app } from "./src/app.ts"; console.log((await app.request("/")).status);'`，按需替换请求路径。
- 查阅 Hono 文档时，先从 [文档索引](https://hono.dev/llms.txt) 定位页面，再用 `Accept: text/markdown` 请求正文。
