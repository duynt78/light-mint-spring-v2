import { createFileRoute } from "@tanstack/react-router";

const URL = "https://smallpdf.com/";

export const Route = createFileRoute("/convert")({ component: ConvertPage });

function ConvertPage() {
  return (
    <div className="grid max-w-lg gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Chuyển đổi file</h1>
      <p className="text-sm leading-relaxed text-muted">Smallpdf không cho nhúng vào app khác. Bấm để mở đúng trang chuyển PDF, Word và ảnh.</p>
      <a href={URL} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-lg bg-fg px-4 text-sm font-medium text-bg">
        Mở Smallpdf
      </a>
      <p className="break-all text-xs text-subtle">{URL}</p>
    </div>
  );
}
