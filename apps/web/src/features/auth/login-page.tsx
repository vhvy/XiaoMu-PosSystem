import { useState } from "react";
import { loginSchema, type ClientType } from "@repo/shared/schema";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, LogIn, type LucideIcon, UserRound } from "lucide-react";
import { useAppForm } from "#comp/form/use-app-form.ts";
import { Button } from "#comp/ui/button.tsx";
import { InputGroupButton } from "#comp/ui/input-group.tsx";
import { useLogin } from "./use-login.ts";
import { toast } from "sonner";
import { useAuthStore } from "#src/stores/auth-store.ts";

const credentialsSchema = loginSchema.pick({
  username: true,
  password: true
});

interface LoginPageProps {
  clientType: ClientType;
  redirect?: string;
  title: string;
  icon: LucideIcon;
  illustration: string;
  description: string;
}

export function LoginPage({ clientType, redirect, title, icon: Icon, illustration, description }: LoginPageProps) {
  const [showPassword, setShowPassword] = useState(false);
  const setSession = useAuthStore(s => s.setSession);
  const login = useLogin();
  const navigate = useNavigate();

  const form = useAppForm({
    defaultValues: {
      username: "",
      password: ""
    },

    validators: {
      onChange: credentialsSchema
    },

    onSubmit: async ({ value }) => {
      const data = await login.mutateAsync({
        ...credentialsSchema.parse(value),
        clientType
      });

      // 导航时由根路由统一恢复用户身份和权限。
      setSession(data.session);

      await navigate({ href: redirect ?? `/${clientType}`, replace: true });
    }
  });

  return (
    <div className="grid min-h-full place-items-center p-8">
      <section
        aria-labelledby="login-title"
        className="w-full max-w-3xl overflow-hidden rounded-lg border border-frame bg-card text-card-foreground shadow-lg shadow-frame/15"
      >
        <header className="flex h-panel-title items-center justify-between bg-panel-title px-3 text-panel-title-foreground">
          <h1 id="login-title" className="flex items-center gap-2 text-sm font-semibold">
            <Icon aria-hidden className="size-4" />
            {title}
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
            <img src={illustration} alt="" draggable={false} className="w-52" />
            <p className="text-sm text-muted-foreground">{description}</p>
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
}
