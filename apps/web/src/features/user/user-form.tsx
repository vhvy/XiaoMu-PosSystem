import { useRef, useState } from "react";
import { createUserSchema, updateUserSchema, type AccountType } from "@repo/shared/schema";
import { Checkbox } from "#comp/ui/checkbox.tsx";
import { Input } from "#comp/ui/input.tsx";
import { Label } from "#comp/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import type { UserRow } from "./user-column.tsx";
import { UserDialog } from "./user-dialog.tsx";
import { UserRoles } from "./user-roles.tsx";
import { useUserRoles } from "./use-user-roles.ts";

const accounts = [
  { value: "cashier", label: "收银员" },
  { value: "admin", label: "管理员" }
] as const;

interface UserFormProps {
  user?: UserRow;
  defaultAccountType?: AccountType;
  canManageAdmins: boolean;
  onClose: (saved: boolean) => void;
}

export function UserForm({ user, defaultAccountType = "cashier", canManageAdmins, onClose }: UserFormProps) {
  const firstInput = useRef<HTMLInputElement>(null);
  const initialType = user?.accountType ?? (canManageAdmins ? defaultAccountType : "cashier");
  const [accountType, setAccountType] = useState(initialType);
  const roles = useUserRoles(accountType, user?.id, canManageAdmins);
  const [enabled, setEnabled] = useState(true);
  const [values, setValues] = useState({
    username: user?.username ?? "",
    name: user?.name ?? "",
    password: ""
  });
  const [touched, setTouched] = useState<Partial<Record<keyof typeof values, boolean>>>({});
  const fields = [
    { key: "username", label: "用户账号", required: true },
    { key: "name", label: "姓名", required: true },
    { key: "password", label: user ? "新密码（选填）" : "登录密码", required: !user }
  ] as const;
  const { username, name, password } = values;
  const dirty = username.trim() !== (user?.username ?? "") || name.trim() !== (user?.name ?? "")
    || !!password || accountType !== initialType || !enabled || roles.dirty;
  const create = !user ? createUserSchema.safeParse({
    ...values, accountType, enabled, roleIds: roles.selected
  }) : undefined;
  const edit = user && dirty ? updateUserSchema.safeParse({
    ...(username.trim() !== user.username && { username }),
    ...(name.trim() !== user.name && { name }),
    ...(password && { password }),
    ...(roles.dirty && { roleIds: roles.selected })
  }) : undefined;
  const issues = (create ?? edit)?.error?.issues;

  return (
    <UserDialog
      title={user ? `编辑用户「${user.username}」` : "新增用户"}
      submitText={user ? "保存修改" : "创建用户"}
      successText={user ? "用户已更新" : "用户已创建"}
      initialFocus={firstInput}
      dirty={dirty}
      confirmOnClose={false}
      disabled={!!user && !dirty}
      onClose={onClose}
      getChange={() => {
        if (create?.success) return { type: "create", json: create.data };
        if (user && edit?.success) return { type: "edit", id: user.id, json: edit.data };
        setTouched({ username: true, name: true, password: true });
        const field = issues?.[0]?.path[0];
        requestAnimationFrame(() => document.getElementById(`user-${String(field)}`)?.focus());
      }}
    >
      <div className="grid gap-4">
        {fields.map(({ key, label, required }) => {
          const error = touched[key] && issues?.find(issue => issue.path[0] === key)?.message;
          const isPassword = key === "password";
          const id = `user-${key}`;
          return (
            <div key={key} className="grid gap-1.5">
              <Label htmlFor={id} required={required}>{label}</Label>
              <Input
                ref={key === "username" ? firstInput : undefined}
                id={id}
                type={isPassword ? "password" : "text"}
                autoComplete={isPassword ? "new-password" : "off"}
                maxLength={isPassword ? undefined : 50}
                value={values[key]}
                aria-required={required}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                onBlur={() => setTouched(prev => ({ ...prev, [key]: true }))}
                onChange={event => setValues({ ...values, [key]: event.target.value })}
              />
              {error && <p role="alert" id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
              {user && isPassword && (
                <p className="text-xs text-muted-foreground">留空保留原密码。修改后该用户需要重新登录。</p>
              )}
            </div>
          );
        })}
        <div className="grid gap-1.5">
          <div className={canManageAdmins ? "grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3" : undefined}>
            <div className="grid content-start gap-1.5">
              <Label htmlFor="user-account">账号类型</Label>
              <Select<AccountType>
                items={accounts}
                disabled={!!user || !canManageAdmins}
                value={accountType}
                onValueChange={value => {
                  if (!value || value === accountType) return;
                  roles.setSelected(undefined);
                  setAccountType(value);
                }}
              >
                <SelectTrigger id="user-account" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {accounts.map(item => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {canManageAdmins && <UserRoles {...roles} />}
          </div>
          <p className="text-xs text-muted-foreground">
            {canManageAdmins ? "创建后无法更改账号类型。" : "仅超级管理员可管理管理员账号。"}
          </p>
        </div>
        {!user && (
          <label className="flex items-center gap-2">
            <Checkbox checked={enabled} onCheckedChange={setEnabled} />创建后启用
          </label>
        )}
      </div>
    </UserDialog>
  );
}
