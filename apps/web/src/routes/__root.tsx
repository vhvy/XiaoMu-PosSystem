import type { ReactNode } from "react";
import { useServerConnection } from "#feat/connection/use-server-connection.tsx";
import { ConnectionOverlay } from "#feat/connection/connection-overlay.tsx";
import { ConfirmDialogHost } from "#comp/confirm-dialog-host.tsx";
import { createRootRoute, Navigate, Outlet, redirect } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { restoreAuth } from "#feat/auth/restore-auth.ts";
import { AppError, AppLoading } from "#feat/startup/app-load-state.tsx";

function RootShell({ children }: { children: ReactNode }) {
  useServerConnection();

  return (
    <>
      {children}
      <ConnectionOverlay />
      <ConfirmDialogHost />
      <TanStackRouterDevtools containerElement="div" />
    </>
  );
}

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const clientType = await restoreAuth();
    if (!clientType) return;

    const home = `/${clientType}` as const;
    if (location.pathname === home || location.pathname.startsWith(`${home}/`)) return;
    throw redirect({ to: home, replace: true });
  },
  shellComponent: RootShell,
  component: Outlet,
  pendingMs: 250,
  pendingMinMs: 200,
  pendingComponent: AppLoading,
  errorComponent: AppError,
  notFoundComponent: () => <Navigate to="/" replace />,
});
