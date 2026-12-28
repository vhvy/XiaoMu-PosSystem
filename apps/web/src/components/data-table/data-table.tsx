import type { RowData } from "@tanstack/react-table";
import { useLayoutEffect, useRef } from "react";
import { LoaderCircle, SearchX } from "lucide-react";
import { DataTableHeader } from "./data-table-header.tsx";
import type { DataTableInstance } from "./features.ts";

interface DataTableProps<T extends RowData> {
  table: DataTableInstance<T>;
  loading: boolean;
  emptyText?: string;
  currentId?: string;
  onCurrentChange: (id: string) => void;
  onRowDoubleClick?: (row: T) => void;
  initialScroll?: { top: number; left: number };
  onScroll?: (top: number, left: number) => void;
}

export function DataTable<T extends RowData>({
  table, loading, emptyText = "暂无数据", currentId, onCurrentChange, onRowDoubleClick, initialScroll, onScroll
}: DataTableProps<T>) {
  const { rows } = table.getRowModel();
  const activeId = rows.find(row => row.id === currentId)?.id;
  const container = useRef<HTMLDivElement>(null);
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (restored.current || !initialScroll || !rows.length) return;
    container.current?.scrollTo(initialScroll);
    restored.current = true;
  }, [initialScroll, rows.length]);

  return (
    <div
      ref={container}
      onScroll={event => onScroll?.(event.currentTarget.scrollTop, event.currentTarget.scrollLeft)}
      className="min-h-0 flex-1 overflow-auto bg-card text-card-foreground"
      aria-busy={loading}
    >
      <table
        className="w-full table-fixed border-separate border-spacing-0 text-left text-[13px]"
        style={{ minWidth: table.getTotalSize() }}
      >
        <DataTableHeader table={table} />
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.id}
              tabIndex={row.id === (activeId ?? rows[0]?.id) ? 0 : -1}
              aria-selected={row.id === activeId}
              className="h-[34px] scroll-mt-[34px] even:bg-muted/30 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-row-selected aria-selected:shadow-[inset_3px_0_var(--primary)]"
              onClick={event => {
                if ((event.target as HTMLElement).closest("button,a,input,select,textarea")) return;
                event.currentTarget.focus({ preventScroll: true });
                onCurrentChange(row.id);
              }}
              onDoubleClick={event => {
                if ((event.target as HTMLElement).closest("button,a,input,select,textarea")) return;
                onRowDoubleClick?.(row.original);
              }}
              onKeyDown={event => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onCurrentChange(row.id);
                  return;
                }
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                const next = index + (event.key === "ArrowUp" ? -1 : 1);
                const target = rows[next];
                if (!target) return;
                onCurrentChange(target.id);
                event.currentTarget.closest("tbody")?.rows[next]?.focus();
              }}
            >
              {row.getAllCells().map(cell => (
                <td key={cell.id} className="border-b border-border/60 px-3 py-1 break-all">
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div role="status" className="flex flex-col items-center gap-2 py-12 text-sm text-muted-foreground">
          {loading ? <LoaderCircle className="size-6 animate-spin" /> : <SearchX className="size-6" />}
          {loading ? "正在加载…" : emptyText}
        </div>
      )}
    </div>
  );
}
