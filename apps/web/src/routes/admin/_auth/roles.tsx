import { createFileRoute } from "@tanstack/react-router";
import { RoleList } from "#feat/role/role-list.tsx";

export const Route = createFileRoute("/admin/_auth/roles")({
  staticData: { pageId: "roles" },
  component: RoleList
});
