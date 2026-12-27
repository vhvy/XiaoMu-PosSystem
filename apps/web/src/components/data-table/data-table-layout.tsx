import type { ReactNode } from "react";

export function DataTableLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-card">
      {children}
    </div>
  );
}

export function DataTableControls({ children }: { children: ReactNode }) {
  return (
    <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto]">
      {children}
    </div>
  );
}
