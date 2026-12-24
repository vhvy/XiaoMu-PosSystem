import { useServerConnection } from "#feat/connection/use-server-connection.tsx";
import { ConnectionOverlay } from "#feat/connection/connection-overlay.tsx";
import { createRootRoute, Navigate, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";

const RootLayout = () => {
  useServerConnection();

  return (
    <>
      <Outlet />
      <ConnectionOverlay />
      <TanStackRouterDevtools containerElement="div" />
    </>
  );
};

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => <Navigate to="/" replace />,
});
