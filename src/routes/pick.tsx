import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { findNumbers, type BandStat, type Game, type PickRow } from "@/lib/vietlott-api";

export const Route = createFileRoute("/pick")({ component: PickPage });

const TABS = [
  { id: "power", label: "Pow", note: "Power 6/55. Loại bộ đã quay, xếp theo điểm, không chia dải. Có thể ghim 1–3 số mồi." },
  { id: "mega", label: "Meg", note: "Mega 6/45. Loại bộ đã quay, xếp theo điểm, không chia dải. Có thể ghim 1–3 số mồi." },
  { id: "lotto", label: "Lot", note: "Lotto 5/35. Năm số chính, một số đặc biệt, và 1–3 số mồi nếu muốn." },
] as const;

function fmt(nums: number[]): string {
  return nums.map((n) => String(n).padStart(2, "0")).join(" ");
}

function PickPage() {
  const [game, setGame] = useState<Game>("power");
  const [count, setCount] = useState(10);
  const [seedText, setSeedText] = useState("");
  const [rows, setRows] = useState<PickRow[]>([]);
  const [bands, setBands] = useState<BandStat[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [seeds, setSeeds] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const current = TABS.find((item) => item.id === game) ?? TABS[0];

  async function run() {
    setBusy(true);
    setNote("");
    const parsed = seedText
      .split(/[,\s]+/)
      .map((part) => Number(part))
      .filter((n) => Number.isInteger(n));
    try {
      const result = await findNumbers({ data: { game, count, seeds: parsed } });
      setRows(result.rows);
      setBands(result.bands);
      setHistoryCount(result.historyCount);
      setSeeds(result.seeds);
      if (result.rows.length === 0) setNote("Chưa sinh được bộ số. Thử lại.");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không chạy được.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">Ngoài tài chính</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Chọn số ngẫu nhiên</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Xếp bộ số theo tần suất lịch sử Vietlott công khai và loại bộ đã quay. Đây là bài tập thống kê, không dự đoán được kết quả và không phải lời khuyên mua vé.
      </p>
      <div className="mt-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Chọn số">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={game === item.id}
            className={
              game === item.id
                ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm font-medium text-fg"
                : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"
            }
            onClick={() => {
              setGame(item.id);
              setRows([]);
              setBands([]);
              setNote("");
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="mt-3 max-w-2xl text-sm text-muted">{current.note}</p>
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <label className="text-sm">
          Số bộ
          <input
            type="number"
            min={5}
            max={20}
            value={count}
            onChange={(event) => setCount(Number(event.target.value))}
            className="mt-1 block h-11 w-24 rounded-sm border border-border bg-surface px-3"
          />
        </label>
        <label className="min-w-56 flex-1 text-sm">
          Số mồi, tối đa 3
          <input
            value={seedText}
            onChange={(event) => setSeedText(event.target.value)}
            placeholder="ví dụ 5, 12, 33"
            className="mt-1 block h-11 w-full rounded-sm border border-border bg-surface px-3"
          />
        </label>
        <button
          type="button"
          disabled={busy}
          className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50"
          onClick={() => void run()}
        >
          {busy ? "Đang tìm…" : "Tìm số"}
        </button>
      </div>
      {note ? <p className="mt-3 text-sm text-down">{note}</p> : null}
      {rows.length > 0 ? (
        <div className="mt-5">
          <p className="text-sm text-muted">
            Đã loại {historyCount} bộ lịch sử.
            {seeds.length ? ` Số mồi ${seeds.join(", ")}: ${rows.filter((row) => row.hasSeed).length}/${rows.length} bộ chứa đủ.` : ""}
          </p>
          {bands.length > 0 ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-5">
              {bands.map((band) => (
                <li key={band.label} className="rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                  <div className="font-medium">{band.label}</div>
                  <div className="text-muted">
                    {band.count}/{band.target}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead className="text-xs text-subtle">
                <tr className="border-b border-border">
                  <th className="px-3 py-3 font-medium">#</th>
                  <th className="px-3 py-3 font-medium">Bộ số</th>
                  {game === "lotto" ? <th className="px-3 py-3 font-medium">Đặc biệt</th> : <th className="px-3 py-3 text-right font-medium">Đầu số</th>}
                  <th className="px-3 py-3 text-right font-medium">{game === "lotto" ? "Điểm" : "Mức %"}</th>
                  <th className="px-3 py-3 text-right font-medium">Mồi</th>
                  <th className="px-3 py-3 text-right font-medium">Chẵn</th>
                  {game === "power" ? <th className="px-3 py-3 text-right font-medium">Lẻ</th> : null}
                  {game === "power" ? <th className="px-3 py-3 text-right font-medium">Cao</th> : null}
                  {game !== "lotto" ? <th className="px-3 py-3 text-right font-medium">Thấp</th> : null}
                  <th className="px-3 py-3 text-right font-medium">Tổng</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.rank} className="border-b border-border last:border-0">
                    <td className="px-3 py-3 text-subtle">{row.rank}</td>
                    <td className="px-3 py-3 font-mono font-medium">{fmt(row.numbers)}</td>
                    {game === "lotto" ? <td className="px-3 py-3 font-mono">{String(row.special ?? "").padStart(2, "0")}</td> : <td className="px-3 py-3 text-right font-mono">{String(row.leading).padStart(2, "0")}</td>}
                    <td className="px-3 py-3 text-right font-mono">{row.score}</td>
                    <td className="px-3 py-3 text-right">{seeds.length === 0 ? "—" : row.hasSeed ? "Có" : "Thiếu"}</td>
                    <td className="px-3 py-3 text-right font-mono">{row.even}</td>
                    {game === "power" ? <td className="px-3 py-3 text-right font-mono">{row.odd}</td> : null}
                    {game === "power" ? <td className="px-3 py-3 text-right font-mono">{row.high}</td> : null}
                    {game !== "lotto" ? <td className="px-3 py-3 text-right font-mono">{row.low}</td> : null}
                    <td className="px-3 py-3 text-right font-mono">{row.sum}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
