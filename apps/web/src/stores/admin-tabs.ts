import { createStore } from "zustand/vanilla";

export type CloseMode = "one" | "others" | "right" | "all";

interface AdminTabs {
  tabs: string[];
  recent: string[];
  visit: (id: string, allowed: Set<string>) => void;
  close: (target: string, mode: CloseMode) => string;
}

// 每个登录后的工作台独占一个实例，卸载后不跨账户保留标签。
export function createAdminTabs(home: string) {
  return createStore<AdminTabs>((set, get) => ({
    tabs: [home],
    recent: [home],
    visit(id, allowed) {
      const { tabs, recent } = get();
      const next = tabs.filter(tab => allowed.has(tab));
      if (!next.includes(id)) {
        const current = next.indexOf(recent[0] ?? home);
        next.splice(current < 0 ? next.length : current + 1, 0, id);
      }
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
      set({
        tabs: keep,
        recent: [next, ...recent.filter(tab => tab !== next && keep.includes(tab))]
      });
      return next;
    }
  }));
}
