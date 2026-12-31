import { useState } from "react";
import type { ProductListParams } from "@repo/shared/schema";
import { DataTableFilterForm } from "#comp/data-table/data-table-filter.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";

type Filters = Pick<ProductListParams, "keyword" | "status" | "trackInventory" | "isWeighted">;

interface Props {
  filters: Filters;
  onSearch: (filters: Filters) => void;
  onReset: () => void;
}

const choices = [
  { name: "status", label: "销售状态", options: [["enabled", "启用"], ["disabled", "停用"]] },
  { name: "trackInventory", label: "库存跟踪", options: [[true, "跟踪"], [false, "不跟踪"]] },
  { name: "isWeighted", label: "计价方式", options: [[false, "计件"], [true, "称重"]] }
] as const;

export function ProductFilters({ filters, onSearch, onReset }: Props) {
  const [keyword, setKeyword] = useState(filters.keyword ?? "");
  function search(change: Partial<Filters> = {}) {
    onSearch({ keyword: keyword.trim() || undefined, ...change });
  }

  return (
    <DataTableFilterForm
      onSearch={() => search()}
      onReset={() => {
        setKeyword("");
        onReset();
      }}
    >
      <label className="flex items-center gap-2">
        关键词
        <Input
          type="search" className="w-48" placeholder="编码、条码、名称或规格" maxLength={100}
          value={keyword} onChange={event => setKeyword(event.target.value)}
        />
      </label>
      {choices.map(({ name, label, options }) => {
        const items = [
          { value: "", label: "全部" },
          ...options.map(([value, text]) => ({ value: String(value), label: text }))
        ];
        return (
          <div key={name} className="flex items-center gap-2">
            <label htmlFor={name}>{label}</label>
            <Select
              items={items}
              value={filters[name]?.toString() ?? ""}
              onValueChange={value => search({ [name]: options.find(([v]) => String(v) === value)?.[0] })}
            >
              <SelectTrigger id={name} className="w-21"><SelectValue /></SelectTrigger>
              <SelectContent>
                {items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        );
      })}
    </DataTableFilterForm>
  );
}
