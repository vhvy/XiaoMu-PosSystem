import type { ReactNode } from "react";

export function DataTableToolbar({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-toolbar shrink-0 flex-wrap items-center gap-1 border-b bg-toolbar px-2 py-1 text-[13px]">
      {children}
    </div>
  );
}
