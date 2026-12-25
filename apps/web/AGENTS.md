# @repo/web

本包是收银前台和管理后台共用的 React 应用，使用 Vite 和 TanStack Router。以下文件路径相对于本包，命令在仓库根目录运行。

## 页面与路由

- 在 `src/routes/` 定义文件路由，根布局在 `__root.tsx`。收银和管理页面分别放在 `pos/` 和 `admin/`，登录页与各自的 `_auth.tsx` 布局同级。
- `_auth` 是无路径布局，链接使用 `/pos`、`/admin` 等实际 URL。两个布局目前只渲染子路由并处理未匹配路径，尚未实现登录校验。
- 让路由文件负责页面装配，业务组件放在 `src/features/<业务名>/`，可参考 `src/routes/pos/_auth/index.tsx` 对 `PosWorkspace` 的引用。
- 新增、删除或重命名路由后，先运行开发服务器让 Vite 插件更新 `src/routeTree.gen.ts`，检查生成的差异，不要手改。构建脚本会在启动 Vite 前先执行 `tsc -b`。

## 最小布局尺寸

- 收银端、管理端和启动页统一以 **800 × 600 CSS 像素** 为最小设计尺寸，按浏览器内容区计算。最小宽高由 `src/index.css` 的 `#root` 统一设置。
- `AppShell` 使用 `h-full` 继承根节点高度。页面在可用空间内布局，长列表和表格在内容区滚动，避免使用 `h-dvh` 或 `w-screen` 绕过最小尺寸。
- 视口小于下限时保留桌面布局，允许浏览器滚动查看完整界面。不要隐藏根页面的滚动条或强制缩放整个应用。

## 组件与状态

- 跨目录导入优先使用 `package.json` 中的 `#src/*`、`#feat/*`、`#comp/*` 和 `#libs/*`，沿用现有的显式扩展名。仅导入类型时使用 `import type`。
- 优先复用 `src/components/ui/` 下的基础组件。新增组件遵循 `components.json` 的 shadcn 配置，使用 Tailwind CSS 和 `src/index.css` 中的主题变量。
- 跨页面状态放在 `src/stores/`，使用 Zustand。认证状态由 `auth-store.ts` 管理，当前只持久化 `session`。处理刷新和退出时，分别检查用户资料与权限的恢复和清空行为。

## 开发与验证

- 启动开发服务器用 `pnpm --filter @repo/web dev`。改动页面或路由时，在浏览器中验证相关入口、跳转和直接刷新。
- 修改布局时检查 800 × 600 下的主要控件是否可用，再用更小的视口验证能滚动到页面边缘。
- 检查源码和配置用 `pnpm exec eslint apps/web/src apps/web/vite.config.ts --ignore-pattern "**/routeTree.gen.ts"`。
- 运行 `pnpm --filter @repo/web build` 检查类型并构建生产版本。需要检查构建结果时运行 `pnpm --filter @repo/web preview`。
