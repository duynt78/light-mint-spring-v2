import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { compactUsd, pct, px, tone } from "@/lib/format";
import { useQuotes } from "@/lib/quotes";
import { useDesk } from "@/lib/desk";

type SortKey = "rank" | "price" | "change" | "name";
type Side = "all" | "up" | "down";

const ANALYSIS = "/analysis.html";

export const Route = createFileRoute("/market")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.slice(0, 40) : "",
    sort: search.sort === "price" || search.sort === "change" || search.sort === "name" ? search.sort : ("rank" as SortKey),
    side: search.side === "up" || search.side === "down" ? search.side : ("all" as Side),
  }),
  component: MarketPage,
});

function MarketPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/market" });
  const quotes = useQuotes((s) => s.quotes);
  const loading = useQuotes((s) => s.loading);
  const error = useQuotes((s) => s.error);
  const setSymbol = useDesk((s) => s.setSymbol);
  const [shown, setShown] = useState(40);
  const [tab, setTab] = useState<"board" | "analysis">("board");

  const filtered = useMemo(() => {
    const needle = search.q.trim().toLowerCase();
    const next = quotes.filter((row) => {
      const match = !needle || row.symbol.toLowerCase().includes(needle) || row.name.toLowerCase().includes(needle);
      const side = search.side === "all" || (search.side === "up" ? row.change24h > 0 : row.change24h < 0);
      return match && side;
    });
    const dir = search.sort === "name" ? 1 : search.sort === "rank" ? 1 : -1;
    next.sort((a, b) => {
      if (search.sort === "name") return a.symbol.localeCompare(b.symbol) * dir;
      if (search.sort === "price") return (a.price - b.price) * dir;
      if (search.sort === "change") return (a.change24h - b.change24h) * dir;
      return (a.rank - b.rank) * dir;
    });
    return next;
  }, [quotes, search.q, search.side, search.sort]);

  const rows = search.q ? filtered.slice(0, 80) : filtered.slice(0, shown);

  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">Thị trường</p>
      <div className="mt-3 flex gap-1 overflow-x-auto" role="tablist" aria-label="Thị trường">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "board"}
          className={tab === "board" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"}
          onClick={() => setTab("board")}
        >
          Bảng giá
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "analysis"}
          className={tab === "analysis" ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"}
          onClick={() => setTab("analysis")}
        >
          Phân tích
        </button>
      </div>
      {tab === "analysis" ? (
        <iframe title="Phân tích" src={ANALYSIS} className="mt-4 h-[calc(100dvh-10rem)] w-full rounded-xl border border-border bg-bg" />
      ) : (
      <>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Bảng giá</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        {quotes.length ? `${quotes.length} đồng theo vốn hóa.` : "Đang chờ bảng giá công khai."} Giá làm mới khoảng mỗi phút. Bấm một dòng để xem chi tiết.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={search.q}
          onChange={(event) => {
            setShown(40);
            void navigate({ search: { ...search, q: event.target.value }, replace: true });
          }}
          placeholder="Lọc mã hoặc tên"
          className="h-11 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <select
          value={search.sort}
          onChange={(event) => void navigate({ search: { ...search, sort: event.target.value as SortKey }, replace: true })}
          aria-label="Sắp xếp"
          className="h-11 rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option value="rank">Vốn hóa</option>
          <option value="change">Biến động 24 giờ</option>
          <option value="price">Giá</option>
          <option value="name">Tên</option>
        </select>
        <select
          value={search.side}
          onChange={(event) => void navigate({ search: { ...search, side: event.target.value as Side }, replace: true })}
          aria-label="Lọc biến động"
          className="h-11 rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option value="all">Tất cả</option>
          <option value="up">Tăng 24 giờ</option>
          <option value="down">Giảm 24 giờ</option>
        </select>
      </div>
      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs text-subtle">
              <tr className="border-b border-border">
                <th className="px-3 py-3 font-medium">#</th>
                <th className="px-3 py-3 font-medium">Đồng</th>
                <th className="px-3 py-3 text-right font-medium">Giá</th>
                <th className="px-3 py-3 text-right font-medium">24h</th>
                <th className="px-3 py-3 text-right font-medium">Vốn hóa</th>
                <th className="hidden px-3 py-3 text-right font-medium md:table-cell">Khối lượng</th>
              </tr>
            </thead>
            <tbody>
              {loading && quotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-sm text-muted">
                    Đang lấy bảng giá…
                  </td>
                </tr>
              ) : null}
              {!loading && filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-sm text-muted">
                    {error || "Không có đồng khớp bộ lọc."}
                  </td>
                </tr>
              ) : null}
              {rows.map((row) => {
                const paint = tone(row.change24h);
                return (
                  <tr
                    key={row.symbol}
                    className="cursor-pointer border-b border-border last:border-0 hover:bg-surface-2"
                    onClick={() => {
                      setSymbol(row.symbol);
                      void navigate({ to: "/coin", search: { s: row.symbol } });
                    }}
                  >
                    <td className="px-3 py-3 text-subtle">{row.rank}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{row.symbol}</div>
                      <div className="text-xs text-subtle">{row.name}</div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">{px(row.price)}</td>
                    <td className={`px-3 py-3 text-right font-mono tabular-nums ${paint === "up" ? "text-up" : paint === "down" ? "text-down" : "text-muted"}`}>
                      {pct(row.change24h)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-muted">{compactUsd(row.marketCap)}</td>
                    <td className="hidden px-3 py-3 text-right font-mono text-muted md:table-cell">{compactUsd(row.volume)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {!search.q && shown < filtered.length ? (
        <button type="button" className="mt-3 h-11 rounded-md border border-border px-4 text-sm hover:bg-surface-2" onClick={() => setShown((n) => n + 40)}>
          Xem thêm
        </button>
      ) : null}
      </>
      )}
    </div>
  );
}
