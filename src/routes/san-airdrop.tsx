import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://san-airdrop2.vercel.app/#choi";

export const Route = createFileRoute("/san-airdrop")({ component: Page });

function Page() {
  return <EmbedPage title="Săn airdrop" src={URL} />;
}
