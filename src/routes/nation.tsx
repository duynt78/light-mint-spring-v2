import { createFileRoute } from "@tanstack/react-router";
import { PassGate } from "@/components/pass-gate";

const URL = "https://nation-beryl.vercel.app";

export const Route = createFileRoute("/nation")({ component: NationPage });

function NationPage() {
  return (
    <PassGate title="Nation">
      <iframe title="Nation" src={URL} className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg" />
    </PassGate>
  );
}
