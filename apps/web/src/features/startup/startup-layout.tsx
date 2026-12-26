import { type ReactNode } from "react";
import { AppShell } from "#comp/layout/app-shell.tsx";
import { ServerStatus } from "#feat/connection/server-status.tsx";

interface StartupLayoutProps {
  children: ReactNode;
  showConnection: boolean;
}


export const StartupLayout = ({ children, showConnection }: StartupLayoutProps) => {
  return (
    <AppShell
      statusBar={{
        right: showConnection && <ServerStatus />
      }}
    >
      {children}
    </AppShell>
  );
};
