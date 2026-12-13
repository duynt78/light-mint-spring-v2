import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://cryptographytube.com";

export const Route = createFileRoute("/cryptodutuna")({ component: Page });

function Page() {
  return <EmbedPage title="cryptodutuna" src={URL} />;
}
