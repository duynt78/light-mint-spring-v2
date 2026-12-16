import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Archive,
  Bitcoin,
  BookOpen,
  Boxes,
  Briefcase,
  Building2,
  Clapperboard,
  Coins,
  Dices,
  ExternalLink,
  FileAudio,
  Files,
  Flag,
  FlaskConical,
  Flower2,
  Gamepad2,
  Gift,
  Globe,
  House,
  Landmark,
  Layers,
  LayoutGrid,
  LineChart,
  Link2,
  Menu,
  MessageSquare,
  Moon,
  Music,
  Newspaper,
  PenLine,
  Search,
  Share2,
  Sparkles,
  Sun,
  WandSparkles,
  X,
} from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Tape } from "@/components/tape";
import { useDesk } from "@/lib/desk";
import { usd } from "@/lib/format";
import { getMarkets } from "@/lib/market-api";
import { startBotFloor } from "@/lib/bot-floor";
import { startNewsClock } from "@/lib/news-live";
import { useQuotes } from "@/lib/quotes";

const GROUPS = [
  {
    title: "Tài chính",
    items: [
      { to: "/", label: "Tổng quan", icon: LayoutGrid },
      { to: "/market", label: "Thị trường", icon: LineChart },
      { to: "/news", label: "Tin tức", icon: Newspaper },
      { to: "/stocks", label: "Chứng khoán", icon: Landmark },
      { to: "/estate", label: "Bất động sản", icon: Building2 },
      { to: "/learn", label: "Nghiên cứu", icon: BookOpen },
      { to: "/lab", label: "Phòng lab", icon: FlaskConical },
      { to: "/create", label: "Sáng tạo", icon: Clapperboard },
      { to: "/platform", label: "Nền tảng", icon: Layers },
      { to: "/links", label: "Affiliate Marketing", icon: ExternalLink },
    ],
  },
  {
    title: "Web3",
    items: [
      { to: "/connect", label: "Kết nối ví", icon: Link2 },
      { to: "/san-airdrop", label: "Săn airdrop", icon: Coins },
    ],
  },
  {
    title: "Khám phá",
    items: [
      { to: "/airdrops", label: "Airdrops", icon: Gift },
      { to: "/games", label: "Game", icon: Gamepad2 },
      { to: "/archive", label: "archive", icon: Archive },
      { to: "/satosi", label: "Satosi", icon: Bitcoin },
      { to: "/nation", label: "Nation", icon: Flag },
      { to: "/novel", label: "Viết tiểu thuyết", icon: PenLine },
      { to: "/cong-ty", label: "Quản lí công ty", icon: Briefcase },
      { to: "/tong-hop", label: "Tổng hợp", icon: Boxes },
    ],
  },
  {
    title: "Ngoài tài chính",
    items: [
      { to: "/tuvi", label: "Tử vi", icon: Sparkles },
      { to: "/ketnoi", label: "Trồng cây nhớ người", icon: Share2 },
      { to: "/chua", label: "Đi Chùa", icon: Flower2 },
      { to: "/pick", label: "Chọn số", icon: Dices },
      { to: "/nha-tro", label: "Quản lí nhà trọ", icon: House },
      { to: "/convert", label: "Chuyển đổi file", icon: Files },
      { to: "/toolai", label: "Tool AI", icon: WandSparkles },
      { to: "/dunatu", label: "Dunatu", icon: Globe },
      { to: "/not-nhac", label: "Nốt nhạc", icon: Music },
      { to: "/video-to-mp3", label: "Video to mp3", icon: FileAudio },
    ],
  },
  {
    title: "AI",
    items: [{ to: "/chat", label: "Chat AI", icon: MessageSquare }],
  },
] as const;

const PHONE = [
  { to: "/", label: "Tổng quan", icon: LayoutGrid },
  { to: "/market", label: "Thị trường", icon: LineChart },
  { to: "/lab", label: "Phòng lab", icon: FlaskConical },
  { to: "/create", label: "Sáng tạo", icon: Clapperboard },
  { to: "/platform", label: "Nền tảng", icon: Layers },
  { to: "/links", label: "Affiliate Marketing", icon: ExternalLink },
  { to: "/connect", label: "Web3", icon: Link2 },
  { to: "/chat", label: "AI", icon: MessageSquare },
] as const;

const LAB_PATHS = ["/lab", "/trade", "/bot", "/portfolio"];

function active(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  if (to === "/lab") return LAB_PATHS.includes(pathname);
  if (to === "/market") return pathname === "/market" || pathname === "/coin";
  return pathname === to;
}

