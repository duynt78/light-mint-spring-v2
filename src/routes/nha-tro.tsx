import { createFileRoute } from "@tanstack/react-router";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://quan-li-nha-tro-six.vercel.app/#caidat";

export const Route = createFileRoute("/nha-tro")({ component: Page });

function Page() {
  return <EmbedPage title="Quản lí nhà trọ" src={URL} />;
}
