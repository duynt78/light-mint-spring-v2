import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://dutuna-ai-office-v54-free-auto.vercel.app";

export const Route = createFileRoute("/cong-ty")({ component: Page });

function Page() {
  return <EmbedPage title="Quản lí công ty" src={URL} />;
}
