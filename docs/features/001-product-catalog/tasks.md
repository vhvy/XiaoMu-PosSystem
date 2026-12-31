# 管理端商品档案管理任务清单

- [x] T01 [AC-04, AC-05, AC-09, AC-13] 用户在 [商品表](/apps/server/src/db/schema/product.ts) 定义从 1000 起的整数 Identity 编码、独立 10000～99999 非循环 PLU 序列、可空唯一 PLU 及范围约束、称重标识，生成并核对迁移。完成标准为历史数据、约束、序列位置、隔离建库和类型检查均通过。
- [x] T02 [AC-01, AC-02, AC-04, AC-05, AC-07, AC-10] 按 [002 决策](/docs/decisions/002-product-code-and-scale-plu.md) 在 [product.ts](/packages/shared/src/schema/product.ts) 实现并从 [index.ts](/packages/shared/src/schema/index.ts) 导出商品列表查询（含 `isWeighted` 筛选）、新增、编辑、启停的严格 Zod 校验规则（含价格/最低库存精度正则、可空字段归一及拒绝 code、plu 和其他未知字段）。完成标准：`pnpm exec eslint packages/shared` 通过。
- [x] T03 [AC-01, AC-02, AC-03, AC-08] 路由依赖 T02，真实查询另依赖 T01。在 [服务](/apps/server/src/modules/product/product.service.ts) 与 [路由](/apps/server/src/modules/product/admin.route.ts) 实现 `GET /api/admin/products`（关键词、状态、库存跟踪、称重标识、父分类递归子分类与未分类筛选、编码数值排序、多字段分页、返回整数编码、可空 PLU、分类路径与当前库存）和 `GET /api/admin/products/:id`（含 `product:read` 权限检查与 404）。完成标准：接口类型完整，查询逻辑准确。
- [x] T04 [AC-01, AC-04, AC-05, AC-06, AC-07, AC-09, AC-10, AC-13] 依赖 T03。完善商品新增（系统从 1000 起生成编码、称重时独立分配 PLU、同事务初始化 `0.000` 库存）、编辑（编码不可变、首次称重分配 PLU、切换计价和启停均保留原号、停用分类保留保护、不改库存、关闭跟踪保留 `minStock`）与幂等启停接口，不提供删除路由；挂载到 [admin.ts](/apps/server/src/routes/admin.ts) 并运行 `pnpm --filter @repo/server build` 刷新 RPC 类型。完成标准：服务端 `tsc`、`eslint` 与 `build` 全部通过。
- [x] T05 [AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-13] 按 T02 运行 [路由测试](/apps/server/tests/product-route.test.ts)，依赖 T04 编写 `/apps/server/tests/product.test.ts`（PGlite 隔离实例 + `app.request()`），覆盖鉴权跨端、筛选排序（含称重筛选）、父分类递归、拒绝写入编号、两套独立取号、PLU 保留与耗尽回滚、零库存初始化、停用分类保护、409/400 冲突校验回滚、关闭跟踪保留 `minStock`、无删除接口及幂等启停，并运行 `pnpm --filter @repo/server test`。完成标准：全部服务端测试通过。
- [x] T06 [AC-01, AC-11, AC-12] 依赖 T04 的路由声明。在 `@repo/web` 新增右侧全高抽屉组件 `/apps/web/src/components/ui/sheet.tsx` 与带未保存拦截的 `/apps/web/src/features/admin/admin-drawer.tsx`；在 [navigation.ts](/apps/web/src/features/admin/navigation.ts) 将“商品列表”权限改为 `product:read`，新建 `/apps/web/src/routes/admin/_auth/products.tsx` 并通过 Vite 更新 [routeTree.gen.ts](/apps/web/src/routeTree.gen.ts)。完成标准：路由权限拦截与抽屉基础交互就绪。
- [x] T07 [AC-02, AC-03, AC-10, AC-12, AC-13] 依赖 T06。实现 `/apps/web/src/features/product/` 下的 `use-product.ts`、`product-category-panel.tsx`、`product-columns.tsx`、`product-filters.tsx` 及 `products.tsx` 列表主视图（页内左侧可折叠分类树、整数编码展示与复制、独立 PLU 列、无分类读权限提示、工具栏、筛选栏、分页排序表格、称重/低库存/不跟踪文字标注、标签状态缓存及启停确认弹窗）。完成标准：列表与分类树交互完整，支持 `800×600` 响应收折。
- [x] T08 [AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-11, AC-12, AC-13] 依赖 T07。实现右侧全高只读详情抽屉 `product-detail-drawer.tsx`（含计价方式与一键切入编辑）与新增/编辑表单抽屉 `product-form-drawer.tsx`（含只读商品编码与 PLU、首次分配和保留原号提示、请求不传编号、称重勾选及电子秤 PLU/单位提示、无库存输入框、停用分类保留、无分类读权限防误清空、关闭跟踪保留预警值提示、失焦/提交校验、未保存三选项拦截与错误保留）。完成标准：完整覆盖新增、查看、编辑与异常恢复流程。
- [x] T09 [AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13] 依赖 T05, T08。运行全仓 lint、类型检查、构建命令，并在浏览器对正式页面开展实际验证（权限显隐、直访刷新、分类树筛选、自动编码、PLU 首次分配与保留、称重标识、抽屉未保存拦截、`800×600` 及更小视口、明暗主题和纯键盘操作）。完成标准：全部自动命令通过且页面实测无阻断缺陷。
- [x] T10 [AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13] 依赖 T09。委派独立审查（`review-feature`）对照 [规格](/docs/features/001-product-catalog/spec.md)、[001 决策](/docs/decisions/001-product-lifecycle-and-inventory-init.md)、[002 决策](/docs/decisions/002-product-code-and-scale-plu.md) 与代码复核测试和验收证据，记录并处理遗留问题。完成标准：独立审查通过且无未决阻塞项。
- [x] T11 [AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, AC-13] 依赖 T10。向用户交付人工验收清单，由用户实测并明确确认验收通过后更新功能状态。

