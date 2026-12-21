import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/pos/login")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/pos/login"!</div>;
}
