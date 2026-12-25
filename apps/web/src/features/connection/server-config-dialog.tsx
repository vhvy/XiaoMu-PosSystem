import { useRef, useState, type SubmitEvent } from "react";
import { Globe, Monitor, Radio, Server, ServerCog, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "#comp/ui/button.tsx";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "#comp/ui/dialog.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#comp/ui/input-group.tsx";
import { Label } from "#comp/ui/label.tsx";
import { useAuthStore } from "#stores/auth-store.ts";
import { useConfigStore } from "#stores/config-store.ts";

function parseServerUrl(value: string) {
  const address = value.trim();
  const input = address.includes("://") ? address : "http://" + address;

  // RPC 和 WebSocket 会分别追加 /api 和 /ws，只保存服务器的源地址。
  if (!/^https?:\/\/[^\s/?#@\\]+\/?$/i.test(input)) return null;

  try {
    return new URL(input).origin;
  } catch {
    return null;
  }
}

function ServerDiscovery() {
  return (
    <section aria-labelledby="discovery-title" className="grid gap-2">
      <h3 id="discovery-title" className="font-medium">局域网服务端</h3>
      <div className="grid min-h-36 place-content-center gap-3 rounded-lg border bg-background text-muted-foreground">
        <div aria-hidden className="flex items-center justify-center gap-2 text-amount">
          <Monitor className="size-8" strokeWidth={1.5} />
          <span className="w-8 border-t border-dashed border-input" />
          <Radio className="size-9 rounded-full bg-accent p-2" />
          <span className="w-8 border-t border-dashed border-input" />
          <Server className="size-8" strokeWidth={1.5} />
        </div>
        <p className="text-[13px]">当前环境不支持主动发现服务端</p>
      </div>
    </section>
  );
}

export function ServerConfigDialog() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const serverUrl = useConfigStore(s => s.serverUrl);
  const setServerUrl = useConfigStore(s => s.setServerUrl);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (useAuthStore.getState().isLoggedIn()) return;

    const value = inputRef.current?.value.trim() ?? "";
    const url = parseServerUrl(value);
    if (!url) {
      setError(value ? "请输入有效的 HTTP 或 HTTPS 地址，不含路径、参数或账号信息。" : "请输入服务器地址。");
      inputRef.current?.focus();
      return;
    }

    setServerUrl(url);
    setOpen(false);
    toast.success("服务器地址已保存");
  }

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        setError("");
        setOpen(nextOpen);
      }}
    >
      <span aria-hidden className="h-3 border-l border-current/35" />
      <DialogTrigger className="flex h-statusbar items-center gap-1.5 px-1.5 hover:bg-white/15 focus-visible:outline-2 focus-visible:-outline-offset-2">
        <Settings aria-hidden className="size-3.5" />
        服务器设置
      </DialogTrigger>
      <DialogContent className="max-w-lg gap-0" initialFocus={inputRef}>
        <DialogTitle className="gap-2">
          <ServerCog aria-hidden className="size-4" />
          服务器设置
        </DialogTitle>
        <form onSubmit={handleSubmit} className="grid gap-5 pt-5">
          <div className="grid gap-2">
            <Label htmlFor="server-url">服务器地址</Label>
            <InputGroup className="[--control-height:2.25rem]">
              <InputGroupAddon>
                <Globe aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                ref={inputRef}
                id="server-url"
                name="serverUrl"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                defaultValue={serverUrl}
                placeholder="http://192.168.1.100:3000"
                aria-invalid={!!error}
                aria-describedby={error ? "server-url-error" : "server-url-hint"}
                onChange={() => setError("")}
              />
            </InputGroup>
            {error ? (
              <p id="server-url-error" role="alert" className="text-[13px] leading-5 text-destructive">
                {error}
              </p>
            ) : (
              <DialogDescription id="server-url-hint" className="text-[13px] leading-5">
                可直接输入 IP 地址或主机名和端口，省略协议时默认使用 HTTP。
              </DialogDescription>
            )}
          </div>

          <ServerDiscovery />

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="min-w-20" />}>
              取消
            </DialogClose>
            <Button type="submit" className="min-w-20">保存</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
