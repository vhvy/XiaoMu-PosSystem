import {
  ArrowDownToLine, ArrowUpFromLine, ChartColumn, ChartNoAxesCombined, ClipboardList,
  FolderTree, History, LayoutDashboard, ListFilter, Package, ReceiptText, RotateCcw,
  KeyRound, Settings, ShieldCheck, Store, UsersRound, Warehouse, type LucideIcon,
} from "lucide-react";
import { type PermissionCode, PERMISSIONS } from "@repo/shared/constants";

export interface AdminPage {
  id: string;
  title: string;
  icon: LucideIcon;
  // superAdmin 对应服务端 requireSuperAdmin，不能通过角色授权获得。
  permission: PermissionCode | "superAdmin" | null;
}

export interface AdminModule {
  id: string;
  label: string;
  title: string;
  icon: LucideIcon;
  pages: readonly AdminPage[];
}

export const home = {
  id: "home", title: "工作台", icon: LayoutDashboard, permission: null
} as const satisfies AdminPage;

const modules = [
  { id: home.id, label: home.title, title: home.title, icon: home.icon, pages: [home] },
  {
    id: "products", label: "商品", title: "商品管理", icon: Package,
    pages: [
      { id: "products", title: "商品列表", icon: Package, permission: PERMISSIONS.PRODUCT_READ.code },
      { id: "categories", title: "商品分类", icon: FolderTree, permission: PERMISSIONS.PRODUCT_CATEGORY_READ.code }
    ]
  },
  {
    id: "orders", label: "订单", title: "订单管理", icon: ReceiptText,
    pages: [
      { id: "orders", title: "订单查询", icon: ReceiptText, permission: null },
      { id: "returns", title: "退货记录", icon: RotateCcw, permission: null }
    ]
  },
  {
    id: "inventory", label: "库存", title: "库存管理", icon: Warehouse,
    pages: [
      { id: "inventory", title: "库存明细", icon: ClipboardList, permission: null },
      { id: "movements", title: "库存流水", icon: History, permission: null },
      { id: "inbound", title: "入库记录", icon: ArrowDownToLine, permission: null },
      { id: "outbound", title: "出库记录", icon: ArrowUpFromLine, permission: null }
    ]
  },
  {
    id: "users", label: "用户", title: "用户管理", icon: UsersRound,
    pages: [
      { id: "users", title: "用户列表", icon: UsersRound, permission: PERMISSIONS.USER_READ.code },
      { id: "roles", title: "角色列表", icon: ShieldCheck, permission: "superAdmin" },
      { id: "permissions", title: "权限列表", icon: KeyRound, permission: "superAdmin" }
    ]
  },
  {
    id: "analytics", label: "分析", title: "数据分析", icon: ChartNoAxesCombined,
    pages: [
      { id: "sales", title: "销售分析", icon: ChartColumn, permission: null },
      { id: "ranking", title: "商品排行", icon: ListFilter, permission: null }
    ]
  },
  {
    id: "settings", label: "设置", title: "系统设置", icon: Settings,
    pages: [
      { id: "store", title: "门店资料", icon: Store, permission: null }
    ]
  }
] as const satisfies readonly AdminModule[];

export type AdminPageId = typeof modules[number]["pages"][number]["id"];

function canAccessPage(page: AdminPage, permissions: string[], isSuperAdmin: boolean) {
  if (page.permission === "superAdmin") return isSuperAdmin;
  return page.permission === null || permissions.includes(page.permission);
}

export function getAdminPage(id: string, permissions: string[], isSuperAdmin: boolean): AdminPage | undefined {
  for (const module of modules) {
    const page = module.pages.find(page => page.id === id);
    if (page && canAccessPage(page, permissions, isSuperAdmin)) return page;
  }
}

export function getAdminModules(permissions: string[], isSuperAdmin: boolean): AdminModule[] {
  return modules.map(module => ({
    ...module,
    pages: module.pages.filter(page => canAccessPage(page, permissions, isSuperAdmin))
  })).filter(module => module.pages.length > 0);
}

export function pageTarget(id: string) {
  return id === home.id
    ? { to: "/admin" as const }
    : { to: "/admin/$page" as const, params: { page: id } };
}
