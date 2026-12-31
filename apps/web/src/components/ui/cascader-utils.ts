export interface CascaderOption<T extends string | number = number> {
  value: T;
  label: string;
  pathLabel?: string;
  badge?: string;
  selectable?: boolean;
  disabledReason?: string;
  children?: CascaderOption<T>[];
}

export type CascaderEntry<T extends string | number> =
  | { kind: "empty"; key: string }
  | { kind: "option"; key: string; option: CascaderOption<T> };

export function isOptionSelectable<T extends string | number>(option: CascaderOption<T>) {
  return option.selectable !== false;
}

export function findCascaderOptionPath<T extends string | number>(
  options: CascaderOption<T>[],
  target: T | null
): CascaderOption<T>[] {
  if (target === null) return [];
  function walk(nodes: CascaderOption<T>[], prefix: CascaderOption<T>[]): CascaderOption<T>[] | undefined {
    for (const node of nodes) {
      const next = [...prefix, node];
      if (node.value === target) return next;
      if (node.children?.length) {
        const found = walk(node.children, next);
        if (found) return found;
      }
    }
  }
  return walk(options, []) ?? [];
}

// 根据当前展开路径派生可见列，只渲染包含子项的后续列。
export function buildCascaderColumns<T extends string | number>(
  options: CascaderOption<T>[],
  expandedPath: T[]
): CascaderOption<T>[][] {
  const columns: CascaderOption<T>[][] = [options];
  let current = options;
  for (const activeValue of expandedPath) {
    const match = current.find(node => node.value === activeValue);
    if (!match?.children?.length) break;
    columns.push(match.children);
    current = match.children;
  }
  return columns;
}

export function buildColumnEntries<T extends string | number>(
  nodes: CascaderOption<T>[],
  level: number,
  emptyOptionLabel?: string
): CascaderEntry<T>[] {
  const items: CascaderEntry<T>[] = nodes.map(option => ({
    kind: "option",
    key: `${level}:${String(option.value)}`,
    option
  }));
  if (level === 0 && emptyOptionLabel !== undefined) {
    items.unshift({ kind: "empty", key: "0:__empty__" });
  }
  return items;
}

export function resolveCascaderLabel<T extends string | number>(params: {
  value: T | null;
  selectedNodes: CascaderOption<T>[];
  fallbackLabel?: string;
  emptyOptionLabel?: string;
  placeholder: string;
}) {
  const { value, selectedNodes, fallbackLabel, emptyOptionLabel, placeholder } = params;
  if (value === null) return emptyOptionLabel ?? placeholder;
  if (selectedNodes.length) {
    const target = selectedNodes[selectedNodes.length - 1];
    return target?.pathLabel ?? selectedNodes.map(node => node.label).join(" / ");
  }
  return fallbackLabel || emptyOptionLabel || placeholder;
}

// 保证 roving tabIndex 始终落在当前可见的选项上，避免子列收起后焦点目标悬空。
export function resolveActiveEntryKey<T extends string | number>(
  columns: CascaderOption<T>[][],
  activeKey: string | undefined,
  preferredKey: string | undefined,
  emptyOptionLabel?: string
): string | undefined {
  const visibleKeys = new Set<string>();
  columns.forEach((nodes, level) => {
    for (const entry of buildColumnEntries(nodes, level, emptyOptionLabel)) {
      visibleKeys.add(entry.key);
    }
  });
  if (activeKey && visibleKeys.has(activeKey)) return activeKey;
  if (preferredKey && visibleKeys.has(preferredKey)) return preferredKey;
  return visibleKeys.values().next().value;
}
