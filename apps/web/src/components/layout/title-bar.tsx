import { useRef, type ReactNode } from "react";
import { ChevronDown, LogOut, Store, UserRound } from "lucide-react";
import { useConfirm } from "#stores/confirm-store.ts";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "#comp/ui/dropdown-menu.tsx";
import { WindowControls } from "./window-controls";

interface UserMenuProps {
  name: string;
  onLogout: () => void;
}

function UserMenu({ name, onLogout }: UserMenuProps) {
  const confirm = useConfirm();
  const triggerRef = useRef<HTMLButtonElement>(null);

  async function handleLogout() {
    const confirmed = await confirm({
      title: "确认注销",
      description: "确定要注销吗？",
      icon: <LogOut aria-hidden />,
      confirmText: "确认注销",
      finalFocus: triggerRef
    });

    if (confirmed) onLogout();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<button ref={triggerRef} type="button" />}
        data-slot="title-bar-user-menu"
        openOnHover
        closeDelay={150}
        className="flex h-7 items-center gap-1.5 rounded-md px-2 text-[13px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-accent [-webkit-app-region:no-drag]"
      >
        <UserRound aria-hidden className="size-4 text-amount" />
        <span className="max-w-[min(8rem,15vw)] truncate">{name}</span>
        <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-32">
        <DropdownMenuItem onClick={handleLogout}>
          <LogOut aria-hidden />
          注销
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface TitleBarProps {
  title?: string;
  menu?: ReactNode;
  storeName?: string;
  userMenu?: UserMenuProps;
}

export const TitleBar = ({
  title = "小牧收银系统",
  menu,
  storeName,
  userMenu,
}: TitleBarProps) => {
  const store = storeName?.trim() || "未设置门店";

  return (
    <header
      data-slot="title-bar"
      className="flex shrink-0 flex-wrap items-center border-b border-input bg-menubar pl-2 text-sm select-none [-webkit-app-region:drag] min-[56rem]:flex-nowrap"
    >
      <div className="flex h-10 min-w-0 max-w-[30%] items-center gap-2">
        <svg
          role="img"
          aria-label="XM POS"
          viewBox="0 0 32 24"
          className="h-6 w-8 shrink-0 text-amount"
          fill="currentColor"
        >
          <path d="M0 4h5l3 4.5L11 4h5l-5.5 8 5.5 8h-5l-3-4.5L5 20H0l5.5-8z" />
          <path d="M17 4h4l3.5 6L28 4h4v16h-4v-9l-3.5 6-3.5-6v9h-4z" />
        </svg>
        <span className="truncate font-semibold" title={title}>
          {title}
        </span>
      </div>

      {menu && (
        <div
          data-slot="title-bar-menu"
          className="order-last w-full min-w-0 overflow-x-auto [-webkit-app-region:no-drag] min-[56rem]:order-none min-[56rem]:ml-3 min-[56rem]:w-auto min-[56rem]:border-l min-[56rem]:border-input min-[56rem]:pl-1 [&_[role=menubar]]:w-max [&_[role=menubar]]:border-0"
        >
          {menu}
        </div>
      )}

      <div className="ml-auto flex h-10 shrink-0 items-center gap-2 px-2">
        <span className="flex items-center gap-1.5 border-r border-input pr-3 text-[13px]">
          <Store aria-hidden className="size-4 text-amount" />
          <span className="max-w-[max(9rem,18vw)] truncate" title={store}>
            {store}
          </span>
        </span>
        {userMenu?.name && <UserMenu {...userMenu} />}
      </div>
      <WindowControls />
    </header>
  );
};
