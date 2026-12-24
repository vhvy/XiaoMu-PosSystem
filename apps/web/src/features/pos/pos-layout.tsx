import { AppShell } from "#src/components/layout/app-shell.tsx";
import { ServerStatus } from "#feat/connection/server-status.tsx";
import type { ReactNode } from "react";

interface PosLayoutProps {
  children: ReactNode;
}

export const PosLayout = ({ children }: PosLayoutProps) => {
  return (
    <AppShell
      titleBar={{ storeName: "欢欢便利店" }}
      statusBar={{ right: <ServerStatus /> }}
    >
      {children}
    </AppShell>
  );
};
