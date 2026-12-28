import { createContext, useContext, useLayoutEffect, useState } from "react";
import type { ZodType } from "zod";
import type { ListStateCache } from "#stores/admin-tabs.ts";
import type { AdminPageId } from "../navigation.ts";

export const ListStateContext = createContext<ListStateCache | null>(null);

// 仅在当前工作台的标签存续期间保留列表状态。
export function useListState<P extends { page: number }>(page: AdminPageId, schema: ZodType<P>) {
  const cache = useContext(ListStateContext);
  const [params, setParams] = useState(() => schema.parse(cache?.get(page)?.params ?? {}));
  const [currentId, setCurrentId] = useState(() => cache?.get(page)?.currentId);
  const [scroll] = useState(() => cache?.get(page)?.scroll ?? { top: 0, left: 0 });

  useLayoutEffect(() => {
    cache?.set(page, { params, currentId, scroll: cache.get(page)?.scroll ?? scroll });
  }, [cache, page, params, currentId, scroll]);

  function onScroll(top: number, left: number) {
    const state = cache?.get(page);
    if (state) cache?.set(page, { ...state, scroll: { top, left } });
  }

  function applyFilters(filters: Partial<P>, refresh: () => void) {
    const keys = Object.keys(filters) as (keyof P)[];
    if (params.page === 1 && keys.every(key => params[key] === filters[key])) {
      refresh();
      return;
    }
    setCurrentId(undefined);
    setParams(prev => ({ ...prev, ...filters, page: 1 }));
  }

  return { params, setParams, currentId, setCurrentId, scroll, onScroll, applyFilters };
}
