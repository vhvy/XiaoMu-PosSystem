import { ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react";
import { useId } from "react";
import type { ProductListParams } from "@repo/shared/schema";
import { Button } from "#comp/ui/button.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "#comp/ui/tooltip.tsx";
import { filterCategories, type CategoryRow } from "./category-tree.ts";

interface Props {
  rows: CategoryRow[];
  allowed: boolean;
  loading: boolean;
  error: Error | null;
  retry: () => void;
  selected: ProductListParams["category"];
  select: (category: ProductListParams["category"]) => void;
  collapsed: number[];
  toggle: (id: number) => void;
  keyword: string;
  search: (keyword: string) => void;
  expanded: boolean;
  selectedName?: string;
  togglePanel?: () => void;
}

export function ProductCategoryPanel({
  rows, allowed, loading, error, retry, selected, select, collapsed, toggle, keyword, search, expanded, selectedName, togglePanel
}: Props) {
  const treeId = useId();
  const panelLabel = expanded ? "收起分类" : "展开分类";
  const { visible, matches } = filterCategories(rows, keyword, "all", collapsed);

  function option(value: Props["selected"], text: string, row?: CategoryRow) {
    const open = row && !collapsed.includes(row.id);
    const label = (open ? "折叠" : "展开") + text;
    return (
      <div
        key={value ?? "all"}
        data-selected={value === selected}
        className="flex h-7 items-center hover:bg-accent data-[selected=true]:bg-row-selected data-[selected=true]:shadow-[inset_3px_0_var(--primary)]"
        style={row ? { paddingLeft: Math.min(row.ancestors.length, 5) * 12 } : undefined}
      >
        {row && row.childCount > 0 && !matches ? (
          <Tooltip>
            <TooltipTrigger
              type="button" aria-label={label} aria-expanded={open} onClick={() => toggle(row.id)}
              className="grid h-full w-6 shrink-0 place-items-center bg-transparent text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        ) : null}
        <button
          type="button"
          title={row?.path}
          aria-pressed={value === selected}
          onClick={() => select(value)}
          className="flex h-full min-w-0 flex-1 items-center gap-1 pr-2 text-left first:pl-6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-pressed:font-medium aria-pressed:text-primary"
        >
          <span className="truncate">{text}</span>
          {row && !row.enabled && <span className="shrink-0 text-xs text-muted-foreground">停用</span>}
        </button>
      </div>
    );
  }

  return (
    <aside aria-label="商品分类筛选" className="flex min-h-0 min-w-0 flex-1 flex-col bg-card text-[13px] text-card-foreground">
      {(allowed || togglePanel) && (
        <div className={expanded
          ? "flex h-[34px] shrink-0 items-center border-b bg-muted pl-1 text-secondary-foreground"
          : "flex min-h-0 flex-1 bg-background"}
        >
          {expanded && (allowed ? (
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-1.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search" aria-label="搜索分类" placeholder="搜索分类" value={keyword} onChange={e => search(e.target.value)}
                className="h-6 border-transparent bg-transparent pr-1 pl-6 text-[13px] focus-visible:bg-card"
              />
            </div>
          ) : <span className="flex-1 pl-2 font-medium">商品分类</span>)}
          {togglePanel && (
            <Tooltip>
              <TooltipTrigger
                type="button" aria-label={panelLabel} aria-expanded={expanded} aria-controls={treeId}
                onClick={togglePanel}
                className="flex h-full w-[31px] shrink-0 flex-col items-center overflow-hidden hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                {expanded ? <ChevronsLeft className="my-auto size-4" /> : (
                  <>
                    <span className="grid h-[34px] w-full shrink-0 place-items-center border-b bg-muted">
                      <ChevronsRight className="size-4" />
                    </span>
                    <span className="mt-3 shrink-0 font-medium tracking-widest [writing-mode:vertical-rl]">分类</span>
                    {selectedName && (
                      <span className="my-2 max-h-36 truncate border-t pt-2 text-primary [writing-mode:vertical-rl]">{selectedName}</span>
                    )}
                  </>
                )}
              </TooltipTrigger>
              <TooltipContent side="right">
                {panelLabel}{!expanded && selectedName && `（当前为${selectedName}）`}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
      <div id={treeId} hidden={!expanded} className="min-h-0 flex-1 overflow-auto">
        {option(undefined, "全部商品")}
        {option("uncategorized", "未分类")}
        <div className="border-b" />
        {!allowed ? (
          <p className="p-3 text-muted-foreground">缺少「查看商品分类」权限</p>
        ) : (
          <>
            {error && <div role="alert" className="p-2 text-destructive">分类加载失败 <Button size="sm" variant="outline" onClick={retry}>重试</Button></div>}
            {loading && <p role="status" className="p-2 text-muted-foreground">正在更新分类…</p>}
            {!loading && !error && !visible.length && <p className="p-2 text-muted-foreground">{matches ? "没有匹配的分类" : "暂无分类"}</p>}
            {visible.map(row => option(row.id, row.name, row))}
          </>
        )}
      </div>
    </aside>
  );
}
