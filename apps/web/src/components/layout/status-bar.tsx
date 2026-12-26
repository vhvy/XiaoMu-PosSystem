import type { ReactNode } from "react";
import { Clock } from "./clock";

export interface StatusBarProps {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
}

export const StatusBar = ({ left, center, right }: StatusBarProps) => {
  return (
    <footer
      data-slot="status-bar"
      className="flex h-statusbar shrink-0 items-center gap-2 bg-statusbar px-3 text-xs whitespace-nowrap text-statusbar-foreground"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        {left}
      </div>
      {center != null && (
        <div className="flex max-w-1/2 items-center gap-2 overflow-hidden">
          {center}
        </div>
      )}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 overflow-hidden">
        {right}
        <Clock />
      </div>
    </footer>
  );
};
