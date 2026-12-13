import { createFileRoute, redirect } from "@tanstack/react-router";

// The Khogon tab was renamed to cryptodutuna; keep old links working.
export const Route = createFileRoute("/khogon")({
  beforeLoad: () => {
    throw redirect({ to: "/cryptodutuna", replace: true });
  },
});
