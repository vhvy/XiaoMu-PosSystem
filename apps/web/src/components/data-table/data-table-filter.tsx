import type { ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { ChevronDown, ListFilter, RotateCcw, Search } from "lucide-react";
import { Button } from "#comp/ui/button.tsx";

interface DataTableFilterProps {
  activeCount: number;
  children: ReactNode;
}

export function DataTableFilter({ activeCount, children }: DataTableFilterProps) {
  return (
    <Collapsible.Root defaultOpen className="contents">
      <div className="flex min-h-toolbar items-center justify-end border-b bg-toolbar px-2">
        <Collapsible.Trigger render={<Button variant="toolbar" />}>
          <ListFilter />筛选{activeCount > 0 && ` (${activeCount})`}
          <ChevronDown className="group-aria-expanded/button:rotate-180" />
        </Collapsible.Trigger>
      </div>
      <Collapsible.Panel keepMounted className="col-span-full">{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}

interface DataTableFilterFormProps {
  children: ReactNode;
  onSearch: () => void;
  onReset: () => void;
}

export function DataTableFilterForm({ children, onSearch, onReset }: DataTableFilterFormProps) {
  return (
    <form
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background px-3 py-2 text-[13px]"
      onSubmit={event => {
        event.preventDefault();
        onSearch();
      }}
    >
      {children}
      <div className="flex items-center gap-2">
        <Button type="submit">
          <Search />查询
        </Button>
        <Button type="button" variant="outline" onClick={onReset}>
          <RotateCcw />重置
        </Button>
      </div>
    </form>
  );
}
