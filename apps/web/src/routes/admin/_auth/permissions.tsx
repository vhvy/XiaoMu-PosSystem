import { createFileRoute } from "@tanstack/react-router";
import { PermissionList } from "#feat/permission/permission-list.tsx";

export const Route = createFileRoute("/admin/_auth/permissions")({
  staticData: { pageId: "permissions" },
  component: PermissionList
});
