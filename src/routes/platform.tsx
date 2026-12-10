import { createFileRoute } from "@tanstack/react-router";
import { PlatformDesk } from "@/components/platform-desk";

export const Route = createFileRoute("/platform")({ component: PlatformDesk });
