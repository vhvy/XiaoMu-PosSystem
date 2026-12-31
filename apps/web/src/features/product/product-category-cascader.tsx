import { useMemo } from "react";
import { Cascader } from "#comp/ui/cascader.tsx";
import { buildCategoryCascaderOptions, type CategoryRow } from "./category-tree.ts";

interface FallbackCategory {
  id: number;
  path: string;
  enabled: boolean;
}

interface ProductCategoryCascaderProps {
  id?: string;
  rows: CategoryRow[];
  value: number | null;
  initialCategoryId: number | null;
  fallbackCategory?: FallbackCategory | null;
  disabled?: boolean;
  onChange: (value: number | null) => void;
}

export function ProductCategoryCascader({
  id,
  rows,
  value,
  initialCategoryId,
  fallbackCategory,
  disabled,
  onChange
}: ProductCategoryCascaderProps) {
  const options = useMemo(
    () => buildCategoryCascaderOptions(rows, initialCategoryId),
    [rows, initialCategoryId]
  );

  const fallbackLabel = useMemo(() => {
    if (value === null) return undefined;
    const row = rows.find(item => item.id === value);
    if (row) return row.path + (row.enabled ? "" : "（已停用）");
    if (fallbackCategory && fallbackCategory.id === value) {
      return fallbackCategory.path + (fallbackCategory.enabled ? "" : "（已停用）");
    }
    return undefined;
  }, [value, rows, fallbackCategory]);

  return (
    <Cascader
      id={id}
      options={options}
      value={value}
      onValueChange={onChange}
      emptyOptionLabel="未分类"
      fallbackLabel={fallbackLabel}
      ariaLabel="商品分类"
      nestedHint="点击左侧圆圈可选上级分类，点击名称展开下级"
      disabled={disabled}
    />
  );
}
