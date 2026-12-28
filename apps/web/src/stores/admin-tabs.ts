import { createStore } from "zustand/vanilla";

export type CloseMode = "one" | "others" | "right" | "all";

interface ListState {
  params: unknown;
  currentId?: string;
  scroll: { top: number; left: number };
}

export type ListStateCache = Map<string, ListState>;

interface AdminTabs {
  tabs: string[];
  recent: string[];
  lists: ListStateCache;
  visit: (id: string, allowed: Set<string>) => void;
  close: (target: string, mode: CloseMode) => string;
}

// 每个登录后的工作台独占一个实例，卸载后不跨账户保留标签。
export function createAdminTabs(home: string) {
  // 仅在重新挂载列表时读取快照，滚动时无需通知整个工作台。
  const lists: ListStateCache = new Map();
  function retainLists(tabs: string[]) {
    for (const id of lists.keys()) {
      if (!tabs.includes(id)) lists.delete(id);
    }
  }

  return createStore<AdminTabs>((set, get) => ({
    tabs: [home],
    recent: [home],
    lists,
    visit(id, allowed) {
      const { tabs, recent } = get();
      const next = tabs.filter(tab => allowed.has(tab));
      if (!next.includes(id)) {
        const current = next.indexOf(recent[0] ?? home);
        next.splice(current < 0 ? next.length : current + 1, 0, id);
      }
      retainLists(next);
      set({
        tabs: next,
        recent: [id, ...recent.filter(tab => tab !== id && allowed.has(tab))]
      });
    },
    close(target, mode) {
      const { tabs, recent } = get();
      const active = recent[0] ?? home;
      const index = tabs.indexOf(target);
      const keep = tabs.filter((tab, i) => {
        if (tab === home) return true;
        switch (mode) {
          case "one": return tab !== target;
          case "others": return tab === target;
          case "right": return i <= index;
          case "all": return false;
        }
      });
      const next = tabs.slice(tabs.indexOf(active)).find(tab => keep.includes(tab))
        ?? keep.at(-1) ?? home;
      retainLists(keep);
      set({
        tabs: keep,
        recent: [next, ...recent.filter(tab => tab !== next && keep.includes(tab))]
      });
      return next;
    }
  }));
}
