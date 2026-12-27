import type { RowData } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { DataTableInstance } from "./features.ts";

export function DataTableHeader<T extends RowData>({ table }: { table: DataTableInstance<T> }) {
  return (
    <thead className="sticky top-0 z-1 bg-muted text-secondary-foreground">
      {table.getHeaderGroups().map(group => (
        <tr key={group.id}>
          {group.headers.map(header => {
            const { column } = header;
            const sort = column.getIsSorted();
            const Icon = sort === "asc" ? ArrowUp : sort === "desc" ? ArrowDown : ArrowUpDown;
            const label = <table.FlexRender header={header} />;

            return (
              <th
                key={header.id}
                colSpan={header.colSpan}
                style={{ width: header.getSize() }}
                aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
                className="h-[34px] border-r border-b p-0 font-medium last:border-r-0 aria-[sort]:text-primary"
              >
                {!header.isPlaceholder && (column.getCanSort() ? (
                  <button
                    type="button"
                    className="flex h-full w-full items-center gap-1 px-3 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    onClick={column.getToggleSortingHandler()}
                  >
                    {label}
                    <Icon aria-hidden className={sort ? "size-3.5" : "size-3.5 text-muted-foreground"} />
                  </button>
                ) : <span className="px-3">{label}</span>)}
              </th>
            );
          })}
        </tr>
      ))}
    </thead>
  );
}