## 进度记录

- 2026-12-31 开始实施 T02、T03/T04 路由部分及 T06～T08。按用户分工，T01、商品服务实现和数据库联调由用户接手。先按已确认的接口契约建立共享校验和服务类型，独立验证路由及前端，保留 T05、T09～T11 的完整验收。
- 2026-12-31 T02 共享校验已导出，`pnpm --config.verify-deps-before-run=false exec eslint packages/shared` 和 `pnpm --filter @repo/server build` 通过。T03/T04 五条路由已挂载，服务声明未接入时合法请求返回 501。下一步用替身验证请求边界并接入页面。
- 2026-12-31 T03/T04 路由与 T05 路由边界测试完成。[路由测试](/apps/server/tests/product-route.test.ts) 使用鉴权和服务替身，4 组 76 个断言通过，涵盖权限、数值与未知字段、错误传播和无删除接口。服务端 tsc、lint、build 和 `pnpm --filter @repo/server test`（隔离运行 24 项）通过。尚未验证真实查询、编码序列、分类锁、库存事务和幂等性。
- 2026-12-31 T06 完成。Vite 已生成路由树，核对只有商品页变化。Chrome 加载生产构建并拦截 API，验证刷新、无读权限重定向、只读工具栏、表单焦点与三选项离开拦截。T07 完成，实测分类搜索、筛选、排序、翻页、切换标签、滚动恢复、启停确认和无分类权限零分类请求。800×600 下收起分类浮层，640×440 下可滚动至边缘，1440×850 下检查深色布局。修复窄屏工具栏提示换行引起的列表跳动。
- 2026-12-31 T08 完成。`bun test apps/web/tests/product-catalog.test.ts` 3 项 17 个断言通过。模拟 API 验证创建、详情切编辑、保留停用分类与最低库存、只读库存、409 与断网恢复、键盘校验、防重和关闭后焦点归还。T09 局部验证通过，Web 构建产物 `products-DR1vt-wo.js`，ESLint 无错误，已有 button 组件 Fast Refresh 警告和 Vite 大包提示。pnpm 在沙箱内使用 `--config.verify-deps-before-run=false` 复用已安装依赖。下一步按本轮范围独立审查，真实服务接入后再联调全量 AC。
- 2026-12-31 T10 局部独立审查首轮通过，无确认缺陷，无需第二轮。范围为 `313ef00` 上的 T02、T03/T04 路由和服务声明、T05 路由测试、T06～T08、T09 局部验证，含未跟踪源码与测试。审查者复跑上述路由与前端测试、Chrome 隔离 API 验证（同一生产构建），并确认未接入服务时五条有效请求均返回 501。主代理另实测全程键盘打开、校验、修正、放弃并归还焦点，以及 15 秒超时后保留输入、解除锁定且只发送一次。代码审查后未改动。
- 2026-12-31 下一步由用户完成 T01 及 T03/T04 的业务实现。按 [ProductService](/apps/server/src/modules/product/product.service.ts) 提供五个方法并将导出的 `productService` 绑定到实现，保持金额与库存为十进制字符串、分类路径为字符串，日期由 RPC 序列化。重新构建服务端声明后补齐 T05 的 PGlite 集成测试、T09 真实联调、T10 剩余范围审查及 T11 人工验收。当前状态为开发中。

