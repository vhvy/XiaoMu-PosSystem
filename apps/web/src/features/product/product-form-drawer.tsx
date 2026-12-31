import { useRef, useState } from "react";
import { Checkbox } from "#comp/ui/checkbox.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Label } from "#comp/ui/label.tsx";
import { Textarea } from "#comp/ui/textarea.tsx";
import { AdminDrawer } from "#feat/admin/admin-drawer.tsx";
import type { CategoryRow } from "./category-tree.ts";
import { ProductCategoryCascader } from "./product-category-cascader.tsx";
import { useProductChange, type Product, type ProductChange } from "./use-product.ts";
import { initialValues, parseDraft } from "./product-draft.ts";

export interface ProductDrawerProps {
  rows: CategoryRow[];
  canReadTree: boolean;
  categoryError: Error | null;
  onClose: () => void;
}

interface FormProps extends ProductDrawerProps {
  product?: Product;
  categoryId: number | null;
}

type Draft = ReturnType<typeof initialValues>;
type TextKey = Exclude<keyof Draft, "categoryId" | "isWeighted" | "trackInventory" | "remark">;

export function ProductFormDrawer({ product, categoryId, rows, canReadTree, categoryError, onClose }: FormProps) {
  const [initial] = useState(() => initialValues(product, categoryId));
  const [draft, setDraft] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<TextKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const edited = useRef<Partial<Record<TextKey, boolean>>>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const mutation = useProductChange();

  const parsed = parseDraft(draft, product);
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some(key => {
    const value = draft[key];
    return (typeof value === "string" ? value.trim() : value) !== initial[key];
  });

  function change(patch: Partial<Draft>) {
    setDraft(prev => ({ ...prev, ...patch }));
    if (mutation.error) mutation.reset();
  }

  function getChange(): ProductChange | undefined {
    if (parsed.error) {
      setSubmitted(true);
      requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus());
      return;
    }
    return parsed.change;
  }

  function field(key: TextKey, label: string, options: { required?: boolean; decimal?: boolean; hint?: string } = {}) {
    const id = "product-" + key;
    const error = (submitted || touched[key]) && parsed.error?.issues.find(issue => issue.path[0] === key)?.message;
    const disabled = key === "minStock" && !draft.trackInventory;
    return (
      <div className="grid min-w-0 content-start gap-1.5">
        <Label htmlFor={id} required={options.required}>{label}</Label>
        <Input
          id={id} ref={key === "name" ? nameRef : undefined} autoComplete="off"
          inputMode={options.decimal ? "decimal" : "text"}
          className={options.decimal ? "text-right tabular-nums" : undefined}
          aria-required={options.required} aria-invalid={!!error}
          aria-describedby={error || options.hint ? id + "-help" : undefined}
          value={disabled ? initial.minStock : draft[key]}
          disabled={disabled}
          onBlur={() => { if (edited.current[key]) setTouched(prev => ({ ...prev, [key]: true })); }}
          onChange={event => {
            edited.current[key] = true;
            change({ [key]: event.target.value });
          }}
        />
        {(error || options.hint) && (
          <p id={id + "-help"} role={error ? "alert" : undefined} className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {error || options.hint}
          </p>
        )}
      </div>
    );
  }

  return (
    <AdminDrawer<ProductChange>
      title={product ? "编辑商品" : "新增商品"}
      initialFocus={nameRef} dirty={dirty} disabled={!!product && !dirty}
      submitText="保存商品" successText={product ? "商品已更新" : "商品已创建"}
      mutation={mutation} onClose={onClose} getChange={getChange}
    >
      <div ref={form} className="grid gap-4">
        <dl className="grid grid-cols-2 gap-4 border-b pb-3 text-[13px]">
          <div className="flex flex-wrap items-center gap-x-2">
            <dt className="text-muted-foreground">商品编码</dt>
            <dd className="font-medium tabular-nums">{product?.code ?? "保存时自动分配"}</dd>
          </div>
          <div className="flex flex-wrap items-center gap-x-2">
            <dt className="text-muted-foreground">电子秤 PLU</dt>
            <dd aria-live="polite" className="font-medium tabular-nums">
              {product?.plu ?? (draft.isWeighted ? "保存时自动分配" : "未分配")}
              {product?.plu != null && !draft.isWeighted && "（保留原号）"}
            </dd>
          </div>
        </dl>
        {field("name", "商品名称", { required: true })}
        {field("barcode", "商品条码")}
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="product-category">商品分类</Label>
          <ProductCategoryCascader
            id="product-category"
            rows={rows}
            value={draft.categoryId}
            initialCategoryId={initial.categoryId}
            fallbackCategory={product?.category}
            disabled={!canReadTree || !!categoryError || mutation.isPending}
            onChange={categoryId => change({ categoryId })}
          />
          {(!canReadTree || categoryError) && (
            <p className="text-xs text-muted-foreground">
              {!canReadTree ? "缺少「查看商品分类」权限" : "分类加载失败"}，{product ? "保留原分类" : "无法更改分类"}。
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          {field("specification", "规格")}
          {field("unit", "计量单位", { required: true })}
        </div>
        <label className="flex items-center gap-2">
          <Checkbox checked={draft.isWeighted} onCheckedChange={isWeighted => change({ isWeighted })} />称重商品
        </label>
        {draft.isWeighted && (
          <p className="-mt-2 text-xs leading-5 text-muted-foreground">
            {product?.plu == null ? "首次称重时系统自动分配五位 PLU。" : "沿用原有电子秤 PLU。"}
            条码可留空，请勿填写动态称重条码。计量单位请与电子秤定价单位保持一致（如 kg 或斤）。
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          {field("salePrice", "售价 / 元", { required: true, decimal: true, hint: "非负金额，最多 2 位小数" })}
          {field("lastPurchasePrice", "最近进价 / 元", { decimal: true, hint: "非负金额，最多 2 位小数" })}
        </div>
        <div className="grid gap-3 border-t pt-4">
          <label className="flex items-center gap-2">
            <Checkbox checked={draft.trackInventory} onCheckedChange={trackInventory => change({ trackInventory })} />跟踪库存
          </label>
          <div className="grid grid-cols-2 gap-4">
            {field("minStock", "最低库存预警", { decimal: true, hint: "非负数量，最多 3 位小数" })}
            {product && (
              <div className="grid content-start gap-1.5">
                <span>当前库存（只读）</span>
                <span className="flex h-control items-center justify-end bg-muted px-3 tabular-nums">{product.stock}</span>
              </div>
            )}
          </div>
          {!draft.trackInventory && <p className="text-xs text-muted-foreground">当前不跟踪库存，保留原预警值，预警暂不生效。</p>}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="product-remark">备注</Label>
          <Textarea id="product-remark" value={draft.remark} onChange={event => change({ remark: event.target.value })} />
        </div>
      </div>
    </AdminDrawer>
  );
}
