# @repo/shared

本包提供跨包复用的 TypeScript 类型、常量和通用逻辑。

- 将公开 API 从包根目录的 `index.ts` 导出。`package.json` 的 `exports` 目前只公开 `.`，直接指向 TypeScript 源码。
- 保持依赖方向从应用指向共享包。页面组件、路由和应用状态留在各自应用中。
- 使用方应在自己的 `package.json` 中声明 `@repo/shared` 依赖，并从 `@repo/shared` 导入。修改或移除已有导出前，先查找引用并同步更新使用方。

## 验证

在仓库根目录运行 `pnpm exec eslint packages/shared`。本包暂无独立构建或类型检查脚本，`test` 也是占位脚本。修改公开 API 时，按实际使用方的说明执行类型检查或构建。若没有使用方，说明本次验证覆盖了哪些内容。
