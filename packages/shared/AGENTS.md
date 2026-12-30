# @repo/shared

本包提供跨包复用的 TypeScript 类型、常量和通用逻辑。

- 按 `package.json` 的 `exports` 公开 API。Zod 校验规则和类型从 `src/schema/index.ts` 导出，权限等常量从 `src/constants/index.ts` 导出。
- 保持依赖方向从应用指向共享包。页面组件、路由和应用状态留在各自应用中。
- 使用方在自己的 `package.json` 中声明 `@repo/shared` 依赖，从 `@repo/shared/schema` 或 `@repo/shared/constants` 导入。包根入口未公开。修改或移除已有导出前，先查找引用并同步更新使用方。

## 验证

在仓库根目录运行 `pnpm exec eslint packages/shared`。本包的 `test` 是占位脚本。修改公开 API 时，按实际使用方的说明执行测试、类型检查或构建。若影响 RPC 类型，先重新生成服务端声明，再验证 Web。若没有使用方，说明本次验证覆盖了哪些内容。
