import { useCallback, useEffect, useId } from "react";
import { create } from "zustand";
import type { ConfirmDialogProps } from "#comp/ui/confirm-dialog.tsx";

export type ConfirmOptions = Omit<ConfirmDialogProps, "open" | "onOpenChange" | "onConfirm">;

interface ConfirmRequest {
  id: number;
  owner: string;
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

interface ConfirmStore {
  queue: ConfirmRequest[];
  enqueue: (owner: string, options: ConfirmOptions) => Promise<boolean>;
  finish: (request: ConfirmRequest, confirmed: boolean) => void;
  cancelAll: (owner: string) => void;
}

let nextId = 0;

export const useConfirmStore = create<ConfirmStore>()((set, get) => ({
  queue: [],
  enqueue: (owner, options) => new Promise<boolean>((resolve) => {
    const request = { id: nextId++, owner, options, resolve };
    set(s => ({ queue: [...s.queue, request] }));
  }),
  finish: (request, confirmed) => {
    // 确认按钮也会触发关闭事件，避免重复处理时关闭下一个弹窗。
    if (get().queue[0] !== request) return;
    set(s => ({ queue: s.queue.slice(1) }));
    request.resolve(confirmed);
  },
  cancelAll: (owner) => {
    const pending = get().queue.filter(request => request.owner === owner);
    if (!pending.length) return;
    set(s => ({ queue: s.queue.filter(request => request.owner !== owner) }));
    pending.forEach(request => request.resolve(false));
  }
}));

export function useConfirm() {
  const owner = useId();
  const enqueue = useConfirmStore(s => s.enqueue);
  const cancelAll = useConfirmStore(s => s.cancelAll);

  useEffect(() => () => cancelAll(owner), [cancelAll, owner]);

  return useCallback((options: ConfirmOptions) => enqueue(owner, options), [enqueue, owner]);
}
