import { requireLogin } from "#feat/auth/login-route.ts";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAdminPage, home, type AdminPage, type AdminPageId } from "#feat/admin/navigation.ts";
import { AdminWorkbench } from "#feat/admin/workbench/admin-workbench.tsx";
import { useAuthStore } from "#stores/auth-store.ts";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    pageId?: AdminPageId;
  }
}

export const Route = createFileRoute("/admin/_auth")({
  beforeLoad: ({ location, matches }): { adminPage: AdminPage } => {
    requireLogin("admin", location.href);

    // 只有占位路由从 URL 取页面标识。正式页面必须显式声明 pageId。
    const leaf = matches.at(-1);
    const placeholder = leaf?.routeId === "/admin/_auth/$page";
    const id = leaf?.staticData.pageId ?? (placeholder ? leaf.params.page : undefined);
    const { user, permissions } = useAuthStore.getState();
    const adminPage = id && getAdminPage(id, permissions, user?.isSuperAdmin === true);
    if (!adminPage || (placeholder && id === home.id)) {
      throw redirect({ to: "/admin", replace: true });
    }
    return { adminPage };
  },
  component: AdminWorkspaceRoute
});

function AdminWorkspaceRoute() {
  const uid = useAuthStore(state => state.user?.uid);
  const { adminPage } = Route.useRouteContext();
  if (uid === undefined) return null;

  return (
    <AdminWorkbench key={uid} active={adminPage.id}>
      <Outlet />
    </AdminWorkbench>
  );
}
