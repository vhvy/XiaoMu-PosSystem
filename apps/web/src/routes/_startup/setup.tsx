import { createFileRoute } from "@tanstack/react-router";
import { Setup } from "#feat/startup/setup.tsx";

export const Route = createFileRoute("/_startup/setup")({
  component: Setup,
});
