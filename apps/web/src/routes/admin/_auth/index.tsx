import { createFileRoute } from "@tanstack/react-router";
import { AdminHome } from "#feat/admin/admin-home.tsx";
import { home } from "#feat/admin/navigation.ts";

export const Route = createFileRoute("/admin/_auth/")({
  staticData: { pageId: home.id },
  component: AdminHome
});
