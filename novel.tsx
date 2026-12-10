import { createFileRoute } from "@tanstack/react-router";

const URL = "https://mocbut.grok.me";

export const Route = createFileRoute("/novel")({ component: NovelPage });

function NovelPage() {
  return <iframe title="Viết tiểu thuyết" src={URL} className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg" />;
}
