import { useState } from "react";
import { DubaseDesk } from "@/components/dubase-desk";
import { DusearchDesk } from "@/components/dusearch-desk";

type Room = "dusearch" | "dubase";

export function PlatformDesk() {
  const [room, setRoom] = useState<Room>("dusearch");
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <div>
        <p className="text-xs text-subtle">Nền tảng</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Nền tảng</h1>
      </div>
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Nền tảng">
        <button type="button" role="tab" aria-selected={room === "dusearch"} className={room === "dusearch" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("dusearch")}>
          Dusearch
        </button>
        <button type="button" role="tab" aria-selected={room === "dubase"} className={room === "dubase" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("dubase")}>
          Dubase
        </button>
      </div>
      {room === "dubase" ? <DubaseDesk /> : <DusearchDesk />}
    </div>
  );
}
