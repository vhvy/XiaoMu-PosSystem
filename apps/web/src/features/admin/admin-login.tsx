import { useState } from "react";
import { loginSchema } from "@repo/shared/schema";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, LogIn, ShieldUser, UserRound } from "lucide-react";
import { useAppForm } from "#comp/form/use-app-form.ts";
import { Button } from "#comp/ui/button.tsx";
import { InputGroupButton } from "#comp/ui/input-group.tsx";
import dashboard from "#feat/startup/assets/dashboard.svg";
import { useLogin } from "#feat/auth/use-login.ts";
import { toast } from "sonner";
import { useAuthStore } from "#src/stores/auth-store.ts";

const adminLoginSchema = loginSchema.pick({
  username: true,
  password: true
});

const routeApi = getRouteApi("/admin/login");

export const AdminLogin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const setAuth = useAuthStore(s => s.setAuth);
  const login = useLogin();
  const routeSearch = routeApi.useSearch();
  const navigate = useNavigate();

  const form = useAppForm({
    defaultValues: {
      username: "",
      password: ""
    },

    validators: {
      onChange: adminLoginSchema
    },

    onSubmit: async ({ value }) => {
      const data = await login.mutateAsync({
        ...adminLoginSchema.parse(value),
        clientType: "admin"
      });

      setAuth(data.session, data.user, []);

      navigate({
        to: routeSearch.redirect ?? "/admin"
      });
    }
  });

  return (
    <div className="grid min-h-full place-items-center p-8">
      <section
        aria-labelledby="admin-login-title"
        className="w-full max-w-3xl overflow-hidden rounded-lg border border-frame bg-card text-card-foreground shadow-lg shadow-frame/15"
      >
        <header className="flex h-panel-title items-center justify-between bg-panel-title px-3 text-panel-title-foreground">
          <h1 id="admin-login-title" className="flex items-center gap-2 text-sm font-semibold">
            <ShieldUser aria-hidden className="size-4" />
            管理端登录
          </h1>
          <Link
            to="/"
            className="flex h-full items-center gap-1.5 text-[13px] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <ArrowLeft aria-hidden className="size-4" />
            返回模式选择
          </Link>
        </header>

        <div className="grid grid-cols-[45%_1fr]">
          <div className="flex flex-col items-center justify-center gap-5 border-r bg-linear-to-b from-muted to-secondary">
            <img src={dashboard} alt="" draggable={false} className="w-52" />
            <p className="text-sm text-muted-foreground">商品管理 · 库存盘点 · 销售报表</p>
          </div>

          <form
            className="grid grid-rows-[repeat(2,minmax(5.75rem,auto))_auto] items-start gap-1 px-12 py-10 [--control-height:2.5rem]"
            onSubmit={async e => {
              e.preventDefault();
              try {
                await form.handleSubmit();
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "登录失败"
                );
              }
            }}
          >
            <form.AppField name="username">
              {field => (
                <field.TextField
                  label="用户名"
                  placeholder="请输入用户名"
                  autoComplete="username"
                  icon={<UserRound aria-hidden />}
                />
              )}
            </form.AppField>

            <form.AppField name="password">
              {field => (
                <field.TextField
                  label="密码"
                  type={showPassword ? "text" : "password"}
                  placeholder="请输入密码"
                  autoComplete="current-password"
                  icon={<LockKeyhole aria-hidden />}
                  endAddon={
                    <InputGroupButton
                      size="icon-sm"
                      className="hover:bg-transparent hover:text-primary"
                      aria-label={showPassword ? "隐藏密码" : "显示密码"}
                      onClick={() => setShowPassword(visible => !visible)}
                    >
                      {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                    </InputGroupButton>
                  }
                />
              )}
            </form.AppField>

            <Button type="submit" size="lg" disabled={login.isPending}>
              <LogIn aria-hidden />
              {login.isPending ? "登录中..." : "登录"}
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
};
