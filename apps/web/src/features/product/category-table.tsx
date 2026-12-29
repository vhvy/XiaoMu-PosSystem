import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { ContextMenu } from "@base-ui/react/context-menu";
import {
  ChevronDown, ChevronRight, CircleCheck, CircleMinus, Folder, FolderOpen,
  FolderPlus, Pencil, Tag, Trash2
} from "lucide-react";
import { DropdownMenuItem } from "#comp/ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "#comp/ui/tooltip.tsx";
import type { CategoryRow } from "./category-tree.ts";
import type { CategoryAction } from "./category-dialog.tsx";

const dateTime = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "medium", hour12: false });

interface CategoryTableProps {
  rows: CategoryRow[];
  currentId?: string;
  collapsed: number[];
  matches?: Set<number>;
  initialScroll: { top: number; left: number };
  onScroll: (top: number, left: number) => void;
  onSelect: (id: string) => void;
  onToggle: (id: number) => void;
  onAction: (action: CategoryAction) => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export function CategoryTable({
  rows, currentId, collapsed, matches, initialScroll, onScroll, onSelect, onToggle, onAction,
  canCreate, canEdit, canDelete
}: CategoryTableProps) {
  const container = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    container.current?.scrollTo(initialScroll);
  }, [initialScroll]);

  function navigate(event: KeyboardEvent<HTMLTableRowElement>, index: number, row: CategoryRow, open: boolean) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true, cancelable: true, button: 2, clientX: rect.left + 36, clientY: rect.bottom
      }));
      return;
    }
    let next = index;
    switch (event.key) {
      case "ArrowDown": next++; break;
      case "ArrowUp": next--; break;
      case "Home": next = 0; break;
      case "End": next = rows.length - 1; break;
      case "ArrowLeft":
        if (open && !matches) onToggle(row.id);
        else next = rows.findIndex(item => item.id === row.parentId);
        break;
      case "ArrowRight":
        if (row.childCount && !open && !matches) onToggle(row.id);
        else if (rows[index + 1]?.parentId === row.id) next++;
        break;
      case "Enter":
        if (canEdit) onAction({ type: "edit", row });
        break;
      case " ": break;
      default: return;
    }
    event.preventDefault();
    const target = rows[next];
    if (target) {
      onSelect(String(target.id));
      container.current?.querySelector("tbody")?.rows[next]?.focus();
    }
  }

  return (
    <div
      ref={container}
      onScroll={event => onScroll(event.currentTarget.scrollTop, event.currentTarget.scrollLeft)}
      className="min-h-0 flex-1 overflow-auto bg-card text-card-foreground"
    >
      <table role="treegrid" aria-label="商品分类" className="w-full min-w-[620px] table-fixed border-separate border-spacing-0 text-left text-[13px]">
        <thead className="sticky top-0 z-1 bg-muted text-secondary-foreground">
          <tr className="h-[34px] [&>th]:border-r [&>th]:border-b [&>th]:px-3 [&>th]:font-medium">
            <th>分类名称</th>
            <th className="w-24 text-right">直属子分类</th>
            <th className="w-24">状态</th>
            <th className="w-44 border-r-0!">创建时间</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const selected = String(row.id) === currentId;
            const branch = row.childCount > 0;
            const open = branch && (!!matches || !collapsed.includes(row.id));
            const Icon = branch ? open ? FolderOpen : Folder : Tag;
            const label = `${open ? "折叠" : "展开"}「${row.name}」`;
            return (
              <ContextMenu.Root key={row.id} disabled={!canCreate && !canEdit && !canDelete}>
                <ContextMenu.Trigger
                  render={
                    <tr
                      data-category={row.id}
                      tabIndex={selected || (!currentId && index === 0) ? 0 : -1}
                      aria-level={row.ancestors.length + 1}
                      aria-selected={selected}
                      aria-expanded={branch && !matches ? open : undefined}
                      className="h-9 scroll-mt-[34px] even:bg-muted/30 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:bg-row-selected aria-selected:shadow-[inset_3px_0_var(--primary)] [&>td]:border-b [&>td]:border-border/60 [&>td]:px-3"
                      onKeyDown={event => navigate(event, index, row, open)}
                      onClick={event => {
                        if ((event.target as Element).closest("button")) return;
                        event.currentTarget.focus({ preventScroll: true });
                        onSelect(String(row.id));
                      }}
                      onDoubleClick={event => {
                        if (canEdit && !(event.target as Element).closest("button")) onAction({ type: "edit", row });
                      }}
                      onContextMenu={event => {
                        event.currentTarget.focus({ preventScroll: true });
                        onSelect(String(row.id));
                      }}
                    />
                  }
                >
                  <td>
                    <div className="flex items-center gap-1.5 py-1" style={{ paddingLeft: Math.min(row.ancestors.length * 20, 140) }}>
                      {branch && !matches ? (
                        <Tooltip>
                          <TooltipTrigger
                            type="button"
                            tabIndex={-1}
                            aria-label={label}
                            className="grid size-6 shrink-0 place-items-center bg-transparent hover:text-primary focus-visible:outline-2"
                            onClick={() => onToggle(row.id)}
                          >
                            {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                          </TooltipTrigger>
                          <TooltipContent>{label}</TooltipContent>
                        </Tooltip>
                      ) : <span className="size-6 shrink-0" />}
                      <Icon aria-hidden className={branch ? "size-4 shrink-0 text-primary" : "size-4 shrink-0 text-muted-foreground"} />
                      <span className={`break-all ${branch ? "font-medium" : ""} ${matches && !matches.has(row.id) ? "text-muted-foreground" : ""}`}>
                        {row.name}
                      </span>
                    </div>
                  </td>
                  <td className="text-right tabular-nums">{row.childCount}</td>
                  <td>
                    {row.enabled
                      ? <span className="flex items-center gap-1.5 text-amount"><CircleCheck className="size-4" />启用</span>
                      : <span className="flex items-center gap-1.5 text-muted-foreground"><CircleMinus className="size-4" />停用</span>}
                  </td>
                  <td className="tabular-nums">{dateTime.format(new Date(row.createdAt))}</td>
                </ContextMenu.Trigger>
                <ContextMenu.Portal>
                  <ContextMenu.Positioner className="z-50">
                    <ContextMenu.Popup className="min-w-36 rounded-lg border border-input bg-popover p-0.5 text-popover-foreground shadow-md outline-none">
                      <DropdownMenuItem disabled={!canCreate} onClick={() => onAction({ type: "create", parentId: row.id })}>
                        <FolderPlus />新增子分类
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={!canEdit} onClick={() => onAction({ type: "edit", row })}>
                        <Pencil />编辑分类
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={!canEdit} onClick={() => onAction({ type: "status", row })}>
                        {row.enabled ? <><CircleMinus />停用分类</> : <><CircleCheck />启用分类</>}
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled={!canDelete || branch} variant="destructive" onClick={() => onAction({ type: "delete", row })}>
                        <Trash2 />删除分类
                      </DropdownMenuItem>
                    </ContextMenu.Popup>
                  </ContextMenu.Positioner>
                </ContextMenu.Portal>
              </ContextMenu.Root>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