### 2026-12-31 商品编码与 PLU 修订

- 按 [002 决策](/docs/decisions/002-product-code-and-scale-plu.md) 取消手工填写、修改编码及占号重试。补充 AC-13，恢复 T02、T07、T08 待验证，T06 沿用上一轮结果。T01、T03～T05 和 T09～T11 仍未全量通过。修订前服务端 tsc 已因用户在写的 `getProductList(params)` 参数未使用报 TS6133。下一步先调整路由与前端契约。

- T02、T07、T08 修订后复验通过。T03/T04 沿用路由挂载和权限链，仅调整校验及返回类型声明。T05 路由部分和前端 `bun test --isolate apps/server/tests/product-route.test.ts apps/web/tests/product-catalog.test.ts` 共 9 项 198 个断言通过。三个写接口均在调用服务前拒绝客户端编号。分类测试建档也已省略编码。
- T09 局部验证使用 `pnpm --filter @repo/server exec tsc -p tsconfig.build.json --noUnusedParameters false` 单次生成 RPC，未修改项目配置。正常服务端类型检查、build 和 lint 仍受上述 TS6133 和未使用参数规则阻塞。共享校验和受影响前端 lint、Web 构建通过。Chrome 载入生产构建 `products-CqG0OBVm.js`，模拟接口验证只读编号、复制、无 PLU、首次分配提示、耗尽错误、转回计件保留原号、再次沿用和写请求不含编号，并回归权限、标签、分类、明暗主题和三种视口。后续需独立复审本轮变更并在用户完成服务后联调。

- 2026-12-31 T10 编号修订范围首轮独立复审通过，无确认缺陷，无需第二轮。覆盖 002 决策、规格计划、共享校验、路由响应声明、表单与列表及测试（含未跟踪文件）。复审者重跑 9 项针对性测试、2 项分类测试和同版 Chrome 模拟验证。主代理复跑服务端全部 25 项测试通过，Web 构建通过，保留已有 Fast Refresh 警告和 Vite 包大小提示。完整功能保持开发中。下一步为 T01 补齐 PLU 列与约束、迁移，T03/T04 完成服务并恢复标准构建。之后验证编码排序、并发取号、持久化保号、99999 上限、耗尽回滚及库存事务，再完成 T05、T09～T11。

### 2026-12-31 接入商品服务与迁移

- 按本次续做授权核实此前由用户接手的部分。五条接口、表模型、路由与 PGlite 用例已在暂存区，首次运行商品相关 25 项均通过。继续补齐缺少的迁移、分类锁、幂等更新及测试，保留原暂存内容。
- T01 完成。运行 `pnpm --filter @repo/server db:generate --name=product_catalog`，沿用原约束名 `product_barcode_key`，补充[迁移](/apps/server/drizzle/20261231101139_product_catalog/migration.sql)的加锁预检与续号。旧表没有称重标识或 PLU，存量默认计件。拒绝非数字、越界、整数转换后重复及无法续号的最大整数。再次生成无差异。[迁移测试](/apps/server/tests/product-migration.test.ts) 3 项 24 个断言通过。仅在临时 PostgreSQL 17.12 运行 `pnpm --filter @repo/server db:migrate` 成功，未连接业务库。
- T03、T04 完成。核实递归筛选、排序、分类路径、详情和库存事务。编辑即使保留原分类也取共享锁，允许原停用分类。重复启停不再改更新时间。服务端 `exec tsc -p tsconfig.json --noEmit` 和 `build` 通过，刷新 RPC。另用独立连接锁定商品，再同时请求首次称重，`pg_stat_activity` 确认两条 FOR UPDATE 均在等待，释放后均取得 10000，下一件称重商品取得 10001。
- T05 完成。补充商品路径 ID 边界、相同状态时间戳、两套编号同值、编码超过五位等回归。`pnpm --filter @repo/server test` 46 项通过，`bun test apps/web/tests` 4 项通过。修复迁移测试引号后，复跑[迁移](/apps/server/tests/product-migration.test.ts)、[路由](/apps/server/tests/product-route.test.ts)、[商品服务](/apps/server/tests/product.test.ts)和[前端](/apps/web/tests/product-catalog.test.ts)共 30 项 457 个断言通过，三个服务端测试文件另行严格类型检查通过。三个包按计划执行 ESLint 无错误，保留原有 button Fast Refresh 警告。pnpm 使用 `--config.verify-deps-before-run=false` 复用已安装依赖。
- T09 进行中。Web 构建通过，保留已有 Vite 大包提示。Chrome 加载生产构建 `products-CqG0OBVm.js` 对接 Hono 和临时 PostgreSQL，验证直访、刷新、四种管理权限、无分类权限零分类请求且保留原分类、父级筛选、重复条码保留输入、建档、查看详情转编辑、首次称重、计件、停启及再次称重沿用原号。下一步验证视口和键盘，进行 T10 独立审查。

