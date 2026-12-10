import { useState } from "react";
import { PassGate } from "@/components/pass-gate";

const TABS = [
  { id: "one", label: "Pluzzle", url: "https://bitcoin-puzzle-solver-4.vercel.app" },
  { id: "two", label: "Pluzzle 2", url: "https://unique-sunburst-232ea5.netlify.app" },
  { id: "three", label: "Pluzzle 3", url: "https://bitcoin-puzzle-2.vercel.app" },
] as const;

export function StudyPluzzle() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("one");
  const current = TABS.find((item) => item.id === tab) ?? TABS[0];

  return (
    <PassGate title="Pluzzle">
      <div>
        <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Pluzzle">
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
        <iframe
          title={current.label}
          src={current.url}
          className="mt-4 h-[calc(100dvh-14rem)] w-full rounded-xl border border-border bg-bg"
          allow="gpu"
        />
      </div>
    </PassGate>
  );
}
