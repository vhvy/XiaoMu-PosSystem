import type { ComponentProps } from "react";
import { cn } from "cn";
import { DialogContent } from "./dialog.tsx";

export { Dialog as Sheet, DialogFooter as SheetFooter, DialogTitle as SheetTitle } from "./dialog.tsx";

export function SheetContent({ className, ...props }: ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      className={cn(
        "top-0 right-0 bottom-0 left-auto flex w-full max-w-xl translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0",
        "max-h-none motion-safe:animate-in motion-safe:slide-in-from-right motion-safe:duration-150",
        className
      )}
      {...props}
    />
  );
}
