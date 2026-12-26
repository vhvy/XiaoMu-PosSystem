import { getRouteApi } from "@tanstack/react-router";
import { ShieldUser } from "lucide-react";
import { LoginPage } from "#feat/auth/login-page.tsx";
import dashboard from "#feat/startup/assets/dashboard.svg";

const routeApi = getRouteApi("/admin/login");

export function AdminLogin() {
  const { redirect } = routeApi.useSearch();

  return (
    <LoginPage
      clientType="admin"
      redirect={redirect}
      title="管理端登录"
      icon={ShieldUser}
      illustration={dashboard}
      description="商品管理 · 库存盘点 · 销售报表"
    />
  );
}
