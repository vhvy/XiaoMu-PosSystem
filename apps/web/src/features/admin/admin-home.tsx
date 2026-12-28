import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useAuthStore } from "#stores/auth-store.ts";
import { getAdminModules, home, pageTarget } from "./navigation.ts";

export function AdminHome() {
  const permissions = useAuthStore(state => state.permissions);
  const isSuperAdmin = useAuthStore(state => state.user?.isSuperAdmin === true);
  const modules = getAdminModules(permissions, isSuperAdmin).filter(module => module.id !== home.id);

  return (
    <section className="mx-auto max-w-4xl p-6">
      <h1 className="mb-3 text-lg font-semibold">功能导航</h1>
      <div className="divide-y border bg-card">
        {modules.map(module => (
          <div key={module.id} className="flex items-center gap-4 px-4 py-3 text-sm">
            <h2 className="flex w-28 shrink-0 items-center gap-2 font-semibold">
              <module.icon aria-hidden className="size-5 text-amount" />
              {module.title}
            </h2>
            <div className="flex flex-wrap gap-x-2">
              {module.pages.map(page => (
                <Link
                  key={page.id}
                  {...pageTarget(page.id)}
                  className="flex h-control items-center gap-1 px-2 text-amount hover:bg-accent focus-visible:outline-2"
                >
                  {page.title}
                  <ChevronRight aria-hidden className="size-3.5" />
                </Link>
              ))}
            </div>
          </div>
        ))}
        {!modules.length && <p className="p-4 text-sm text-muted-foreground">暂无可访问的功能</p>}
      </div>
    </section>
  );
}
