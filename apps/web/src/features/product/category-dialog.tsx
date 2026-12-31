import { useRef, useState } from "react";
import { createProductCategorySchema, updateProductCategorySchema } from "@repo/shared/schema";
import { Cascader } from "#comp/ui/cascader.tsx";
import { Checkbox } from "#comp/ui/checkbox.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Label } from "#comp/ui/label.tsx";
import { AdminDialog } from "#feat/admin/admin-dialog.tsx";
import { buildParentCategoryCascaderOptions, type CategoryRow } from "./category-tree.ts";
import { useCategoryChange, type CategoryChange } from "./use-category.ts";

export type CategoryAction =
  | { type: "create"; parentId: number | null }
  | { type: "edit" | "status" | "delete"; row: CategoryRow };

interface CategoryDialogProps {
  action: CategoryAction;
  rows: CategoryRow[];
  onClose: () => void;
  onSaved: (id: number, parentId: number | null) => void;
}

export function CategoryDialog({ action, rows, onClose, onSaved }: CategoryDialogProps) {
  const current = action.type === "create" ? undefined : action.row;
  const initialParent = action.type === "create" ? action.parentId : action.row.parentId;
  const input = useRef<HTMLInputElement>(null);
  const nameEdited = useRef(false);
  const [name, setName] = useState(current?.name ?? "");
  const [parentId, setParentId] = useState(initialParent);
  const [enabled, setEnabled] = useState(current?.enabled ?? true);
  const [touched, setTouched] = useState(false);
  const mutation = useCategoryChange(id => onSaved(id, parentId));

  if (action.type === "status") {
    const { row } = action;
    const verb = row.enabled ? "停用" : "启用";
    return (
      <AdminDialog<CategoryChange>
        title={`${verb}商品分类`}
        submitText={`${verb}分类`}
        successText={`分类已${verb}`}
        destructive={row.enabled}
        getChange={() => ({ type: "status", id: row.id, enabled: !row.enabled })}
        mutation={mutation}
        onClose={onClose}
      >
        <p className="break-all">确认{verb}分类「{row.path}」？</p>
        <p className="mt-2 text-sm text-muted-foreground">仅修改当前分类，子分类和商品的状态保持不变。</p>
      </AdminDialog>
    );
  }

  if (action.type === "delete") {
    return (
      <AdminDialog<CategoryChange>
        title="删除商品分类"
        destructive
        submitText="删除分类"
        successText="分类已删除"
        getChange={() => ({ type: "delete", id: action.row.id })}
        mutation={mutation}
        onClose={onClose}
      >
        <p className="break-all">删除分类「{action.row.path}」？删除后无法恢复。</p>
        <p className="mt-2 text-sm text-muted-foreground">分类下有商品或子分类时，需先将它们移出。</p>
      </AdminDialog>
    );
  }

  const parentOptions = buildParentCategoryCascaderOptions(rows, current?.id);
  const dirty = name.trim() !== (current?.name ?? "") || parentId !== initialParent || enabled !== (current?.enabled ?? true);
  const schema = current ? updateProductCategorySchema : createProductCategorySchema;
  const parsed = schema.safeParse({ name, parentId, enabled });
  const error = touched && !parsed.success ? parsed.error.issues[0]?.message : undefined;

  return (
    <AdminDialog<CategoryChange>
      title={current ? `编辑分类「${current.name}」` : initialParent === null ? "新增商品分类" : "新增子分类"}
      initialFocus={input}
      dirty={dirty}
      disabled={!!current && !dirty}
      submitText={current ? "保存修改" : "创建分类"}
      successText={current ? "分类已更新" : "分类已创建"}
      mutation={mutation}
      onClose={onClose}
      getChange={() => {
        if (!parsed.success) {
          setTouched(true);
          requestAnimationFrame(() => input.current?.focus());
          return;
        }
        return current
          ? { type: "edit", id: current.id, json: parsed.data }
          : { type: "create", json: parsed.data };
      }}
    >
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="category-name" required>分类名称</Label>
          <Input
            id="category-name"
            ref={input}
            autoComplete="off"
            value={name}
            placeholder="最多 50 个字符"
            maxLength={50}
            aria-required
            aria-invalid={!!error}
            aria-describedby={error ? "category-name-error" : undefined}
            onBlur={() => { if (nameEdited.current) setTouched(true); }}
            onChange={event => {
              nameEdited.current = true;
              setName(event.target.value);
            }}
            onKeyDown={event => {
              if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
            }}
          />
          {error && <p id="category-name-error" role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="category-parent">上级分类</Label>
          <Cascader
            id="category-parent"
            options={parentOptions}
            value={parentId}
            onValueChange={setParentId}
            emptyOptionLabel="无（顶级分类）"
            ariaLabel="上级分类"
            nestedHint="点击左侧圆圈可选上级分类，点击名称展开下级"
            disabled={mutation.isPending}
          />
          {current && current.childCount > 0 && parentId !== initialParent && (
            <p className="text-xs text-muted-foreground">保存后，下级分类将一起移动。</p>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={enabled} onCheckedChange={setEnabled} />启用此分类
        </label>
      </div>
    </AdminDialog>
  );
}
