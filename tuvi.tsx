import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

const ROOM = "https://xemtuvi2.vercel.app";
const FUTURE = "https://thayboiv2.vercel.app/";

export const Route = createFileRoute("/tuvi")({ component: TuviPage });

function TuviPage() {
  const [tab, setTab] = useState<"room" | "future">("room");
  const src = tab === "room" ? ROOM : FUTURE;
  const title = tab === "room" ? "Phòng xem tổng hợp" : "Thầy bói tương lai";

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Tử vi">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "room"}
          className={tab === "room" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"}
          onClick={() => setTab("room")}
        >
          Phòng xem tổng hợp
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "future"}
          className={tab === "future" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"}
          onClick={() => setTab("future")}
        >
          Thầy bói tương lai
        </button>
      </div>
      <iframe title={title} src={src} className="mt-4 h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
    </div>
  );
}
