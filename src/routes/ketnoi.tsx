import { createFileRoute } from "@tanstack/react-router";

const URL = "https://ket-noi-svcs.vercel.app/";

export const Route = createFileRoute("/ketnoi")({ component: KetNoiPage });

function KetNoiPage() {
  return (
    <iframe
      title="Trồng cây nhớ người"
      src={URL}
      className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg"
    />
  );
}
