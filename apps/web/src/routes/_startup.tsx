import { createFileRoute, Outlet, useMatchRoute } from "@tanstack/react-router";
import { StartupLayout } from "#feat/startup/startup-layout.tsx";

export const Route = createFileRoute("/_startup")({
  component: StartupRoute,
});

function StartupRoute() {
  const matchRoute = useMatchRoute();

  return (
    <StartupLayout showConnection={!matchRoute({ to: "/setup" })}>
      <Outlet />
    </StartupLayout>
  );
}
