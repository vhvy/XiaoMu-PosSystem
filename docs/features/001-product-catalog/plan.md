# 管理端商品档案管理实施计划

## 修订依据与分工

- [规格](/docs/features/001-product-catalog/spec.md) 沿用 [001 商品生命周期与库存初始化](/docs/decisions/001-product-lifecycle-and-inventory-init.md)，按 [002 商品编码与电子秤 PLU](/docs/decisions/002-product-code-and-scale-plu.md) 取消手填、改号和手工占号重试。身份、权限、库存、定价和分类规则保持不变。
- [商品表](/apps/server/src/db/schema/product.ts) 正在修改，已声明整数 Identity 编码、称重标识和独立 PLU 序列。[已有迁移](/apps/server/drizzle/20261229061328_equal_xavin/migration.sql) 中的编码为字符串。数据库模型、迁移和服务业务实现由用户负责。
- [管理端路由](/apps/server/src/routes/admin.ts) 已挂载商品接口，[商品页](/apps/web/src/routes/admin/_auth/products.tsx) 已接入工作台。本轮同步共享校验、路由响应声明、前端和边界测试。真实服务接入前，合法请求返回 501，前端用隔离响应验证。
- 遵循 [视觉规范](/apps/web/docs/design/visual.md)、[交互规范](/apps/web/docs/design/interaction.md) 和 [工作台规范](/apps/web/docs/design/admin-workbench.md)。

## 分包改动

### 共享校验和路由

- [商品 Schema](/packages/shared/src/schema/product.ts) 复用同一份严格的新增与编辑字段集合，保留两个公开导出和输出类型。允许修改条码及称重标识，拒绝传入 `code`、`plu`、`stock`、`quantity` 及其他未知字段。启停只接收布尔 `enabled`。
- [商品路由](/apps/server/src/modules/product/admin.route.ts) 沿用 [权限定义](/packages/shared/src/constants/permissions/product.ts) 和 Hono 校验。列表行、详情、创建和编辑结果使用 [ProductDetail 声明](/apps/server/src/modules/product/product.service.ts)，新增只读的 `code: number` 和 `plu: number | null`，不可从写入参数推断这两个字段。商品 ID 仍作路径参数。状态响应保留 `{ id, enabled }`。
- 用 [路由测试](/apps/server/tests/product-route.test.ts) 检查请求在进入服务前被拒绝或按契约传参，核对返回类型和业务错误传播。

### 数据库及服务（用户实施）

- 保留内部主键 `id`。`code` 使用非空唯一整数，目标为 `GENERATED ALWAYS AS IDENTITY`，起始和最小值 1000，步长 1。Identity 自带序列，不再同时维护额外的 `productCodeSeq`。插入时省略该列，编辑和启停不更新该列。
- `plu` 为独立可空唯一整数，增加范围检查。使用 `xiaomupos.product_plu_seq`，起始和最小值 10000，最大值 99999，步长 1，不循环。`is_weighted` 为非空布尔值，默认关闭。保留条码唯一约束和 [库存表](/apps/server/src/db/schema/product-inventories.ts) 的关联。
- 迁移前检查历史编码是否含非数字、转换后重复、低于起点或超出整数范围的值。存在不兼容数据时先核对映射，不静默重编号。保留商品 ID、条码前导零、库存和分类关系。迁移后下一个编码大于已用最大值且不小于 1000。核对已有称重档案的 PLU 分配和序列位置。
- 服务负责递归分类查询、分页、组装完整档案、分配 PLU、初始化库存和错误映射。编码按数值排序，关键词按编码十进制文本、条码、名称、规格匹配。保留 [分类删除保护](/apps/server/src/modules/product/product-category.service.ts)。

### 管理端

- [表格列](/apps/web/src/features/product/product-columns.tsx) 和 [详情](/apps/web/src/features/product/product-detail-drawer.tsx) 分开展示编码与 PLU。未分配显示“—”，已转回计件的商品仍显示已有 PLU。[列表](/apps/web/src/features/product/products.tsx) 复制编码时转换为十进制文本。
- [表单](/apps/web/src/features/product/product-form-drawer.tsx) 新增时说明系统分配编码，编辑时只读展示。无 PLU 时按称重勾选状态提示保存时分配或未分配，有 PLU 时展示原值并说明保留。[草稿](/apps/web/src/features/product/product-draft.ts) 不存储或提交两个编号。[查询与变更](/apps/web/src/features/product/use-product.ts) 继续使用 RPC 类型，保存后刷新列表。
- 复用 [分类树](/apps/web/src/features/product/product-category-panel.tsx)、[筛选](/apps/web/src/features/product/product-filters.tsx)、[抽屉](/apps/web/src/features/admin/admin-drawer.tsx) 和 [工作台导航](/apps/web/src/features/admin/navigation.ts) 的权限与交互逻辑。[前端测试](/apps/web/tests/product-catalog.test.ts) 覆盖草稿和显示状态。

