import { createFileRoute } from "@tanstack/react-router";
import { AdminPlaceholder } from "#feat/admin/admin-placeholder.tsx";

export const Route = createFileRoute("/admin/_auth/$page")({
  component: PageRoute
});

function PageRoute() {
  const { adminPage } = Route.useRouteContext();
  return <AdminPlaceholder page={adminPage} />;
}
