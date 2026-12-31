import type { CascaderOption } from "#comp/ui/cascader.tsx";
import type { Category } from "./use-category.ts";

export type CategoryRow = Category & {
  ancestors: number[];
  path: string;
  childCount: number;
};

// 按树的先序排列，保留接口返回的同级顺序。父分类可能在子分类之后返回。
export function buildCategoryRows(list: Category[]) {
  const children = new Map<number | null, Category[]>();
  for (const item of list) {
    const group = children.get(item.parentId);
    if (group) group.push(item);
    else children.set(item.parentId, [item]);
  }

  const rows: CategoryRow[] = [];
  function visit(parentId: number | null, ancestors: number[], prefix: string) {
    for (const item of children.get(parentId) ?? []) {
      const path = prefix + item.name;
      const childCount = children.get(item.id)?.length ?? 0;
      rows.push({ ...item, ancestors, path, childCount });
      if (childCount) visit(item.id, [...ancestors, item.id], path + " / ");
    }
  }
  visit(null, [], "");
  return rows;
}

export type CategoryStatus = "all" | "enabled" | "disabled";

export function filterCategories(rows: CategoryRow[], keyword: string, status: CategoryStatus, collapsed: number[]) {
  const term = keyword.trim().toLowerCase();
  if (!term && status === "all") {
    const hidden = new Set(collapsed);
    return { visible: rows.filter(row => !row.ancestors.some(id => hidden.has(id))) };
  }

  // 筛选时保留上级路径，不改变清除筛选后的折叠状态。
  const matches = new Set<number>();
  const parents = new Set<number>();
  for (const row of rows) {
    if (status !== "all" && row.enabled !== (status === "enabled")) continue;
    if (!row.name.toLowerCase().includes(term)) continue;
    matches.add(row.id);
    for (const id of row.ancestors) parents.add(id);
  }
  return { visible: rows.filter(row => matches.has(row.id) || parents.has(row.id)), matches };
}

// 构造商品表单级联选项：保留可选分类，以及为到达可选后代而必需的已停用上级分类。
export function buildCategoryCascaderOptions(
  rows: CategoryRow[],
  initialCategoryId: number | null
): CascaderOption<number>[] {
  const byParent = new Map<number | null, CategoryRow[]>();
  for (const row of rows) {
    const group = byParent.get(row.parentId);
    if (group) group.push(row);
    else byParent.set(row.parentId, [row]);
  }

  function build(parentId: number | null): CascaderOption<number>[] {
    const result: CascaderOption<number>[] = [];
    for (const row of byParent.get(parentId) ?? []) {
      const children = build(row.id);
      const selectable = row.enabled || row.id === initialCategoryId;
      if (!selectable && !children.length) continue;
      result.push({
        value: row.id,
        label: row.name,
        pathLabel: row.path + (row.enabled ? "" : "（已停用）"),
        badge: row.enabled ? undefined : "停用",
        selectable,
        disabledReason: selectable ? undefined : "已停用分类不可选，可继续展开选择启用的子分类",
        children: children.length ? children : undefined
      });
    }
    return result;
  }

  return build(null);
}

// 构造分类弹窗的上级分类级联选项：编辑时排除当前分类及其全部下级，避免形成循环。
export function buildParentCategoryCascaderOptions(
  rows: CategoryRow[],
  excludeId?: number
): CascaderOption<number>[] {
  const byParent = new Map<number | null, CategoryRow[]>();
  for (const row of rows) {
    const group = byParent.get(row.parentId);
    if (group) group.push(row);
    else byParent.set(row.parentId, [row]);
  }

  function build(parentId: number | null): CascaderOption<number>[] {
    const result: CascaderOption<number>[] = [];
    for (const row of byParent.get(parentId) ?? []) {
      if (row.id === excludeId) continue;
      const children = build(row.id);
      result.push({
        value: row.id,
        label: row.name,
        pathLabel: row.path,
        badge: row.enabled ? undefined : "停用",
        children: children.length ? children : undefined
      });
    }
    return result;
  }

  return build(null);
}
