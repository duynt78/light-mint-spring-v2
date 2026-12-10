import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://cryptographytube.com";

export const Route = createFileRoute("/satosi")({ component: Page });

function Page() {
  return <EmbedPage title="Satosi" src={URL} />;
}
