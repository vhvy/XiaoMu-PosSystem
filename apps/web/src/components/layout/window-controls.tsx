import { Maximize, Minus, X } from "lucide-react";
import { Button } from "#comp/ui/button.tsx";

const controls = [
  { label: "最小化", Icon: Minus },
  { label: "切换全屏", Icon: Maximize },
  { label: "关闭窗口", Icon: X },
];

export const WindowControls = () => {
  return (
    <div
      role="group"
      aria-label="窗口控制"
      className="flex h-10 shrink-0 [-webkit-app-region:no-drag]"
    >
      {controls.map(({ label, Icon }) => (
        <Button
          key={label}
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          className="h-full w-11 rounded-none border-0 focus-visible:ring-inset focus-visible:ring-offset-0 last:hover:bg-destructive last:hover:text-destructive-foreground"
        >
          <Icon aria-hidden className="size-4" strokeWidth={1.5} />
        </Button>
      ))}
    </div>
  );
};
