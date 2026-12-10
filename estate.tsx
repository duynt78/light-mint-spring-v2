import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

const TABS = [
  { id: "dathanh", label: "Đà Thành Land", url: "https://da-thanh-land11.vercel.app/", embed: true },
  { id: "duna", label: "Dunaland", url: "https://dunaland1.vercel.app/", embed: true },
  { id: "alonhadat", label: "Alonhadat", url: "https://alonhadat.com.vn/", embed: true },
  { id: "chotot", label: "Chợ Tốt", url: "https://www.chotot.com", embed: false },
] as const;

export const Route = createFileRoute("/estate")({ component: EstatePage });

function EstatePage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("dathanh");
  const current = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Bất động sản">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {current.embed ? (
        <iframe title={current.label} src={current.url} className="mt-4 h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
      ) : (
        <div className="mt-4 grid max-w-lg gap-3">
          <h2 className="text-xl font-semibold tracking-tight">Chợ Tốt</h2>
          <p className="text-sm leading-relaxed text-muted">Chợ Tốt không cho nhúng vào app khác. Bấm để mở đúng trang.</p>
          <a href={current.url} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-lg bg-fg px-4 text-sm font-medium text-bg">
            Mở Chợ Tốt
          </a>
          <p className="break-all text-xs text-subtle">{current.url}</p>
        </div>
      )}
    </div>
  );
}
