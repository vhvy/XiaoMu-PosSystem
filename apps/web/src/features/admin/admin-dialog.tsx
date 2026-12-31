import { useRef, useState, type ReactNode, type RefObject } from "react";
import { useBlocker } from "@tanstack/react-router";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "#comp/ui/dialog.tsx";
import { SheetContent } from "#comp/ui/sheet.tsx";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "#comp/ui/alert-dialog.tsx";
import { Button } from "#comp/ui/button.tsx";
import type { UseMutationResult } from "@tanstack/react-query";

export interface AdminDialogProps<T> {
  title: string;
  submitText: string;
  successText: string;
  getChange: () => T | undefined;
  onClose: (saved: boolean) => void;
  children: ReactNode;
  dirty?: boolean;
  confirmOnClose?: boolean;
  disabled?: boolean;
  destructive?: boolean;
  wide?: boolean;
  initialFocus?: RefObject<HTMLInputElement | null>;
}

export function AdminDialog<T>({
  mutation, title, submitText, successText, getChange, onClose, children, dirty = false,
  confirmOnClose = true, disabled, destructive, wide, initialFocus, drawer
}: AdminDialogProps<T> & { mutation: UseMutationResult<void, Error, T>; drawer?: boolean }) {
  const Content = drawer ? SheetContent : DialogContent;
  const pending = mutation.isPending;
  const needsConfirmation = dirty && confirmOnClose;
  const submitting = useRef(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState<{ resolve?: (block: boolean) => void }>();

  // 浏览器后退与弹窗关闭共用同一个未保存提示，提交期间拒绝新的离开请求。
  useBlocker({
    shouldBlockFn: () => {
      if (submitting.current || closing) return true;
      if (!needsConfirmation) return false;
      return new Promise<boolean>(resolve => setClosing({ resolve }));
    },
    enableBeforeUnload: needsConfirmation || pending
  });

  function close(saved: boolean) {
    closing?.resolve?.(false);
    onClose(saved);
  }

  function requestClose() {
    if (submitting.current || closing) return;
    if (needsConfirmation) setClosing({});
    else close(false);
  }

  function resumeEditing() {
    closing?.resolve?.(true);
    setClosing(undefined);
  }

  function submit() {
    if (submitting.current || disabled) return;
    const change = getChange();
    if (!change) {
      resumeEditing();
      return;
    }
    submitting.current = true;
    mutation.mutate(change, {
      onSuccess: () => {
        toast.success(successText);
        close(true);
      },
      onError: () => {
        submitting.current = false;
        resumeEditing();
      }
    });
  }

  const error = mutation.error;
  return (
    <Dialog open onOpenChange={open => { if (!open) requestClose(); }}>
      <Content
        className={drawer ? undefined : `flex flex-col gap-0 overflow-hidden ${wide ? "max-w-2xl" : "max-w-md"}`}
        showCloseButton={!pending}
        initialFocus={() => {
          // 挂载时立即聚焦输入框或取消按钮，避免连续按键再次触发工具栏。
          (initialFocus ?? cancel).current?.focus({ preventScroll: true });
          return false;
        }}
      >
        <DialogTitle className="shrink-0 gap-2">
          <span className="break-all">{title}</span>
          {dirty && <span className="shrink-0 text-xs font-normal">（未保存）</span>}
        </DialogTitle>
        <form
          className={drawer ? "flex min-h-0 flex-1 flex-col" : "flex min-h-0 flex-col"}
          onKeyDown={event => {
            if (event.key === "Enter" && event.nativeEvent.isComposing) event.preventDefault();
          }}
          onSubmit={event => {
            event.preventDefault();
            submit();
          }}
        >
          <div className={`-mx-4 min-h-0 overflow-auto px-4 py-4 ${drawer ? "flex-1" : ""}`}>
            <fieldset disabled={pending} inert={pending} className="min-w-0">
              {children}
            </fieldset>
          </div>
          {error && (
            <p role="alert" className="mb-3 text-[13px] text-destructive">
              {error instanceof TypeError || error instanceof DOMException || error instanceof SyntaxError
                ? "未收到操作结果，请检查连接并刷新核对后再操作。"
                : error.message}
            </p>
          )}
          <DialogFooter className="shrink-0">
            <Button ref={cancel} type="button" variant="outline" onClick={requestClose} disabled={pending}>取消</Button>
            <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={disabled || pending}>
              {pending ? "正在提交…" : submitText}
            </Button>
          </DialogFooter>
        </form>

        <AlertDialog open={!pending && !!closing} onOpenChange={open => { if (!open) resumeEditing(); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>有未保存的修改</AlertDialogTitle>
              <AlertDialogDescription className="col-span-2 break-all">
                {title}的修改尚未保存，是否保存后再离开？
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>继续编辑</AlertDialogCancel>
              <Button variant="outline" className="text-destructive" onClick={() => close(false)}>放弃修改</Button>
              <Button onClick={submit}>{submitText}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Content>
    </Dialog>
  );
}
