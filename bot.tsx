import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BotFloor } from "@/components/bot-floor";
import { DutunaBot } from "@/components/dutuna-bot";
import { HonaduDesk } from "@/components/honadu-desk";
import { LabTabs } from "@/components/lab-tabs";
import { SpreadBot } from "@/components/spread-bot";

export const Route = createFileRoute("/bot")({ component: BotPage });

function modeOf(hash: string): "coin" | "spread" | "honadu" | "dutuna" {
  if (hash === "spread" || hash === "honadu" || hash === "dutuna") return hash;
  return "coin";
}

function BotPage() {
  const hash = useRouterState({ select: (state) => state.location.hash });
  const navigate = useNavigate();
  const [mode, setMode] = useState(modeOf(hash));

  useEffect(() => {
    setMode(modeOf(hash));
  }, [hash]);

  function choose(next: "coin" | "spread" | "honadu" | "dutuna") {
    setMode(next);
    void navigate({ to: "/bot", hash: next === "coin" ? undefined : next, replace: true });
  }

  return (
    <div>
      <LabTabs />
      <div className="mb-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Loại bot">
        <button type="button" className={mode === "coin" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"} onClick={() => choose("coin")}>
          Bot theo đồng
        </button>
        <button type="button" className={mode === "spread" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"} onClick={() => choose("spread")}>
          Spread
        </button>
        <button type="button" className={mode === "honadu" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"} onClick={() => choose("honadu")}>
          Honadu
        </button>
        <button type="button" className={mode === "dutuna" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"} onClick={() => choose("dutuna")}>
          Dutuna
        </button>
      </div>
      {mode === "spread" ? <SpreadBot /> : mode === "honadu" ? <HonaduDesk /> : mode === "dutuna" ? <DutunaBot /> : <BotFloor />}
    </div>
  );
}
