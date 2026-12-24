import { PosLogin } from "#feat/pos/pos-login.tsx";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/login")({
  component: PosLogin,
});
