import { getRouteApi } from "@tanstack/react-router";
import { ScanBarcode } from "lucide-react";
import { LoginPage } from "#feat/auth/login-page.tsx";
import register from "#feat/startup/assets/register.svg";

const routeApi = getRouteApi("/pos/login");

export function PosLogin() {
  const { redirect } = routeApi.useSearch();

  return (
    <LoginPage
      clientType="pos"
      redirect={redirect}
      title="收银端登录"
      icon={ScanBarcode}
      illustration={register}
      description="扫码收银 · 挂单取单 · 会员结算"
    />
  );
}
