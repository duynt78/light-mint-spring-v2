import { createFileRoute } from "@tanstack/react-router";

const URL = "https://dunatu.duynt78.workers.dev";

export const Route = createFileRoute("/dunatu")({ component: DunatuPage });

function DunatuPage() {
  return <iframe title="Dunatu" src={URL} className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg" />;
}
