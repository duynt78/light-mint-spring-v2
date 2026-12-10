import { createFileRoute } from "@tanstack/react-router";

const URL = "https://khogon.duynt78.workers.dev";

export const Route = createFileRoute("/khogon")({ component: KhogonPage });

function KhogonPage() {
  return (
    <div className="grid max-w-lg gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Khogon</h1>
      <p className="text-sm leading-relaxed text-muted">Trang này không cho nhúng vào app khác. Bấm để mở đúng địa chỉ.</p>
      <a href={URL} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-lg bg-fg px-4 text-sm font-medium text-bg">
        Mở Khogon
      </a>
      <p className="break-all text-xs text-subtle">{URL}</p>
    </div>
  );
}
