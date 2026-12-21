import { createFileRoute } from "@tanstack/react-router";
import { ModeSelection } from "#feat/startup/mode-selection.tsx";

export const Route = createFileRoute("/_startup/")({
  component: ModeSelection,
});