- T09 完成。同版生产页面在 800×600 验证分类浮层、键盘校验、Esc、继续及放弃编辑、焦点归还，640×440 横纵滚动均达 160 像素，1440×850 切换明暗样式并复制编码。切换工作台标签恢复筛选与选行，浏览器后退及遮罩触发未保存确认，拦截网络请求模拟断线，连按回车只提交一次且输入保留。隔离 PostgreSQL 取到 99999 后，新建称重与首次转称重均返回 409，商品库存快照一致，计件建档和保号切换正常。其余未改动页面沿用同构建上一轮证据。下一步 T10。

- T10 首轮独立审查通过，未发现确认缺陷，无需第二轮。覆盖 `313ef00` 之上的 T01、T03～T05 及 T09 真实服务联调与回归，包括暂存、未暂存、未跟踪的迁移与测试。审查者复跑 `bun test --isolate apps/server/tests apps/web/tests/product-catalog.test.ts` 共 50 项 687 个断言通过，在临时 PostgreSQL 上验证权限、检索、创建、并发编辑、保号和启停。AC-11、AC-12 沿用未改动前端同版独立审查证据及本轮浏览器复测。审查后只更新进度文档，临时服务及数据库已清理。
- T01～T10 通过，状态为待验收。下一步 T11 按下表人工验收，由用户确认结果。业务库未执行迁移，部署前须核实历史编码可转换。

### 2026-12-31 商品列表分类栏布局反馈

- 按用户反馈重新打开 T07、T09、T10，范围限 AC-02、AC-03、AC-12 的布局与交互回归。T07 已将分类树移至表格旁，顶部操作与筛选区、底部分页通栏，分类栏由 208px 收至 160px。展开按钮沿用分类管理页的透明触发器，保留键盘焦点与展开语义。已更新 [Web 开发规则](/apps/web/AGENTS.md)和[工作台布局规范](/apps/web/docs/design/admin-workbench.md)。
- T09 局部复测通过。Web 生产构建 `products-VAco3noi.js`、`bun test apps/web/tests` 4 项 44 个断言通过，Web ESLint 无错误，保留已有 Fast Refresh 警告和大包提示。Chrome 使用模拟数据直访并刷新页面，验证 1440、1024、800、640 像素宽度，分类与表头顶边齐平，搜索与收起操作同排，明暗主题下展开、收起和选中时箭头背景均透明。检查键盘焦点、分类筛选与搜索、收折后表格滚动位置、窄屏浮层及无分类权限降级。未变更业务逻辑和接口。下一步 T10 局部独立复审。

- T10 局部独立复审首轮通过，无确认缺陷。复审范围为本次未暂存的分类栏、共享列表布局及规则，复跑 Web 测试及同版 Chrome 模拟验证。主代理另验切换标签恢复选中分类、折叠项和当前行，收起筛选区后两侧仍对齐，用户、角色、权限列表仍保持全宽。后端及未变化的范围沿用上轮结论。恢复待验收，T11 保留。

### 2026-12-31 分类栏收起后的入口

- 按反馈复验 T07、T09、T10 的 AC-02、AC-03、AC-12。T07 宽屏下收起按钮位于搜索框右侧，收起后在表格左侧保留 32px 窄条，显示“分类”和当前筛选名称，点击整条均可展开。窄屏保留原工具栏浮层入口。
- T09 局部验证通过。Web 构建 `products-sBogjrdZ.js`、`bun test apps/web/tests` 4 项 44 个断言、Web ESLint 无错误，原有 Fast Refresh 和包体积提示保留。Chrome 模拟数据验证收起按钮位置和 Tab 顺序、箭头与窄条中部点击、空格与回车、切换标签及视口后保留状态、搜索词和列表滚动保持、无分类权限、明暗主题与窄屏浮层。下一步 T10 局部复审。

