import { ContextMenu } from "@base-ui/react/context-menu";
import { Check, ChevronDown, X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "#comp/ui/dropdown-menu.tsx";
import type { CloseMode } from "#stores/admin-tabs.ts";
import { home, type AdminPage } from "../navigation.ts";

interface WorkspaceTabsProps {
  pages: AdminPage[];
  active: string;
  onSelect: (id: string) => void;
  onClose: (id: string, mode: CloseMode) => void;
}

export function WorkspaceTabs({ pages, active, onSelect, onClose }: WorkspaceTabsProps) {
  const bar = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    bar.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active, pages.length]);

  return (
    <nav aria-label="工作区标签" className="flex h-panel-title shrink-0 items-stretch bg-frame text-tab-foreground">
      <div ref={bar} className="flex min-w-0 flex-1 gap-px overflow-x-auto [scrollbar-width:none]">
        {pages.map((page, index) => (
          <ContextMenu.Root key={page.id}>
            <ContextMenu.Trigger
              data-active={active === page.id}
              className="flex shrink-0 items-center bg-tab pr-1 text-[13px] hover:bg-panel-title data-[active=true]:bg-tab-active data-[active=true]:text-tab-active-foreground"
              onMouseDown={event => {
                if (event.button === 1) event.preventDefault();
              }}
              onAuxClick={event => {
                if (event.button === 1 && page.id !== home.id) onClose(page.id, "one");
              }}
            >
              <button
                type="button"
                data-page={page.id}
                aria-current={active === page.id ? "page" : undefined}
                className="flex h-full items-center gap-1.5 px-2.5 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:font-semibold"
                onClick={() => onSelect(page.id)}
                onKeyDown={event => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const offset = event.key === "ArrowLeft" ? -1 : 1;
                  const next = (index + offset + pages.length) % pages.length;
                  bar.current?.querySelectorAll<HTMLButtonElement>("[data-page]")[next]?.focus();
                }}
              >
                <page.icon aria-hidden className="size-4" />
                {page.title}
              </button>
              {page.id !== home.id && (
                <button
                  type="button"
                  aria-label={`关闭${page.title}`}
                  title={`关闭${page.title}`}
                  className="grid size-6 place-items-center rounded-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-2"
                  onClick={() => onClose(page.id, "one")}
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              )}
            </ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Positioner className="z-50">
                <ContextMenu.Popup className="min-w-40 rounded-lg border border-input bg-popover p-0.5 text-popover-foreground shadow-md outline-none">
                  <DropdownMenuItem disabled={page.id === home.id} onClick={() => onClose(page.id, "one")}>
                    关闭
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!pages.some(item => item.id !== page.id && item.id !== home.id)}
                    onClick={() => onClose(page.id, "others")}
                  >
                    关闭其他标签
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={index === pages.length - 1} onClick={() => onClose(page.id, "right")}>
                    关闭右侧标签
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={pages.length === 1} onClick={() => onClose(page.id, "all")}>
                    关闭全部
                  </DropdownMenuItem>
                </ContextMenu.Popup>
              </ContextMenu.Positioner>
            </ContextMenu.Portal>
          </ContextMenu.Root>
        ))}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<button type="button" />}
          aria-label="已打开的标签"
          title="已打开的标签"
          className="grid w-9 place-items-center hover:bg-panel-title focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <ChevronDown aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {pages.map(page => (
            <DropdownMenuItem key={page.id} onClick={() => onSelect(page.id)}>
              <page.icon aria-hidden />
              {page.title}
              {page.id === active && <Check className="ml-auto" aria-label="当前页面" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