## 接口契约与业务细节

### 路由与权限（前缀 `/api/admin/products`，继承 `sessionAuth()` + `requireClient("admin")`）

| 方法与路径 | 权限 | 说明 |
| --- | --- | --- |
| `GET /` | `product:read` | 分页查询；支持 `page`、`pageSize`、`keyword`、`category`（`"uncategorized"` 或正整数 ID，递归包含子分类）、`status`（`"enabled" \| "disabled"`）、`trackInventory`（`"true" \| "false"`）、`isWeighted`（`"true" \| "false"`）、`sortBy`（`id \| code \| name \| salePrice \| stock \| createdAt \| updatedAt`）、`sortOrder`（`asc \| desc`） |
| `GET /:id` | `product:read` | 查询单个商品完整档案（含 `category: { id, name, path, enabled } \| null`、`isWeighted` 与 `stock`）；不存在返回 404 |
| `POST /` | `product:create` | 新增商品（`z.strictObject`），返回 201 及创建后的商品信息 |
| `PATCH /:id` | `product:update` | 编辑商品（`z.strictObject`，与新增使用相同的可写字段），返回 200 及更新后的商品信息 |
| `PATCH /:id/status` | `product:update` | 启停商品（`{ enabled: boolean }`），返回 200；幂等更新 |

### 数值、空值与事务规则

- **金额与数量校验**：不使用浮点传输。`salePrice` 与 `lastPurchasePrice` 按 `/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/` 校验；`minStock` 按 `/^(0|[1-9]\d{0,10})(\.\d{1,3})?$/` 校验；可空文本字段（`barcode`、`specification`、`remark`）去空白后空串转为 `null`。
- **取号与并发** 新增称重商品时在事务内获取下一 PLU，计件商品写入 `null`。编辑时先锁定商品行，再按最新值判断，仅当目标为称重且原 PLU 为空才取号。其余情况保留原值，启停不取号。序列允许跳号，耗尽时返回明确的业务错误并回滚修改。条码冲突按 `product_barcode_key` 转为 409，不以改号重试。
- **零库存初始化**：新增商品插入成功后，在同一事务内立即插入 `product_inventories(product_id, quantity = '0.000')`，任一步骤失败整事务回滚。
- **分类校验与行锁**：
  - 新增时若 `categoryId !== null`，用 `FOR SHARE` 锁定该分类行，不存在或 `enabled = false` 返回 400。
  - 编辑时先 `FOR UPDATE` 锁定商品行（不存在返回 404）；若 `categoryId !== null`，用 `FOR SHARE` 锁定目标分类行，不存在返回 400，且仅当 `categoryId !== existing.categoryId` 且目标分类 `enabled = false` 时返回 400。
- **父分类递归筛选**：`category` 为正整数时，使用 PostgreSQL `WITH RECURSIVE` 查询该分类及其全部后代分类 ID，再筛选 `product.category_id IN (...)`；分类不存在时返回空列表而非报错。

### 界面状态与缓存

- 使用 [useListState](/apps/web/src/features/admin/workbench/list-state.ts)（页面标识 `"products"`）在工作台标签存续期内保留：`page`、`pageSize`、`keyword`、`category`、`status`、`trackInventory`、`isWeighted`、`sortBy`、`sortOrder`、`categoryCollapsed`（树节点折叠 ID 集合）、`treeOpen`（宽屏分栏收折状态）、`currentId` 和表格滚动位置。
- 仅在 `permissions.includes(PERMISSIONS.PRODUCT_CATEGORY_READ.code)` 时启用 `useCategory()` 查询，避免触发无权 403 请求。

## 实现顺序

1. 先同步 T02 和 T03/T04 的请求校验、响应声明，验证路由并重新生成 RPC。
2. 复用 T06 的页面基础，调整 T07/T08 列表与抽屉，运行前端测试和模拟 API 浏览器检查。
3. 用户完成 T01 模型与迁移及 T03/T04 服务。两部分可按同一接口契约并行开发。
4. 接入服务后补齐 T05 PGlite 集成测试，复核 T09 构建和真实联调、T10 独立审查及 T11 人工验收。

