import { Categories } from "#src/features/product/categories.tsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/_auth/categories")({
  staticData: { pageId: "categories" },
  component: Categories,
});