export function Shell({ children }: { children: ReactNode }) {
  const markReady = useDesk((s) => s.markReady);
  const cash = useDesk((s) => s.cash);
  const quotes = useQuotes((s) => s.quotes);
  const error = useQuotes((s) => s.error);
  const setQuotes = useQuotes((s) => s.setQuotes);
  const setError = useQuotes((s) => s.setError);
  const [reload, setReload] = useState(0);
  const [dark, setDark] = useState(false);
  const [more, setMore] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const btc = quotes.find((row) => row.symbol === "BTC");

  useEffect(() => {
    void Promise.resolve(useDesk.persist.rehydrate()).then(() => markReady());
  }, [markReady]);

  useEffect(() => {
    startNewsClock();
    startBotFloor();
    const saved = window.localStorage.getItem("honamduy-theme") === "dark";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  useEffect(() => {
    let stop = false;
    const load = () => {
      getMarkets()
        .then((rows) => {
          if (!stop) setQuotes(rows);
        })
        .catch((err: unknown) => {
          if (!stop) setError(err instanceof Error ? err.message : "Không lấy được bảng giá.");
        });
    };
    load();
    const timer = window.setInterval(load, 15_000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [setError, setQuotes, reload]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("honamduy-theme", next ? "dark" : "light");
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setMore(false);
    void navigate({ to: "/market", search: { q: query.trim(), sort: "rank", side: "all" } });
  }

  return (
    <div className="min-h-dvh bg-bg text-fg md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-surface md:flex">
        <Link to="/" className="flex h-16 items-center gap-2 px-4">
          <span className="grid size-9 place-items-center rounded-md bg-fg text-xs font-semibold text-bg">HN</span>
          <span className="text-lg font-semibold tracking-tight">Honamduy</span>
        </Link>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6" aria-label="Điều hướng">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-2 text-[11px] font-medium tracking-wide text-subtle uppercase">{group.title}</p>
              <div className="mt-1 space-y-0.5">
                {group.items.map((item) => {
                  const on = active(pathname, item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      search={item.to === "/market" ? { q: "", sort: "rank", side: "all" } : undefined}
                      className={
                        on
                          ? "flex h-10 items-center gap-2 rounded-md bg-surface-2 px-2 text-sm font-medium text-fg"
                          : "flex h-10 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-surface-2 hover:text-fg"
                      }
                      aria-current={on ? "page" : undefined}
                    >
                      <item.icon className={on ? "size-4 text-mint" : "size-4"} aria-hidden="true" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur-sm">
          <div className="flex h-16 items-center gap-2 px-3 md:px-5">
            <Link to="/" className="flex items-center gap-2 md:hidden">
              <span className="grid size-9 place-items-center rounded-md bg-fg text-xs font-semibold text-bg">HN</span>
            </Link>
            <form onSubmit={onSearch} className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm mã hoặc tên đồng"
                aria-label="Tìm mã hoặc tên đồng"
                className="h-10 w-full rounded-md border border-border bg-surface pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </form>
            <p className="hidden items-center gap-2 text-sm text-muted lg:flex" aria-label="Trạng thái thị trường">
              <span className="size-2 rounded-full bg-mint" aria-hidden="true" />
              {btc ? `BTC ${usd(btc.price)}` : quotes.length ? "Đang có giá" : "Đang lấy giá"}
            </p>
            <Link to="/portfolio" className="hidden h-10 items-center rounded-md border border-border px-3 text-sm sm:inline-flex">
              {usd(cash)}
            </Link>
            <button type="button" className="grid size-10 place-items-center rounded-md border border-border" onClick={toggleTheme} aria-label={dark ? "Bật nền sáng" : "Bật nền tối"}>
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button type="button" className="grid size-10 place-items-center rounded-md border border-border md:hidden" onClick={() => setMore((open) => !open)} aria-label="Mở thêm mục">
              {more ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
          {more ? (
            <nav className="grid gap-4 border-t border-border bg-surface px-3 py-4 md:hidden" aria-label="Mục khác">
              {GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="text-[11px] font-medium tracking-wide text-subtle uppercase">{group.title}</p>
                  <div className="mt-1 grid grid-cols-2 gap-1">
                    {group.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        search={item.to === "/market" ? { q: "", sort: "rank", side: "all" } : undefined}
                        className="flex h-11 items-center gap-2 rounded-md px-2 text-sm"
                        onClick={() => setMore(false)}
                      >
                        <item.icon className="size-4 text-mint" aria-hidden="true" />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          ) : null}
        </header>
        <Tape quotes={quotes} />
        {error ? (
          <div className="flex items-center justify-between gap-3 border-b border-border bg-surface px-3 py-2 text-sm text-down">
            <span>{error}</span>
            <button type="button" className="h-10 shrink-0 rounded-md border border-border px-3 text-fg" onClick={() => setReload((n) => n + 1)}>
              Thử lại
            </button>
          </div>
        ) : null}
        <main className="w-full flex-1 px-3 py-6 pb-24 md:px-5 md:pb-10">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-border bg-bg/95 backdrop-blur-sm md:hidden" aria-label="Điều hướng chính">
        {PHONE.map((item) => {
          const on = active(pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              search={item.to === "/market" ? { q: "", sort: "rank", side: "all" } : undefined}
              className={on ? "flex min-h-16 w-[4.6rem] shrink-0 flex-col items-center justify-center gap-0.5 px-1 text-center text-[10px] font-medium leading-tight text-fg" : "flex min-h-16 w-[4.6rem] shrink-0 flex-col items-center justify-center gap-0.5 px-1 text-center text-[10px] leading-tight text-muted"}
              aria-current={on ? "page" : undefined}
            >
              <item.icon className={on ? "size-5 text-mint" : "size-5"} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
