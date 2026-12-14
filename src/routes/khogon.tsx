import { createFileRoute, redirect } from "@tanstack/react-router";

// This tab was renamed to archive (Khogon → cryptodutuna → archive); keep old links working.
export const Route = createFileRoute("/khogon")({
  beforeLoad: () => {
    throw redirect({ to: "/archive", replace: true });
  },
});
