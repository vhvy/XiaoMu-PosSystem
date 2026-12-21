import { createFileRoute, Outlet } from "@tanstack/react-router";
import { StartupLayout } from "#feat/startup/startup-layout.tsx";

export const Route = createFileRoute("/_startup")({
  component: StartupRoute,
});

function StartupRoute() {
  return (
    <StartupLayout>
      <Outlet />
    </StartupLayout>
  );
}
