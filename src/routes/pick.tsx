import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://chonso.vercel.app";

export const Route = createFileRoute("/pick")({ component: Page });

function Page() {
  return <EmbedPage title="Chọn số" src={URL} />;
}
