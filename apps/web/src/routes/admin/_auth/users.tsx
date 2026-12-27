import { UserList } from "#feat/user/user-list.tsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth/users")({
  staticData: { pageId: "users" },
  component: UserList,
});