- T10 分类栏局部独立复审通过。已在同版 Chrome 复现宽屏收起和窄条展开、标签恢复、窄屏浮层及权限降级，前端 4 项测试通过。无需修复。

### 2026-12-31 商品表单必填标记

- T08、T09 局部复验通过。仅调整新增和编辑商品抽屉，名称、单位和售价标签右侧使用红色星号，保留原有必填语义和错误提示。Web 构建 `products-BKHz6Alb.js`、前端 4 项测试和 ESLint 通过，保留已有警告。Chrome 模拟接口验证新增与编辑、明暗主题、三个星号与必填属性对应、空白提交报错，复跑分类栏操作通过。下一步 T10 复审标签。

- T10 表单标记局部独立复审通过，无确认缺陷。复审者以同版构建和模拟接口检查浅色新增、深色编辑、星号、可访问名称及空值校验，复跑 4 项测试通过。未改动后端，沿用此前真实联调结论。恢复待验收，T11 等待人工确认。

### 2026-12-31 全仓必填红星、列宽压缩与级联分类选择器

- 按用户反馈重新打开并完成 T07、T08、T09、T10 局部范围（AC-02、AC-03、AC-06、AC-07、AC-11、AC-12）。
- 必填红星与规范：在[全局交互规范](/apps/web/docs/design/interaction.md)写入必填项标签右侧红色星号 `*`（`text-destructive`、`aria-hidden="true"`）+ `aria-required` 规则；为[Label](/apps/web/src/components/ui/label.tsx)和[TextField](/apps/web/src/components/form/text-field.tsx)增加 `required` 属性，统一替换商品表单、分类弹窗、用户表单、角色表单和门店资料中的“（必填）”或必填标注。
- T07 列宽压缩：[商品表格列](/apps/web/src/features/product/product-columns.tsx)压缩售价（140→112）、当前库存（220→152，间距缩为 `gap-1.5`）和规格（128→96，增加单行省略与 `title`）。
- T08 通用级联选择器：在 `src/components/ui/` 新增[Popover](/apps/web/src/components/ui/popover.tsx)、[Cascader](/apps/web/src/components/ui/cascader.tsx)与[cascader-utils.ts](/apps/web/src/components/ui/cascader-utils.ts)，并在[ProductCategoryCascader](/apps/web/src/features/product/product-category-cascader.tsx)和[商品表单抽屉](/apps/web/src/features/product/product-form-drawer.tsx)接入，支持任意层级选择、停用上级含启用后代路径保留且禁止直选、编辑保留原停用分类、无分类读权限降级、方向键与 `Esc` 仅关浮层；同时为表单文本字段补充已编辑门控避免空表单首次点击分类时因失焦提示下移。
- T09 局部验证通过：沙箱宿主机无 node/bun/npx（`chrome_devtools` MCP 无法启动），通过只读挂载隔离容器（`oven/bun:1` 与 `node:22-slim` + Chromium Playwright，未改动宿主机 `node_modules`）完成验证：`bun test apps/web/tests/product-catalog.test.ts` 5 项 52 个断言通过，Web ESLint 0 错误（保留既有 button Fast Refresh 警告），`tsc -b && vite build` 生成 `products-CuGKQzYn.js` 通过；Chromium 模拟接口实测列宽、三层自动展开、悬停、父级圆圈直选、停用分支、键盘/Esc/单次 Tab、800×600/640×440、明暗主题、全仓 5 个表单红星与无分类读权限零请求。
- T10 两轮独立只读复审通过：首轮针对 `products-CKh8YM45.js` 提出 2 项一般缺陷（`Cascader` 缺少 roving `tabIndex` 导致 `Tab` 逐项遍历、单列展开时底部提示撑宽出现右侧空白）；主代理在 `cascader.tsx` 修复并补充回归用例后构建 `products-CuGKQzYn.js`，第二轮独立只读复审确认 2 项均已修复且无阻断或重要缺陷（残留 1 项一般级鼠键混用边界：键盘聚焦子列后用鼠标悬停收起子列会导致 `activeKey` 悬空，点击选项或按 `Tab`/`Esc` 可恢复）。未改动后端，真实联调沿用此前结论。恢复待验收，T11 等待用户人工确认。
- 按用户要求对 [Cascader](/apps/web/src/components/ui/cascader.tsx) 与 [cascader-utils.ts](/apps/web/src/components/ui/cascader-utils.ts) 做结构拆分：将列派生、条目组装、文案解析与可见活动项校验抽为纯函数，在 `cascader.tsx` 内拆出 `CascaderRow` 和 `CascaderColumn` 两个私有子组件，并顺带用 `resolveActiveEntryKey` 收敛了上述子列收起时 `activeKey` 悬空的边界。复跑 `bun test apps/web/tests/product-catalog.test.ts`（5 项 55 个断言）、Web ESLint（0 错误）与 `tsc -b && vite build`（`products-Biod_Y9W.js`）均通过；本轮纯结构拆分未再重跑 Chromium 与第三轮独立复审，待人工验收时一并核对。
- 按用户要求将 [分类弹窗](/apps/web/src/features/product/category-dialog.tsx) 的上级分类也接入通用 `Cascader`（补充 `buildParentCategoryCascaderOptions` 排除自身及下级子树与单元测试），并通过 `bun test`（5 项 60 个断言）、ESLint（0 错误 0 警告）与 `tsc -b && vite build`（`categories-BZ9pvA1A.js`、`products-D5NDcwGI.js`）。

