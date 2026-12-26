import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { StatusBar, type StatusBarProps } from "./status-bar";
import { TitleBar, type TitleBarProps } from "./title-bar";
import { Toaster } from "#comp/ui/sonner.tsx";
import { useStoreInfo } from "#feat/store/use-store-info.ts";
import { useAuthStore } from "#stores/auth-store.ts";

export interface AppShellProps {
  titleBar?: TitleBarProps;
  statusBar?: StatusBarProps;
  children: ReactNode;
}

export const AppShell = ({ titleBar, statusBar, children }: AppShellProps) => {
  const { data: storeInfo } = useStoreInfo();
  const name = useAuthStore(s => s.user?.name.trim());
  const logout = useAuthStore(s => s.logout);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    void navigate({ to: "/", replace: true });
  }

  const combineTitleBarProps: TitleBarProps = {
    storeName: storeInfo?.name ?? undefined,
    userMenu: name ? { name, onLogout: handleLogout } : undefined,
    ...titleBar
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TitleBar {...combineTitleBarProps} />

      <main className="min-h-0 flex-1 overflow-auto">
        {children}
      </main>

      <Toaster position="top-right" />
      <StatusBar {...statusBar} />
    </div>
  );
};
