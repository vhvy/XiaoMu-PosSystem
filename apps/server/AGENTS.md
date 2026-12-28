# @repo/server

服务端使用 Bun 运行 Hono，依赖由仓库的 pnpm workspace 管理。按业务划分模块，收银端和管理端共享业务逻辑。以下路径相对于本包，目录和文件按需创建。当前已拆分启动入口和应用实例，`src/routes/` 下的三个文件仍为空，尚未挂载业务路由或鉴权中间件。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| `src/index.ts` | Bun 启动入口，默认导出包含 `port`、`fetch` 的配置。负责协调数据库连接、mDNS 发布及退出清理。 |
| `src/app.ts` | 创建并具名导出 Hono 实例 `app`，注册全局中间件、错误处理和路由。导入时不监听端口或发布服务。 |
| `src/routes/` | `index.ts` 组装 API，`admin.ts` 和 `pos.ts` 分别挂载端级中间件和业务路由。 |
| `src/middleware/` | 放置跨模块复用的认证、权限检查、请求日志等中间件。 |
| `src/modules/<业务名>/` | 按业务命名，如 `auth`、`product`、`order`。每个模块维护自己的接口、校验规则、业务逻辑和数据访问。 |
| `src/db/` | 管理数据库连接、表结构（`schema/`）和迁移（`migrations/`）。 |
| `src/config/`、`src/infrastructure/` | 前者读取并校验配置，后者封装 mDNS、日志输出等技术实现。 |
| `src/libs/`、`src/types/` | 放置跨模块通用工具和服务端公共类型。仅单个模块使用的代码留在模块内。 |

跨目录导入优先使用 `#src/*`，同目录可用相对路径。显式写出 `.ts` 扩展名，仅导入类型时使用 `import type`。

## 业务模块分层

- `route.ts` 处理 HTTP 请求，调用 `schema.ts` 中的规则校验参数，向 Service 传入已校验的数据和必要的用户、店铺信息，最后构造响应。由 Hono 处理函数承担 Controller 职责。
- 两端接口有差异时，在同一模块内拆为 `admin.route.ts` 和 `pos.route.ts`。例如商品模块共用查询逻辑，收银端只返回可售商品和允许展示的字段，避免泄露成本价。
- `service.ts` 实现业务规则、数据范围校验和事务编排。使用普通参数和返回值，不依赖 Hono 的 `Context`。跨模块协作通过对方的业务接口完成。
- 简单查询可直接写在 Service 中。查询复杂或需要复用时，提取到 `repository.ts`，负责数据库读写，保留店铺等访问范围限制。

## 路由与权限

- 用 `app.route()` 逐层挂载前缀。由 `app.ts` 挂载 `/api`，`routes/index.ts` 分组，端级路由挂载资源路径，模块内只写相对路径。例如 `/api` → `/pos` → `/products` → `/barcode/:barcode`。
- 登录等认证接口放在 `/api/auth`，当前用户信息放在 `/api/me`。逐个声明公开接口，避免将整个认证分组设为公开。健康检查可单独挂载到 `/health`。
- 在挂载受保护路由前，先验证会话并将可信身份写入上下文，再检查端访问权限（如 `admin:access`、`pos:access`）。具体接口继续检查操作权限（如 `order:refund`）。
- 路径前缀和前端菜单只用于分组与展示。服务端根据可信身份校验数据归属，不能直接信任客户端提交的账号类型、权限或店铺 ID。例如退款还要检查订单所属店铺、订单状态和可退金额。

## 开发与验证

- 在仓库根目录运行 `pnpm --filter @repo/server dev` 可手动启动热重载。自动验证时无需启动开发服务器。
- 在仓库根目录运行 `pnpm exec tsc -p apps/server/tsconfig.json --noEmit` 和 `pnpm exec eslint apps/server/src`。当前包未定义 `build` 或 `test` 脚本。
- 在本包目录使用 Hono CLI 前先运行 `bunx hono --help`。当前 CLI 无法直接识别具名导出的 `app`，可用 `bun -e 'import { app } from "./src/app.ts"; console.log((await app.request("/")).status);'` 验证路由。按需替换请求路径，受保护接口应覆盖正常访问、未登录、权限不足和跨店访问。
- 查阅 Hono 文档时，先从 [文档索引](https://hono.dev/llms.txt) 定位页面，再用 `Accept: text/markdown` 请求正文。
