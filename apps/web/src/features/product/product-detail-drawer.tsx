import { Pencil } from "lucide-react";
import { Button } from "#comp/ui/button.tsx";
import { Sheet, SheetContent, SheetFooter, SheetTitle } from "#comp/ui/sheet.tsx";
import { ProductFormDrawer, type ProductDrawerProps } from "./product-form-drawer.tsx";
import { formatPrice, isLowStock, productTime } from "./product-values.ts";
import { useProduct, type Product } from "./use-product.ts";

interface DetailProps extends ProductDrawerProps {
  id: number;
  editing: boolean;
  onEdit?: () => void;
}

function ProductDetails({ product }: { product: Product }) {
  const { category } = product;
  const fields = [
    ["商品编码", product.code],
    ["电子秤 PLU", product.plu],
    ["商品条码", product.barcode],
    ["商品分类", category ? category.path + (category.enabled ? "" : "（已停用）") : "未分类"],
    ["规格", product.specification],
    ["计量单位", product.unit],
    ["计价方式", product.isWeighted ? "称重" : "计件"],
    ["售价（元）", formatPrice(product.salePrice)],
    ["最近进价（元）", formatPrice(product.lastPurchasePrice)],
    ["当前库存", product.stock],
    ["最低库存预警", product.minStock],
    ["库存跟踪", !product.trackInventory ? "不跟踪，预警暂不生效" : isLowStock(product) ? "跟踪 · 低库存" : "跟踪"],
    ["备注", product.remark],
    ["创建时间", productTime.format(new Date(product.createdAt))],
    ["更新时间", productTime.format(new Date(product.updatedAt))]
  ] as const;
  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-4">
        <h3 className="font-semibold break-all">{product.name}</h3>
        <span className="shrink-0 text-muted-foreground">{product.enabled ? "已启用" : "已停用"}</span>
      </div>
      <dl className="divide-y border-y text-[13px]">
        {fields.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right wrap-anywhere whitespace-pre-wrap tabular-nums">{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function ProductDetailDrawer({ id, editing, onEdit, ...props }: DetailProps) {
  const query = useProduct(id);
  if (editing && query.data) {
    return <ProductFormDrawer {...props} product={query.data} categoryId={query.data.categoryId} />;
  }

  return (
    <Sheet open onOpenChange={open => { if (!open) props.onClose(); }}>
      <SheetContent>
        <SheetTitle>{editing ? "编辑商品" : "商品详情"}</SheetTitle>
        <div className="-mx-4 min-h-0 flex-1 overflow-auto p-4">
          {query.isFetching && <p role="status">正在加载商品详情…</p>}
          {query.error && (
            <div role="alert" className="flex items-center gap-3 text-destructive">
              {query.error.message}
              <Button variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}>重试</Button>
            </div>
          )}
          {query.data && <ProductDetails product={query.data} />}
        </div>
        <SheetFooter className="shrink-0">
          <Button variant="outline" onClick={props.onClose}>关闭</Button>
          {onEdit && query.data && <Button onClick={onEdit}><Pencil />编辑商品</Button>}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
