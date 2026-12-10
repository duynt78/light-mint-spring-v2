import { createFileRoute, Link } from "@tanstack/react-router";
import { CryptoChart } from "@/components/market-chart";
import { useDesk } from "@/lib/desk";

export const Route = createFileRoute("/coin")({
  validateSearch: (search: Record<string, unknown>) => ({
    s: typeof search.s === "string" ? search.s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) : "BTC",
  }),
  component: CoinPage,
});

function CoinPage() {
  const { s } = Route.useSearch();
  const setSymbol = useDesk((state) => state.setSymbol);

  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">Chi tiết tài sản</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{s}/USDT</h1>
      <div className="mt-4">
        <CryptoChart symbol={s} paper />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/lab" className="inline-flex h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg" onClick={() => setSymbol(s)}>
          Mở trong phòng lab
        </Link>
        <Link to="/market" search={{ q: s, sort: "rank", side: "all" }} className="inline-flex h-11 items-center rounded-md border border-border px-4 text-sm">
          Về bảng giá
        </Link>
      </div>
    </div>
  );
}
