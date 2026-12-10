import { createFileRoute } from "@tanstack/react-router";

const URL = "https://boring-directory-bot.duynt78.workers.dev";

export const Route = createFileRoute("/directory")({ component: DirectoryPage });

function DirectoryPage() {
  return <iframe title="Directory" src={URL} className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg" />;
}
