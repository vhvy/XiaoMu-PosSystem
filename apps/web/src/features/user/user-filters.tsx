import type { UserListParams } from "@repo/shared/schema";
import { DataTableFilterForm } from "#comp/data-table/data-table-filter.tsx";
import { useAppForm } from "#comp/form/use-app-form.ts";
import { Input } from "#comp/ui/input.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#comp/ui/select.tsx";

export type UserFilters = Pick<UserListParams, "keyword" | "roleType" | "status">;

const emptyFilters: UserFilters = { keyword: "", roleType: undefined, status: undefined };
const choices = [
  {
    name: "roleType", label: "角色",
    items: [
      { value: "", label: "全部" },
      { value: "admin", label: "管理员" },
      { value: "cashier", label: "收银员" }
    ]
  },
  {
    name: "status", label: "状态",
    items: [
      { value: "", label: "全部" },
      { value: "enabled", label: "启用" },
      { value: "disabled", label: "停用" }
    ]
  }
] as const;

export function UserFilterForm({ onSearch }: { onSearch: (filters: UserFilters) => void }) {
  const form = useAppForm({
    defaultValues: emptyFilters,
    onSubmit: ({ value }) => onSearch({
      keyword: value.keyword?.trim() || undefined,
      roleType: value.roleType,
      status: value.status
    })
  });

  return (
    <DataTableFilterForm
      onSearch={() => form.handleSubmit()}
      onReset={() => {
        form.reset();
        void form.handleSubmit();
      }}
    >
      <form.Field name="keyword">
        {field => (
          <label className="flex items-center gap-2">
            关键词
            <Input
              type="search"
              placeholder="姓名或账号"
              maxLength={100}
              className="w-44 xl:w-60"
              value={field.state.value}
              onChange={event => field.handleChange(event.target.value)}
            />
          </label>
        )}
      </form.Field>
      {choices.map(({ name, label, items }) => (
        <form.Field key={name} name={name}>
          {field => (
            <div className="flex items-center gap-2">
              <label htmlFor={field.name}>{label}</label>
              <Select<typeof items[number]["value"]>
                items={items}
                value={field.state.value ?? ""}
                onValueChange={value => {
                  field.handleChange(value || undefined);
                  void form.handleSubmit();
                }}
              >
                <SelectTrigger id={field.name} className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map(item => (
                    <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </form.Field>
      ))}
    </DataTableFilterForm>
  );
}
