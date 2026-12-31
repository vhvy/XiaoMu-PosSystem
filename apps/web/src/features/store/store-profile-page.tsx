import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Phone, Save, Store } from "lucide-react";
import { toast } from "sonner";
import { storeProfileSchema, type StoreProfileInput } from "@repo/shared/schema";
import { useAppForm } from "#comp/form/use-app-form.ts";
import { Button } from "#comp/ui/button.tsx";
import { createRpcClient } from "#libs/rpc.ts";
import { useConfigStore } from "#stores/config-store.ts";

export function StoreProfilePage() {
  const serverUrl = useConfigStore(state => state.serverUrl);
  const client = useQueryClient();
  const [error, setError] = useState("");
  const profile = useQuery({
    queryKey: [serverUrl, "store", "profile"],
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const res = await createRpcClient().admin.store.$get();
      if (res.status !== 200) throw new Error((await res.json()).message);
      return res.json();
    }
  });

  const saveProfile = useMutation({
    mutationFn: async (value: StoreProfileInput) => {
      const res = await createRpcClient().admin.store.$put({ json: value });
      if (res.status !== 200) throw new Error((await res.json()).message);
      return res.json();
    },
    onSuccess: () => client.invalidateQueries({ queryKey: [serverUrl, "store"] })
  });

  const form = useAppForm({
    defaultValues: {
      name: profile.data?.name ?? "",
      phone: profile.data?.phone ?? "",
      address: profile.data?.address ?? ""
    },
    validators: { onChange: storeProfileSchema },
    onSubmit: async ({ value, formApi }) => {
      setError("");
      try {
        const saved = await saveProfile.mutateAsync(value);
        formApi.reset({ name: saved.name ?? "", phone: saved.phone ?? "", address: saved.address ?? "" });
        toast.success("门店资料已保存");
      } catch (error) {
        setError(error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : "未收到保存结果，请检查服务器连接并核对门店资料。");
      }
    }
  });

  if (profile.isPending) return <p className="p-5 text-sm" role="status">正在读取门店资料…</p>;
  if (profile.isError) {
    return (
      <div className="flex items-center gap-3 p-5 text-sm">
        <p role="alert" className="text-destructive">门店资料加载失败</p>
        <Button variant="outline" onClick={() => profile.refetch()}>重试</Button>
      </div>
    );
  }

  return (
    <form
      className="mx-auto my-5 w-[calc(100%-2.5rem)] max-w-xl border bg-card text-sm text-card-foreground"
      onSubmit={async event => {
        event.preventDefault();
        const element = event.currentTarget;
        await form.handleSubmit();
        element.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
      }}
    >
      <h1 className="flex h-panel-title items-center bg-panel-title px-4 font-semibold text-panel-title-foreground">
        门店资料
      </h1>
      <form.Subscribe selector={state => state.isSubmitting}>
        {saving => (
          <fieldset disabled={saving} className="grid gap-4 p-5">
            <form.AppField name="name">
              {field => <field.TextField label="门店名称" required placeholder="请输入门店名称" icon={<Store />} />}
            </form.AppField>
            <form.AppField name="phone">
              {field => <field.TextField label="联系电话" placeholder="选填" icon={<Phone />} autoComplete="tel" />}
            </form.AppField>
            <form.AppField name="address">
              {field => <field.TextField label="门店地址" placeholder="选填" icon={<MapPin />} />}
            </form.AppField>
            {error && <p role="alert" className="text-destructive">{error}</p>}
            <div className="flex items-center justify-between gap-3 border-t pt-4">
              <span className="text-xs text-muted-foreground">
                {profile.data.updatedAt && `最近更新 ${new Date(profile.data.updatedAt).toLocaleString("zh-CN")}`}
              </span>
              <Button type="submit" disabled={saving}>
                <Save aria-hidden />
                {saving ? "保存中…" : "保存修改"}
              </Button>
            </div>
          </fieldset>
        )}
      </form.Subscribe>
    </form>
  );
}
