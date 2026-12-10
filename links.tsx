import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LinksDesk } from "@/components/links-desk";
import { RemoveBgDesk } from "@/components/remove-bg-desk";

export const Route = createFileRoute("/links")({ component: LinksPage });

function LinksPage() {
  const [tab, setTab] = useState<"affiliate" | "link">("affiliate");
  return (
    <div className="grid gap-4">
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Liên kết">
        <button type="button" role="tab" aria-selected={tab === "affiliate"} className={tab === "affiliate" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm text-muted"} onClick={() => setTab("affiliate")}>
          Affiliate Marketing
        </button>
        <button type="button" role="tab" aria-selected={tab === "link"} className={tab === "link" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm text-muted"} onClick={() => setTab("link")}>
          Link
        </button>
      </div>
      {tab === "link" ? <RemoveBgDesk /> : <LinksDesk />}
    </div>
  );
}
