import type { DataTableColumn } from "#comp/data-table/features.ts";
import { Badge } from "#comp/ui/badge.tsx";
import type { Product } from "./use-product.ts";
import { formatPrice, isLowStock, productTime } from "./product-values.ts";

export const productColumns: DataTableColumn<Product>[] = [
  {
    accessorKey: "code", header: "商品编码", size: 112,
    cell: ({ row }) => <span className="tabular-nums">{row.original.code}</span>
  },
  {
    accessorKey: "name", header: "商品名称", size: 204,
    cell: ({ row: { original: item } }) => (
      <div className="flex items-center gap-2">
        <span className="truncate font-medium" title={item.name}>{item.name}</span>
        {item.isWeighted && <Badge variant="secondary">称重</Badge>}
      </div>
    )
  },
  {
    accessorKey: "salePrice", header: () => <span className="ml-auto">售价（元）</span>, size: 112,
    cell: ({ row }) => <div className="text-right font-medium whitespace-nowrap text-amount tabular-nums">{formatPrice(row.original.salePrice)}</div>
  },
  {
    accessorKey: "stock", header: () => <span className="ml-auto">当前库存</span>, size: 152,
    cell: ({ row: { original: item } }) => (
      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap tabular-nums">
        {!item.trackInventory ? <Badge variant="outline">不跟踪</Badge>
          : isLowStock(item) && <Badge variant="destructive">低库存</Badge>}
        {item.stock}
      </div>
    )
  },
  { accessorKey: "unit", header: "单位", size: 72, enableSorting: false },
  {
    accessorKey: "plu", header: "电子秤 PLU", size: 112, enableSorting: false,
    cell: ({ row }) => <span className="tabular-nums">{row.original.plu ?? "—"}</span>
  },
  {
    accessorKey: "enabled", header: "销售状态", size: 94, enableSorting: false,
    cell: ({ row }) => row.original.enabled
      ? <span className="text-primary">启用</span>
      : <span className="text-muted-foreground">停用</span>
  },
  {
    accessorKey: "barcode", header: "条码", size: 154, enableSorting: false,
    cell: ({ row }) => row.original.barcode ?? "—"
  },
  {
    accessorKey: "category", header: "分类", size: 152, enableSorting: false,
    cell: ({ row }) => <div className="truncate" title={row.original.category?.path}>{row.original.category?.name ?? "未分类"}</div>
  },
  {
    accessorKey: "specification", header: "规格", size: 96, enableSorting: false,
    cell: ({ row }) => (
      <div className="truncate" title={row.original.specification ?? undefined}>
        {row.original.specification ?? "—"}
      </div>
    )
  },
  ...(["updatedAt", "createdAt"] as const).map(key => ({
    accessorKey: key, header: key === "updatedAt" ? "更新时间" : "创建时间", size: 174,
    cell: ({ row }: { row: { original: Product } }) => <span className="tabular-nums">{productTime.format(new Date(row.original[key]))}</span>
  })),
  { accessorKey: "id", header: "ID", size: 80 }
];
