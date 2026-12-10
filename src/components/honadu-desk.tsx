import { useEffect, useRef, useState } from "react";
import { downloadWindowsFile } from "@/components/study-code";
import { usd } from "@/lib/format";
import { createHonadu, START_USD, stepHonadu, type HonaduState } from "@/lib/honadu";
import { getCandles } from "@/lib/market-api";
import { readPython, startPython, stopPython, type PythonRun } from "@/lib/python-api";
import { useQuotes } from "@/lib/quotes";

const ORDER = ["RADAR", "RESEARCH", "EXECUTION", "RISK", "AUDIT", "TREASURY"];

export function HonaduDesk() {
  const quotes = useQuotes((s) => s.quotes);
  const [selected, setSelected] = useState<string[]>(loadCoins);
  const [query, setQuery] = useState("");
  const [paths, setPaths] = useState<Record<string, number[]>>({});
  const [state, setState] = useState<HonaduState>(() => createHonadu());
  const [running, setRunning] = useState(true);
  const [note, setNote] = useState("");
  const [py, setPy] = useState<PythonRun | null>(null);
  const [pyNote, setPyNote] = useState("");
  const runId = useRef<string | null>(null);
  const cursor = useRef(0);

  useEffect(() => {
    return () => {
      const id = runId.current;
      if (id) void stopPython({ data: { id } });
    };
  }, []);

  useEffect(() => {
    if (!py?.id || !py.running) return;
    let stop = false;
    const timer = window.setInterval(() => {
      void readPython({ data: { id: py.id } }).then((row) => {
        if (stop || !row) return;
        setPy(row);
        if (!row.running) setPyNote(row.stopped ? "Đã dừng." : `Xong. Mã thoát ${row.code ?? "—"}.`);
      });
    }, 400);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [py?.id, py?.running]);

  async function runFile() {
    if (selected.length === 0) {
      setPyNote("Chọn ít nhất một đồng trước khi chạy file.");
      return;
    }
    setPyNote(`Đang chạy honadu.py trên ${selected.join(", ")}.`);
    const source = (await fetch("/honadu.py").then((res) => res.text())).replace("SYMBOLS: list[str] = []", `SYMBOLS: list[str] = ${JSON.stringify(selected)}`);
    const next = await startPython({ data: { source, filename: "honadu.py" } });
    runId.current = next.id;
    setPy(next);
  }

  useEffect(() => {
    localStorage.setItem("honamduy-honadu-coins", JSON.stringify(selected));
  }, [selected]);

  useEffect(() => {
    if (selected.length === 0) return;
    let stop = false;
    setNote("Đang lấy nến 1 giờ.");
    void Promise.all(
      selected.map(async (symbol) => {
        const rows = await getCandles({ data: { symbol, bar: "1H" } });
        return [symbol, rows.map((row) => row.c).filter((price) => price > 0)] as const;
      }),
    )
      .then((pairs) => {
        if (stop) return;
        const next: Record<string, number[]> = {};
        for (const [symbol, closes] of pairs) next[symbol] = closes;
        setPaths(next);
        cursor.current = 0;
        setState(createHonadu());
        setNote("");
      })
      .catch((error: unknown) => {
        if (!stop) setNote(error instanceof Error ? error.message : "Không lấy được nến.");
      });
    return () => {
      stop = true;
    };
  }, [selected]);

  useEffect(() => {
    if (!running || selected.length === 0) return;
    const id = window.setInterval(() => {
      const index = cursor.current;
      const prices: Record<string, number> = {};
      let span = 0;
      for (const symbol of selected) {
        const series = paths[symbol] ?? [];
        span = Math.max(span, series.length);
        const price = series[index] ?? 0;
        if (price > 0) prices[symbol] = price;
      }
      if (span === 0) return;
      if (index >= span || Object.keys(prices).length === 0) {
        setRunning(false);
        setNote("Hết nến 1 giờ của các đồng đã chọn.");
        return;
      }
      cursor.current = index + 1;
      setState((current) => stepHonadu(current, prices, selected));
    }, 1200);
    return () => window.clearInterval(id);
  }, [running, selected, paths]);

  const pnl = state.wallet - START_USD;
  const needle = query.trim().toLowerCase();
  const choices = quotes.filter((row) => row.price > 0 && (!needle || row.symbol.toLowerCase().includes(needle) || row.name.toLowerCase().includes(needle))).slice(0, 12);
  return (
    <section className="rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs text-subtle">BOT HONADU · GIẤY · THEO QUY TẮC GROKDESK</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">19 agent · 6 desk · GROK CORE</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            GROK CORE không vào lệnh. Vốn cố định {usd(START_USD)}. Chỉ mua và bán các đồng bạn bật. Giá vào và giá ra là giá đóng nến 1 giờ, phí 0,10% mỗi chiều. Không ví, không ký lệnh.
          </p>
        </div>
        <button type="button" className="h-11 rounded-full bg-fg px-4 text-sm text-bg" onClick={() => setRunning((value) => !value)}>
          {running ? "Tạm dừng" : "Chạy tiếp"}
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <Stat label="Giờ mô phỏng" value={String(state.hour)} />
        <Stat label="Ví giấy" value={usd(state.wallet)} />
        <Stat label="Lãi / lỗ" value={`${pnl >= 0 ? "+" : ""}${usd(pnl)}`} />
        <Stat label="RISK đã chặn" value={String(state.blocks)} />
      </div>
      <div className="mt-4 rounded-xl border border-border px-4 py-3">
        <div className="text-sm font-medium">GROK CORE</div>
        <p className="mt-1 text-sm text-muted">Đọc cả roster mỗi giờ. Không được sa thải TREASURY. Ghế đã bị sa thải không bị sa thải lần hai.</p>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ORDER.map((desk) => (
          <article key={desk} className="rounded-xl border border-border p-3">
            <h3 className="text-xs font-medium tracking-wide text-muted">{desk}</h3>
            <ul className="mt-2 space-y-2">
              {state.agents
                .filter((seat) => seat.desk === desk)
                .map((seat) => (
                  <li key={seat.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span>
                        {seat.name}
                        {seat.loose ? " · lỏng" : ""}
                        {state.fired.includes(seat.name) ? ` · viết lại v${seat.rev}` : ""}
                      </span>
                      <span className="font-mono text-xs">{seat.score.toFixed(2)}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                      <div className="h-1.5 rounded-full bg-up" style={{ width: `${seat.score * 100}%` }} />
                    </div>
                  </li>
                ))}
            </ul>
          </article>
        ))}
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-border p-4">
          <h3 className="text-sm font-medium">Nhật ký sa thải</h3>
          <ul className="mt-2 space-y-1 font-mono text-xs leading-5">
            {state.log.map((line, index) => (
              <li key={`${line}-${index}`} className={line.includes("fired") ? "text-down" : "text-muted"}>
                {line}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-border p-4">
          <h3 className="text-sm font-medium">Lệnh giấy đang mở {state.open.length}/3</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {state.open.length === 0 ? <li className="text-muted">Chưa mở lệnh.</li> : null}
            {state.open.map((pos) => (
              <li key={`${pos.symbol}-${pos.hour}`}>
                {pos.symbol} · {pos.agent} · {usd(pos.usd)} @ {pos.entry.toLocaleString("en-US")}
              </li>
            ))}
          </ul>
          <h3 className="mt-4 text-sm font-medium">Đã đóng</h3>
          <ul className="mt-2 space-y-1 font-mono text-xs">
            {state.trades.map((trade) => (
              <li key={`${trade.symbol}-${trade.hour}`} className={trade.pnl >= 0 ? "text-up" : "text-down"}>
                {trade.symbol} {trade.agent} {trade.pnl >= 0 ? "+" : ""}
                {usd(trade.pnl)}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-medium">Chọn đồng</h3>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="BTC, ETH, SOL…" className="h-10 w-40 rounded-lg border border-border bg-surface px-3 text-sm outline-none" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {selected.map((symbol) => (
            <button key={symbol} type="button" className="h-10 rounded-full bg-fg px-3 text-sm text-bg" onClick={() => setSelected((items) => items.filter((item) => item !== symbol))}>
              {symbol} · tắt
            </button>
          ))}
          {choices
            .filter((row) => !selected.includes(row.symbol))
            .map((row) => (
              <button key={row.symbol} type="button" className="h-10 rounded-full bg-surface-2 px-3 text-sm" onClick={() => setSelected((items) => (items.length >= 8 ? items : [...items, row.symbol]))}>
                {row.symbol} · bật
              </button>
            ))}
        </div>
        {note ? <p className="mt-3 text-sm text-muted">{note}</p> : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg" onClick={() => void runFile()}>
          Chạy honadu.py
        </button>
        <button
          type="button"
          className="h-11 rounded-sm border border-border px-4 text-sm"
          onClick={() => {
            void fetch("/honadu.py")
              .then((res) => res.text())
              .then((source) => downloadWindowsFile("honadu.py", source));
          }}
        >
          Tải file Windows
        </button>
      </div>
      {pyNote ? <p className="mt-3 text-sm text-muted">{pyNote}</p> : null}
      {py ? <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-border p-3 font-mono text-xs">{py.stdout || py.stderr || "…"}</pre> : null}
      <p className="mt-4 text-xs text-subtle">
        Quy tắc lấy từ GrokDesk (MIT). Đây là bàn mô phỏng trong Honamduy, không phải bot pump.fun và không dùng ví thật. Mã gốc: github.com/GrokDesk/grokdesk
      </p>
    </section>
  );
}

function loadCoins(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem("honamduy-honadu-coins") || "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="mt-1 font-mono text-xl">{value}</div>
    </div>
  );
}
