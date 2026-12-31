import { createFileRoute } from "@tanstack/react-router";
import { Products } from "#feat/product/products.tsx";

export const Route = createFileRoute("/admin/_auth/products")({
  staticData: { pageId: "products" },
  component: Products
});
