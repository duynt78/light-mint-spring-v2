import { createFileRoute } from "@tanstack/react-router";

const URL = "https://dutuna-ai-tools.duynt78.workers.dev/?utm_source=chatgpt.com";

export const Route = createFileRoute("/toolai")({ component: ToolAiPage });

function ToolAiPage() {
  return <iframe title="Tool AI" src={URL} className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg" />;
}
