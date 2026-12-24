import type { ReactNode } from "react";
import { StatusBar, type StatusBarProps } from "./status-bar";
import { TitleBar, type TitleBarProps } from "./title-bar";
import { Toaster } from "#comp/ui/sonner.tsx";

export interface AppShellProps {
  titleBar?: TitleBarProps;
  statusBar?: StatusBarProps;
  children: ReactNode;
}

export const AppShell = ({ titleBar, statusBar, children }: AppShellProps) => {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TitleBar {...titleBar} />

      <main className="min-h-0 flex-1 overflow-auto">
        {children}
      </main>

      <Toaster position="top-right" />
      <StatusBar {...statusBar} />
    </div>
  );
};
