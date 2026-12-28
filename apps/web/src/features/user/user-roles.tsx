import { Button } from "#comp/ui/button.tsx";
import { Label } from "#comp/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";
import type { useUserRoles } from "./use-user-roles.ts";

export function UserRoles({ list, error, isFetching, refetch, selected, dirty, setSelected }: ReturnType<typeof useUserRoles>) {
  const items = list?.map(role => ({
    value: role.id,
    label: role.enabled ? role.name : `${role.name}（已停用）`
  })) ?? [];
  const names = items.filter(item => selected.includes(item.value)).map(item => item.label).join("、");
  const placeholder = isFetching ? "正在加载…" : error ? "加载失败" : items.length ? "请选择角色" : "暂无可用角色";

  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <Label htmlFor="user-roles">用户角色（可多选）</Label>
      <Select<number, true>
        multiple
        items={items}
        value={selected}
        disabled={!items.length}
        onValueChange={setSelected}
      >
        <SelectTrigger id="user-roles" className="w-full">
          <SelectValue placeholder={placeholder}>
            <span className="truncate" title={names}>{names || placeholder}</span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="w-(--anchor-width) max-h-[min(15rem,var(--available-height))]">
          {items.map(item => (
            <SelectItem key={item.value} value={item.value}>
              <span className="whitespace-normal break-all">{item.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <div className="flex items-center gap-2 text-xs">
          <p role="alert" className="break-all text-destructive">{error.message}</p>
          <Button type="button" variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>重试</Button>
        </div>
      )}
      {dirty && !selected.length && (
        <p role="status" className="text-xs text-destructive">保存后将移除此用户的全部角色。</p>
      )}
    </div>
  );
}
