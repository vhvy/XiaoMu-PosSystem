import { useRouter, useRouterState, type ErrorComponentProps } from "@tanstack/react-router";
import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "#comp/ui/button.tsx";
import { AuthRestoreError } from "#feat/auth/restore-auth.ts";
import { useAuthStore } from "#stores/auth-store.ts";
import { StartupLayout } from "./startup-layout.tsx";

export function AppLoading() {
  const restoring = useAuthStore(s => !!s.session && !s.user);

  return (
    <StartupLayout showConnection>
      <div role="status" className="flex min-h-full items-center justify-center gap-2 text-sm">
        <LoaderCircle aria-hidden className="size-4 text-primary motion-safe:animate-spin" />
        {restoring ? "正在验证…" : "正在加载应用…"}
      </div>
    </StartupLayout>
  );
}

export function AppError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const loading = useRouterState({ select: state => state.isLoading });
  const logout = useAuthStore(s => s.logout);
  const restoreFailed = error instanceof AuthRestoreError;

  function exitSession() {
    logout();
    void router.navigate({ to: "/", replace: true });
  }

  return (
    <StartupLayout showConnection>
      <div className="grid min-h-full place-items-center p-6">
        <section className="w-full max-w-md border border-frame bg-card text-card-foreground">
          <h1 className="flex h-panel-title items-center gap-2 bg-panel-title px-3 text-sm font-medium text-panel-title-foreground">
            <CircleAlert aria-hidden className="size-4" />
            {restoreFailed ? "暂时无法恢复登录" : "应用加载失败"}
          </h1>
          <div className="grid gap-5 p-5 text-sm">
            <p role="alert">
              {restoreFailed
                ? "暂时无法获取账号信息。登录信息已保留，请稍后重试。"
                : "当前页面无法加载，请稍后重试。"}
            </p>
            <div className="flex justify-end gap-2">
              {restoreFailed && (
                <Button variant="outline" disabled={loading} onClick={exitSession}>退出登录</Button>
              )}
              <Button disabled={loading} onClick={() => void router.invalidate()}>
                <RefreshCw aria-hidden />{loading ? "正在重试…" : "重新尝试"}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </StartupLayout>
  );
}
