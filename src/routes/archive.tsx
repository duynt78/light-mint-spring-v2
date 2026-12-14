import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://archive.org/";

export const Route = createFileRoute("/archive")({ component: Page });

function Page() {
  return <EmbedPage title="archive" src={URL} />;
}
