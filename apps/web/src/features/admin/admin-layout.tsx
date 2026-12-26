import { AppShell } from "#src/components/layout/app-shell.tsx";
import type { ReactNode } from "react";
import { ServerStatus } from "#feat/connection/server-status.tsx";

interface AdminLayoutProps {
  children: ReactNode;
}

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  return (
    <AppShell
      statusBar={{ right: <ServerStatus /> }}
    >
      {children}
    </AppShell>
  );
};
