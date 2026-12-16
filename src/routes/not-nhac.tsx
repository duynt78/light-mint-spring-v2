import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://pitchtostaff.com/";

export const Route = createFileRoute("/not-nhac")({ component: Page });

function Page() {
  return <EmbedPage title="Nốt nhạc" src={URL} />;
}