## 依赖与风险

- **迁移与测试** 核对 Drizzle 迁移和 PGlite 隔离建库均支持 Identity 与独立 PLU 序列。同步检查 [分类测试](/apps/server/tests/product-category.test.ts) 等直接插入商品的场景，启用 Identity 后省略编码。不得在真实库执行取号边界测试。
- **RPC 类型刷新**：服务端路由变更后须先运行 `pnpm --filter @repo/server build` 刷新 `dist/rpc.d.ts`，再执行 `@repo/web` 类型检查与构建。
- **低宽度布局密度**：商品列表列较多，且含页内分类树，须在 `800×600` 下确保分类树默认收起为浮层、表格支持横向滚动且不隐藏工具栏主按钮。

## 验收与验证映射

| 验收条件 | 自动化测试 / 实际验证方式 |
| --- | --- |
| AC-01 | `product.test.ts` 覆盖未登录(401)、收银端跨端(403)、缺权限(403)及无写入；浏览器以无/只读/完整权限账号验证导航、直访重定向与按钮显隐 |
| AC-02 | 校验编码数值排序（9999 在 10000 前）、组合筛选分页与标签恢复。浏览器核对编码复制、独立 PLU 列和空值展示 |
| AC-03 | `product.test.ts` 覆盖父分类递归含多级子分类、未分类与不存在分类 ID；浏览器验证页内分类树搜索、筛选、折叠及无 `product_category:read` 降级表现 |
| AC-04 | 隔离库按普通、称重交替建档，验证编码从 1000、PLU 从 10000 独立递增，以及空条码、前导零、称重默认值和最近进价。浏览器核对分配提示和提交体 |
| AC-05 | `product.test.ts` 断言 `trackInventory` 为 `true/false` 建档均存在 `quantity = "0.000"` 库存行、失败事务回滚以及携带 `quantity/stock` 返回 400 |
| AC-06 | `product.test.ts` 覆盖新增停用/不存在分类拒绝、编辑保留原停用分类允许、切换其他停用分类拒绝且数据不变；浏览器验证无 `product_category:read` 编辑不误清空分类 |
| AC-07 | `product.test.ts` 覆盖条码 409 冲突、伪造 `code` 或 `plu` 返回 400、负数/超精度/空串 400 及失败后数据不变；浏览器验证表单聚焦首个错误且保留输入 |
| AC-08 | `product.test.ts` 覆盖 `GET /:id` 返回整数编码、可空 PLU、完整路径、称重标识、库存与 404；浏览器验证右侧全高只读详情抽屉与“编辑商品”无缝切换 |
| AC-09 | `product.test.ts` 覆盖编辑条码、售价、进价与称重标识后编码不变、首次称重获 PLU 及关闭 `trackInventory` 后 `minStock` 与 `quantity` 均不变 |
| AC-10 | `product.test.ts` 覆盖 `DELETE` 不可用(404)、连续停用幂等、启用恢复、不存在 ID 返回 404 且库存和分类状态不变；浏览器验证确认弹窗 |
| AC-11 | 浏览器实测新增/编辑抽屉修改后点关闭、Esc、遮罩和路由切换的三选项拦截、提交锁定防重及断网/报错恢复 |
| AC-12 | 浏览器实测 `800×600`、更小视口与宽屏响应布局、明暗主题切换、纯键盘操作与焦点归还 |
| AC-13 | 隔离库验证并发首次转称重、转回计件、停用、再启用、再次称重、99999 上限和耗尽回滚。浏览器核对保留原号和错误恢复 |

### 可执行验证命令（均在仓库根目录运行）

```bash
# 用户完成模型后生成并核对迁移
pnpm --filter @repo/server db:generate
bun test --isolate apps/server/tests/product-route.test.ts
bun test apps/web/tests/product-catalog.test.ts
pnpm --filter @repo/server test
pnpm --filter @repo/server exec tsc -p tsconfig.json --noEmit
pnpm --filter @repo/server build
pnpm exec eslint packages/shared
pnpm exec eslint apps/server/src apps/server/tests
pnpm exec eslint apps/web/src apps/web/tests apps/web/vite.config.ts --ignore-pattern "**/routeTree.gen.ts"
pnpm --filter @repo/web build
```
