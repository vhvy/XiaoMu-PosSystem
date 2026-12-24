import type { CSSProperties } from "react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { CircleCheck, Info, Loader2, OctagonX, TriangleAlert, X } from "lucide-react";

const offset = { top: 56, right: 16, bottom: 40, left: 16 };

const Toaster = ({ toastOptions, icons, style, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="text-primary"
      offset={offset}
      mobileOffset={offset}
      gap={8}
      closeButton
      containerAriaLabel="系统通知"
      icons={{
        success: <CircleCheck aria-hidden className="size-4" />,
        info: <Info aria-hidden className="size-4" />,
        warning: <TriangleAlert aria-hidden className="size-4" />,
        error: <OctagonX aria-hidden className="size-4" />,
        loading: <Loader2 aria-hidden className="size-4 animate-spin" />,
        close: <X aria-hidden className="size-4" />,
        ...icons,
      }}
      style={{ "--width": "20rem", ...style } as CSSProperties}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: "关闭通知",
        ...toastOptions,
        classNames: {
          toast: "flex w-full items-center gap-2.5 rounded-lg border border-border border-l-4 border-l-current bg-popover py-2 pr-2 pl-3 font-sans text-sm shadow-lg shadow-frame/15",
          icon: "relative shrink-0",
          content: "min-w-0 flex-1 text-popover-foreground",
          title: "font-medium leading-5",
          description: "mt-0.5 text-[13px] leading-5 text-muted-foreground!",
          success: "text-emerald-700 dark:text-emerald-400",
          warning: "text-amber-700 dark:text-amber-400",
          error: "text-destructive",
          closeButton: "order-last grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
          actionButton: "h-7 rounded-lg bg-primary px-2 text-xs text-primary-foreground hover:bg-primary/90",
          cancelButton: "h-7 rounded-lg border bg-card px-2 text-xs text-card-foreground hover:bg-accent",
          ...toastOptions?.classNames,
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
