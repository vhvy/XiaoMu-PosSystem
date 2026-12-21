import { PosWorkspace } from "#feat/pos/pos-workspace.tsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/_auth/")({
  component: PosWorkspace,
});