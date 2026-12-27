import type { AdminPage } from "./navigation.ts";

export function AdminPlaceholder({ page }: { page: AdminPage }) {
  return (
    <div className="grid h-full place-items-center bg-card">
      <div className="flex flex-col items-center gap-2 text-muted-foreground">
        <page.icon aria-hidden className="mb-1 size-10 text-amount" strokeWidth={1.5} />
        <h1 className="font-semibold text-foreground">{page.title}</h1>
        <p className="text-sm">此功能尚未接入</p>
      </div>
    </div>
  );
}
