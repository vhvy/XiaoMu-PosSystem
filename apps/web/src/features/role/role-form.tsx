import { useRef, useState } from "react";
import { createRoleSchema, type AccountType } from "@repo/shared/schema";
import { Checkbox } from "#comp/ui/checkbox.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Label } from "#comp/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import { Textarea } from "#comp/ui/textarea.tsx";
import type { RoleRow } from "./role-column.tsx";
import { RoleDialog } from "./role-dialog.tsx";

const accounts = [
  { value: "cashier", label: "收银员" },
  { value: "admin", label: "管理员" }
] as const;

interface RoleFormProps {
  role?: RoleRow;
  defaultAccountType?: AccountType;
  onClose: (saved: boolean) => void;
}

export function RoleForm({ role, defaultAccountType = "cashier", onClose }: RoleFormProps) {
  const input = useRef<HTMLInputElement>(null);
  const nameEdited = useRef(false);
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [accountType, setAccountType] = useState(role?.accountType ?? defaultAccountType);
  const [enabled, setEnabled] = useState(role?.enabled ?? true);
  const [touched, setTouched] = useState(false);
  const dirty = name.trim() !== (role?.name ?? "") || description.trim() !== (role?.description ?? "")
    || (!role && (accountType !== defaultAccountType || !enabled));
  const parsed = createRoleSchema.safeParse({ name, description, accountType, enabled });
  const error = touched && !parsed.success ? parsed.error.issues[0]?.message : undefined;

  return (
    <RoleDialog
      title={role ? `编辑角色「${role.name}」` : "新增角色"}
      submitText={role ? "保存修改" : "创建角色"}
      successText={role ? "角色已更新" : "角色已创建，可选中角色分配权限"}
      initialFocus={input}
      dirty={dirty}
      disabled={!!role && !dirty}
      onClose={onClose}
      getChange={() => {
        if (!parsed.success) {
          setTouched(true);
          requestAnimationFrame(() => input.current?.focus());
          return;
        }
        if (!role) return { type: "create", json: parsed.data };
        const { name, description } = parsed.data;
        return { type: "edit", id: role.id, json: { name, description } };
      }}
    >
      <div className="grid gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="role-name" required>角色名称</Label>
          <Input
            ref={input}
            id="role-name"
            value={name}
            maxLength={50}
            autoComplete="off"
            placeholder="最多 50 个字符"
            aria-required
            aria-invalid={!!error}
            aria-describedby={error ? "role-name-error" : undefined}
            onBlur={() => { if (nameEdited.current) setTouched(true); }}
            onChange={event => {
              nameEdited.current = true;
              setName(event.target.value);
            }}
          />
          {error && <p id="role-name-error" role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="role-account">账号类型</Label>
          <Select<AccountType>
            items={accounts}
            disabled={!!role}
            value={accountType}
            onValueChange={value => { if (value) setAccountType(value); }}
          >
            <SelectTrigger id="role-account" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {accounts.map(item => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">创建后无法更改账号类型。</p>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="role-description">描述</Label>
          <Textarea
            id="role-description"
            className="h-20 resize-none"
            value={description}
            onChange={event => setDescription(event.target.value)}
          />
        </div>
        {!role && (
          <label className="flex items-center gap-2">
            <Checkbox checked={enabled} onCheckedChange={setEnabled} />创建后启用
          </label>
        )}
      </div>
    </RoleDialog>
  );
}