### 2026-12-31 人工验收通过

- 2026-12-31 T11 完成。用户明确确认商品档案管理功能（AC-01～AC-13 及全仓必填红星、列宽压缩、商品表单与分类弹窗级联选择器等全部优化项）人工验收通过。勾选 T11，同步将 [路线图](/docs/roadmap.md) 中“商品档案管理”状态更新为**已完成**。

## 接入真实服务后的人工验收清单

前置条件为已完成迁移并接入商品服务的隔离测试库，准备完整权限、只读、无商品权限、可编辑但无分类读取权限的管理账号及收银端会话。详细数据和断言见 [商品档案管理规格](/docs/features/001-product-catalog/spec.md)。

| 编号 | 操作与预期结果 |
| --- | --- |
| AC-01 | 切换各角色访问菜单、直访及 API。无权时隐藏入口并回到工作台，未登录返回 401，跨端或缺权限返回 403。 |
| AC-02 | 组合筛选、排序、翻页、选行、滚动再切换标签。检查整数编码排序、编码复制、独立 PLU、金额、库存和状态显示，切回恢复原视图。 |
| AC-03 | 核对工具栏与筛选通栏、分类搜索与表头齐平。宽屏点搜索框右侧收起按钮，再点左侧窄条展开，核对分类筛选保留。搜索并收折三级分类，移开鼠标核对箭头无独立底色。切换父分类和未分类，核对后代匹配，无分类权限时只显示基本选项且不请求分类。 |
| AC-04 | 在空库交替新增普通和称重商品。编码从 1000 递增，PLU 仅称重时从 10000 递增。确认编号只读、空条码可重复、最近进价和称重提示正确。 |
| AC-05 | 分别建档跟踪与不跟踪商品，核对零库存和事务回滚。表单没有库存输入，额外提交库存字段返回 400。 |
| AC-06 | 编辑停用分类中的商品，原分类可保留，其他停用分类不可选。无分类权限编辑不清空原分类。 |
| AC-07 | 试填空白必填项、超精度数值和重复条码，尝试在写请求中夹带 code 或 plu。检查首错聚焦、只读字段 400、重复条码 409、输入保留与数据不变。 |
| AC-08 | 只读与可编辑账号分别查看详情。核对编号、完整分类路径、库存、时间等信息及编辑入口显隐。 |
| AC-09 | 修改价格并首次开启称重后关闭库存跟踪。重新读取，确认 PLU 已分配，编码、原预警值与库存不变，预警暂不生效。 |
| AC-10 | 确认停用，重复提交同一状态，再启用。核对幂等、库存与分类不变，删除及不存在目标返回 404。 |
| AC-11 | 修改后关闭、按 Esc、点遮罩及后退，检查三种选择。模拟重复提交、断网和超时，确认只发一次并保留输入。 |
| AC-12 | 在 800×600、更小视口与宽屏切换主题，用键盘完成校验和取消，检查滚动、控件可达、长文本、金额和焦点归还。 |
| AC-13 | 已有 PLU 的商品转回计件、停启、再转称重，确认原号保留。在隔离库取完 99999 后验证新取号失败且不改数据，普通建档与已有 PLU 的商品不受影响。 |
