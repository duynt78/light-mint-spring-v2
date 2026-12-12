import { createFileRoute } from "@tanstack/react-router";
import { DriveBackup } from "@/components/drive-backup";
import { EmbedPage } from "@/components/embed-page";

const URL = "https://trucbut.vercel.app/#sach-pmau-overview";

export const Route = createFileRoute("/novel")({ component: Page });

function Page() {
  return (
    <EmbedPage title="Viết tiểu thuyết" src={URL}>
      <DriveBackup />
    </EmbedPage>
  );
}
