import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { HUB_APPS, hostOf } from "@/lib/tong-hop-apps";

export const Route = createFileRoute("/tong-hop")({
  validateSearch: (search: Record<string, unknown>) => ({
    app: typeof search.app === "string" && HUB_APPS.some((a) => a.slug === search.app) ? search.app : undefined,
  }),
  component: TongHopPage,
});

function TongHopPage() {
  const { app } = Route.useSearch();
  const navigate = useNavigate({ from: "/tong-hop" });
  const current = HUB_APPS.find((a) => a.slug === app);

  if (!current) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tổng hợp</h1>
        <p className="mt-1 text-sm text-muted">{HUB_APPS.length} ứng dụng. Chọn một mục để mở ngay trong trang.</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {HUB_APPS.map((a) => (
            <Link
              key={a.slug}
              to="/tong-hop"
              search={{ app: a.slug }}
              className="flex min-h-20 flex-col justify-between rounded-xl border border-border bg-surface p-3 hover:bg-surface-2"
            >
              <span className="text-sm font-medium leading-snug">{a.title}</span>
              <span className="mt-2 truncate text-[11px] text-subtle">{hostOf(a.url)}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Link to="/tong-hop" search={{ app: undefined }} className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs">
          ← Tất cả
        </Link>
        <select
          aria-label="Chọn ứng dụng"
          value={current.slug}
          onChange={(e) => void navigate({ search: { app: e.target.value } })}
          className="h-9 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-sm font-medium"
        >
          {HUB_APPS.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.title}
            </option>
          ))}
        </select>
        <a
          href={current.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 shrink-0 items-center rounded-md border border-border px-3 text-xs"
        >
          Mở toàn màn hình
        </a>
      </div>
      <iframe
        key={current.slug}
        title={current.title}
        src={current.url}
        allow="clipboard-read; clipboard-write; fullscreen; microphone; camera"
        className="h-[calc(100dvh-10rem)] min-h-[480px] w-full rounded-xl border border-border bg-white"
      />
      <p className="mt-2 text-xs text-subtle">
        Trang trống hoặc báo lỗi? Một số trang không cho nhúng — bấm “Mở toàn màn hình”.
      </p>
    </div>
  );
}
