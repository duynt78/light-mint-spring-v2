import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://www.ezyzip.com/";

export const Route = createFileRoute("/video-to-mp3")({ component: Page });

function Page() {
  return <EmbedPage title="Video to mp3" src={URL} />;
}
