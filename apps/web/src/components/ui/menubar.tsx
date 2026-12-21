import type * as React from "react";
import { Menubar as MenubarPrimitive } from "@base-ui/react/menubar";
import { cn } from "cn";
import {
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "#comp/ui/dropdown-menu.tsx";

function Menubar({ className, ...props }: MenubarPrimitive.Props) {
  return (
    <MenubarPrimitive
      data-slot="menubar"
      className={cn(
        "flex h-8 items-center gap-px border-b border-input bg-menubar px-1 text-foreground",
        className
      )}
      {...props}
    />
  );
}

function MenubarTrigger({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuTrigger>) {
  return (
    <DropdownMenuTrigger
      data-slot="menubar-trigger"
      className={cn(
        "flex h-7 items-center gap-1 rounded-lg border border-transparent px-2 text-sm outline-none select-none hover:border-input hover:bg-card/60 focus-visible:border-ring aria-expanded:border-input aria-expanded:bg-popover aria-expanded:text-popover-foreground",
        className
      )}
      {...props}
    />
  );
}

function MenubarContent(
  props: React.ComponentProps<typeof DropdownMenuContent>
) {
  return (
    <DropdownMenuContent
      data-slot="menubar-content"
      sideOffset={0}
      {...props}
    />
  );
}

export { Menubar, MenubarTrigger, MenubarContent };

export {
  DropdownMenu as MenubarMenu,
  DropdownMenuPortal as MenubarPortal,
  DropdownMenuGroup as MenubarGroup,
  DropdownMenuSeparator as MenubarSeparator,
  DropdownMenuLabel as MenubarLabel,
  DropdownMenuItem as MenubarItem,
  DropdownMenuShortcut as MenubarShortcut,
  DropdownMenuCheckboxItem as MenubarCheckboxItem,
  DropdownMenuRadioGroup as MenubarRadioGroup,
  DropdownMenuRadioItem as MenubarRadioItem,
  DropdownMenuSub as MenubarSub,
  DropdownMenuSubTrigger as MenubarSubTrigger,
  DropdownMenuSubContent as MenubarSubContent,
} from "#comp/ui/dropdown-menu.tsx";
