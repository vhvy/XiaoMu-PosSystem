import { createFileRoute } from "@tanstack/react-router";
import { StoreProfilePage } from "#feat/store/store-profile-page.tsx";

export const Route = createFileRoute("/admin/_auth/store")({
  staticData: { pageId: "store" },
  component: StoreProfilePage
});
