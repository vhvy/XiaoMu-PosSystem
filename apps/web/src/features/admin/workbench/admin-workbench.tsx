import { Navigate, useNavigate } from "@tanstack/react-router";
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useStore } from "zustand";
import { Tooltip, TooltipContent, TooltipTrigger } from "#comp/ui/tooltip.tsx";
import { createAdminTabs, type CloseMode } from "#stores/admin-tabs.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { getAdminModules, home, pageTarget, type AdminModule } from "../navigation.ts";
import { SidePanel } from "./side-panel.tsx";
import { WorkspaceTabs } from "./workspace-tabs.tsx";
import { ListStateContext } from "./list-state.ts";

function subscribeWidth(listener: () => void) {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
}

function defaultPanelWidth() {
  const width = window.innerWidth;
  if (width < 1024) return 0;
  if (width < 1200) return 180;
  return width < 1440 ? 200 : 240;
}

export function AdminWorkbench({ active, children }: { active: string; children: ReactNode }) {
  const navigate = useNavigate();
  const permissions = useAuthStore(state => state.permissions);
  const isSuperAdmin = useAuthStore(state => state.user?.isSuperAdmin === true);
  const modules = useMemo(() => getAdminModules(permissions, isSuperAdmin), [permissions, isSuperAdmin]);
  const pages = useMemo(() => new Map(modules.flatMap(module =>
    module.pages.map(page => [page.id, page] as const)
  )), [modules]);
  const current = modules.find(module => module.pages.some(page => page.id === active));
  const [store] = useState(() => createAdminTabs(home.id));
  const { tabs, recent, lists, visit, close } = useStore(store);
  const [collapsed, setCollapsed] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const width = useSyncExternalStore(subscribeWidth, defaultPanelWidth);
  const open = width ? !collapsed : overlay;
  const floating = !width && overlay;
  const activity = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);

  // 只登记通过路由校验的页面，直接访问和历史导航同样生效。
  useLayoutEffect(() => {
    if (pages.has(active)) visit(active, new Set(pages.keys()));
  }, [active, pages, visit]);

  if (!current) return <Navigate to="/admin" replace />;

  function select(id: string) {
    setOverlay(false);
    if (active !== id) void navigate(pageTarget(id));
  }

  function closeTabs(id: string, mode: CloseMode) {
    const next = close(id, mode);
    if (active !== next) void navigate({ ...pageTarget(next), replace: true });
    requestAnimationFrame(() => {
      content.current?.parentElement?.querySelector<HTMLButtonElement>(`[data-page="${next}"]`)?.focus();
    });
  }

  function collapse() {
    if (width) setCollapsed(true);
    setOverlay(false);
    activity.current?.querySelector<HTMLButtonElement>("[aria-current]")?.focus();
  }

  function switchModule(module: AdminModule) {
    const target = recent.find(id => module.pages.some(page => page.id === id)) ?? module.pages[0]?.id;
    if (!target) return;
    const same = current?.id === module.id;
    if (!same) void navigate(pageTarget(target));
    if (width) setCollapsed(same && open);
    setOverlay(!width && (!same || !open));
  }

  return (
    <div
      className="relative flex h-full min-h-0 overflow-hidden"
      onKeyDown={event => {
        if (event.key === "Escape" && !event.defaultPrevented && floating) collapse();
      }}
    >
      <div className="relative flex shrink-0">
        <nav
          ref={activity}
          aria-label="管理模块"
          className="flex w-16 flex-col overflow-y-auto bg-frame text-tab-foreground select-none max-lg:w-12"
        >
          {modules.map(module => (
            <Tooltip key={module.id}>
              <TooltipTrigger
                render={<button type="button" />}
                aria-label={module.title}
                aria-current={current.id === module.id ? "true" : undefined}
                aria-expanded={current.id === module.id && open}
                aria-controls="admin-side-panel"
                data-settings={module.id === "settings"}
                onClick={() => switchModule(module)}
                className="flex h-16 shrink-0 flex-col items-center justify-center gap-1 border-l-[3px] border-transparent pr-[3px] text-xs hover:bg-panel-title focus-visible:outline-2 focus-visible:-outline-offset-2 aria-current:border-tab-active aria-current:bg-sidebar aria-current:text-primary data-[settings=true]:mt-auto max-lg:h-12"
              >
                <module.icon aria-hidden className="size-[22px]" />
                <span className="max-lg:hidden">{module.label}</span>
              </TooltipTrigger>
              <TooltipContent side="right">{module.title}</TooltipContent>
            </Tooltip>
          ))}
        </nav>
        <SidePanel
          module={current}
          active={active}
          open={open}
          defaultWidth={width}
          recent={active === home.id ? recent.filter(id => id !== home.id).flatMap(id => pages.get(id) ?? []) : []}
          onCollapse={collapse}
          onSelect={id => {
            select(id);
            requestAnimationFrame(() => content.current?.focus());
          }}
        />
      </div>
      <div inert={floating} className="flex min-w-0 flex-1 flex-col">
        <WorkspaceTabs
          active={active}
          pages={tabs.flatMap(id => pages.get(id) ?? [])}
          onSelect={select}
          onClose={closeTabs}
        />
        <div ref={content} tabIndex={-1} className="min-h-0 flex-1 overflow-auto outline-none">
          <ListStateContext value={lists}>{children}</ListStateContext>
        </div>
      </div>
      {floating && (
        <div aria-hidden className="absolute inset-y-0 right-0 left-12 z-10 bg-frame/20" onClick={collapse} />
      )}
    </div>
  );
}
