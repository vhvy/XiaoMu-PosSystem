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
