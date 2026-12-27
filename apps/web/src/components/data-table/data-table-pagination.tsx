import type { RowData } from "@tanstack/react-table";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "#comp/ui/button.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "#comp/ui/tooltip.tsx";
import type { DataTableInstance } from "./features.ts";

interface DataTablePaginationProps<T extends RowData> {
  table: DataTableInstance<T>;
  pending?: boolean;
}

export function DataTablePagination<T extends RowData>({
  table, pending = false
}: DataTablePaginationProps<T>) {
  const { pageIndex, pageSize } = table.state.pagination;
  const pages = table.getPageCount();
  const total = table.getRowCount();
  const start = pageIndex * pageSize;
  const previous = table.getCanPreviousPage();
  const next = table.getCanNextPage();

  function pageButton(label: string, Icon: typeof ChevronLeft, enabled: boolean, go: () => void) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={<Button variant="toolbar" size="icon-sm" disabled={pending || !enabled} />}
          aria-label={label}
          onClick={go}
        >
          <Icon />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <nav aria-label="分页" className="flex h-10 shrink-0 items-center gap-1 border-t bg-background px-3 text-[13px] tabular-nums">
      <span className="mr-auto text-muted-foreground" aria-live="polite">
        {pending ? "正在加载…" : (
          <>
            {total > start && <span className="mr-3 text-foreground">{start + 1}–{Math.min(start + pageSize, total)}</span>}
            共 {total} 条
          </>
        )}
      </span>
      <div className="mr-2 flex items-center gap-2 border-r pr-3">
        每页
        <Select value={pageSize} onValueChange={size => { if (size) table.setPageSize(size); }}>
          <SelectTrigger size="sm" aria-label="每页条数" className="w-18">
            <SelectValue />
          </SelectTrigger>
          <SelectContent side="top">
            {[10, 20, 50, 100].map(size => (
              <SelectItem key={size} value={size}>{size}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        条
      </div>
      {pageButton("首页", ChevronFirst, previous, () => table.firstPage())}
      {pageButton("上一页", ChevronLeft, previous, () => table.previousPage())}
      <span className="min-w-16 text-center">
        {pending ? "—" : `${pages ? pageIndex + 1 : 0} / ${pages}`}
      </span>
      {pageButton("下一页", ChevronRight, next, () => table.nextPage())}
      {pageButton("末页", ChevronLast, next, () => table.lastPage())}
    </nav>
  );
}
