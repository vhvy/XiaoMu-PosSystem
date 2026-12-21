import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  );
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit max-w-full items-stretch overflow-auto group-data-vertical/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "gap-px bg-frame",
        line: "gap-1 bg-transparent text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex h-control shrink-0 items-center justify-center gap-1.5 border-b-2 border-transparent px-3 text-sm whitespace-nowrap outline-none select-none focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-current disabled:opacity-50 aria-disabled:opacity-50 group-data-vertical/tabs:justify-start group-data-[variant=default]/tabs-list:bg-tab group-data-[variant=default]/tabs-list:text-tab-foreground group-data-[variant=default]/tabs-list:hover:bg-panel-title group-data-[variant=default]/tabs-list:data-active:bg-tab-active group-data-[variant=default]/tabs-list:data-active:text-tab-active-foreground group-data-[variant=line]/tabs-list:hover:bg-accent group-data-[variant=line]/tabs-list:data-active:border-primary group-data-[variant=line]/tabs-list:data-active:text-primary [&_svg]:size-4",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-sm outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
