import { AdminLayout } from "#src/features/admin/admin-layout.tsx";
import { createFileRoute, Outlet, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  component: AdminLayoutRoute,

  notFoundComponent: () => <Navigate to="/admin" replace />
});

function AdminLayoutRoute() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
