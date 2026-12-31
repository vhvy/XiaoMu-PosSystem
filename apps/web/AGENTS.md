# @repo/web

本包是收银前台和管理后台共用的 React 应用，使用 Vite 和 TanStack Router。以下文件路径相对于本包，命令在仓库根目录运行。

## 页面与路由

- 在 `src/routes/` 定义文件路由，根布局在 `__root.tsx`。收银和管理页面分别放在 `pos/` 和 `admin/`，登录页与各自的 `_auth.tsx` 布局同级。
- `_auth` 是无路径布局，链接使用 `/pos`、`/admin` 等实际 URL。两端的 `_auth.tsx` 均在 `beforeLoad` 中调用 `requireLogin` 校验登录状态和端类型。管理端工作台放在管理端 `_auth` 内，登录页只共用外壳。
- 让路由文件负责页面装配，业务组件放在 `src/features/<业务名>/`，可参考 `src/routes/pos/_auth/index.tsx` 对 `PosWorkspace` 的引用。
- 新增、删除或重命名路由后，先运行开发服务器让 Vite 插件更新 `src/routeTree.gen.ts`，检查生成的差异，不要手改。构建脚本会在启动 Vite 前先执行 `tsc -b`。

## UI 与交互规范

修改界面前，按任务范围阅读下表中所有适用的文档。纯数据处理、接口或构建配置改动无需阅读。

| 任务范围 | 必读文档 |
| --- | --- |
| 启动页、收银端、管理端及共享组件的视觉与布局 | [全局视觉规范](docs/design/visual.md) |
| 涉及输入、选择、导航、提交、反馈或键盘操作 | [全局交互规范](docs/design/interaction.md) |
| 管理端工作台及接入工作台的业务页面 | [管理端工作台规范](docs/design/admin-workbench.md) |

- 文档约定目标行为，判断实现进度以当前源码和配置为准。“必须”和“禁止”是约束，“应当”是默认做法，偏离时说明原因，“可以”是可选项。“待讨论”不作为实现要求。
- 按本次任务范围落实规范，保留未涉及的功能。遇到规范冲突或现有实现与目标不一致时，指出具体差异，避免自行改写规范来迁就实现。
- 树节点的展开箭头必须保留 `aria-expanded` 语义，展开和收起时图标按钮自身都保持透明。使用带 `aria-expanded:bg-*` 的按钮变体前先核对用途，树箭头可参考[商品分类筛选](/apps/web/src/features/product/product-category-panel.tsx)。验收时移开鼠标，分别检查展开、收起、选中行和键盘焦点，避免箭头常驻色块。

## 最小布局尺寸

- 收银端、管理端和启动页统一以 **800 × 600 CSS 像素** 为最小设计尺寸，按浏览器内容区计算。最小宽高由 `src/index.css` 的 `#root` 统一设置。
- `AppShell` 使用 `h-full` 继承根节点高度。页面在可用空间内布局，长列表和表格在内容区滚动，避免使用 `h-dvh` 或 `w-screen` 绕过最小尺寸。
- 视口小于下限时保留桌面布局，允许浏览器滚动查看完整界面。不要隐藏根页面的滚动条或强制缩放整个应用。

## 组件与状态

- 跨目录导入优先使用 `package.json` 中的 `#src/*`、`#feat/*`、`#comp/*` 和 `#libs/*`，沿用现有的显式扩展名。仅导入类型时使用 `import type`。
- 优先复用 `src/components/ui/` 下的基础组件。新增组件遵循 `components.json` 的 shadcn 配置，使用 Tailwind CSS 和 `src/index.css` 中的主题变量。
- 保持组件扁平：禁止在 `.map()` 渲染回调里声明事件处理函数或大段条件分支；列表项或单列逻辑较复杂时，拆成同文件内的私有子组件，用提前 `return` 拉平分支。
- 不依赖 React 状态或 DOM 的纯计算（树构造、路径查找、文案格式化等）提到组件外部或独立 `*.ts` 工具文件，避免和 JSX 混写，也便于单元测试。
- 本包已启用 React Compiler，常规派生值直接计算即可，无需为可读性付出代价去手写大量 `useMemo` / `useCallback`。
- 跨页面状态放在 `src/stores/`，使用 Zustand。认证状态由 `auth-store.ts` 管理，当前只持久化 `session`。处理刷新和退出时，分别检查用户资料与权限的恢复和清空行为。

## 开发与验证

- 启动开发服务器用 `pnpm --filter @repo/web dev`。改动页面或路由时，在浏览器中验证相关入口、跳转和直接刷新。
- 修改布局时检查 800 × 600 下的主要控件是否可用，再用更小的视口验证能滚动到页面边缘。
- 检查源码和配置用 `pnpm exec eslint apps/web/src apps/web/vite.config.ts --ignore-pattern "**/routeTree.gen.ts"`。
- 前端通过 `@repo/server/rpc` 引用生成的声明。首次构建、声明缺失或 RPC 契约变更后，先运行 `pnpm --filter @repo/server build` 或确认 `dev:types` 已成功刷新声明。
- 运行 `pnpm --filter @repo/web build` 检查类型并构建生产版本。需要检查构建结果时运行 `pnpm --filter @repo/web preview`。
