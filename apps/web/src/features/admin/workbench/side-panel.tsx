import { ChevronsLeft } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "#comp/ui/button.tsx";
import { home, type AdminModule, type AdminPage } from "../navigation.ts";

interface SidePanelProps {
  module: AdminModule;
  active: string;
  recent: AdminPage[];
  open: boolean;
  defaultWidth: number;
  onSelect: (id: string) => void;
  onCollapse: () => void;
}

const clampWidth = (width: number) => Math.min(360, Math.max(180, width));

export function SidePanel({ module, active, recent, open, defaultWidth, onSelect, onCollapse }: SidePanelProps) {
  const panel = useRef<HTMLElement>(null);
  const [width, setWidth] = useState<number>();

  function pageButton(page: AdminPage) {
    return (
      <button
        key={page.id}
        type="button"
        aria-current={active === page.id ? "page" : undefined}
        onClick={() => onSelect(page.id)}
        className="flex h-control w-full items-center gap-2 border-l-[3px] border-transparent px-3 text-sm hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:border-primary aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground"
      >
        <page.icon aria-hidden className="size-4 text-amount" />
        {page.id === home.id ? "功能导航" : page.title}
      </button>
    );
  }

  return (
    <aside
      id="admin-side-panel"
      ref={panel}
      hidden={!open}
      aria-label={module.title}
      style={{ width: defaultWidth ? width ?? defaultWidth : 224 }}
      className="absolute inset-y-0 left-full z-20 flex shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground shadow-lg lg:relative lg:left-auto lg:z-auto lg:shadow-none"
    >
      <header className="flex h-panel-title shrink-0 items-center justify-between bg-panel-title pr-1 pl-3 text-sm font-semibold text-panel-title-foreground">
        {module.title}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="收起侧面板"
          aria-label="收起侧面板"
          onClick={onCollapse}
        >
          <ChevronsLeft aria-hidden />
        </Button>
      </header>
      <nav aria-label="页面导航" className="min-h-0 flex-1 overflow-auto py-1">
        {module.pages.map(pageButton)}
        {recent.length > 0 && (
          <>
            <h2 className="mt-3 border-t px-3 py-2 text-xs font-semibold text-muted-foreground">最近访问</h2>
            {recent.map(pageButton)}
          </>
        )}
      </nav>
      <div
        role="separator"
        tabIndex={0}
        aria-label="调整侧面板宽度"
        aria-orientation="vertical"
        aria-valuemin={180}
        aria-valuemax={360}
        aria-valuenow={width ?? defaultWidth}
        className="absolute inset-y-0 -right-0.5 hidden w-1 cursor-col-resize touch-none hover:bg-primary focus-visible:bg-primary lg:block"
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={event => {
          if (event.currentTarget.hasPointerCapture(event.pointerId) && panel.current) {
            setWidth(clampWidth(event.clientX - panel.current.getBoundingClientRect().left));
          }
        }}
        onKeyDown={event => {
          if (!panel.current || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          event.preventDefault();
          setWidth(clampWidth(panel.current.offsetWidth + (event.key === "ArrowRight" ? 10 : -10)));
        }}
        onDoubleClick={() => setWidth(undefined)}
      />
    </aside>
  );
}
