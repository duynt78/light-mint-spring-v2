import { createFileRoute } from "@tanstack/react-router";

const URL = "https://len-chua-cau-an-three.vercel.app";

export const Route = createFileRoute("/chua")({ component: ChuaPage });

function ChuaPage() {
  return (
    <iframe
      title="Đi Chùa"
      src={URL}
      className="h-[calc(100dvh-8rem)] w-full rounded-xl border border-border bg-bg"
    />
  );
}
