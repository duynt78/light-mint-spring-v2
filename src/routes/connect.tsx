import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { shortAddr } from "@/lib/format";
import {
  CATEGORIES,
  SITES,
  connectSite,
  detectInstalled,
  explain,
  hasPhoneLink,
  isPhone,
  openUrl,
  pendingWalletId,
  watchProviders,
  type Category,
  type SavedLink,
  type Site,
} from "@/lib/wallets";

export const Route = createFileRoute("/connect")({ component: ConnectPage });

const STORE = "honamduy-wallets";

function loadLinks(): SavedLink[] {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? (JSON.parse(raw) as SavedLink[]) : [];
  } catch {
    return [];
  }
}

function ConnectPage() {
  const [tab, setTab] = useState<Category | "all">("all");
  const [q, setQ] = useState("");
  const [scanned, setScanned] = useState(false);
  const [installed, setInstalled] = useState<Record<string, boolean>>({});
  const [links, setLinks] = useState<SavedLink[]>([]);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<Record<string, string>>({});

  const [phone, setPhone] = useState(false);

  useEffect(() => {
    setLinks(loadLinks());
    setPhone(isPhone());
    const scan = () => {
      const next: Record<string, boolean> = {};
      for (const site of SITES) {
        if (site.kind !== "web") next[site.id] = detectInstalled(site.id);
      }
      setInstalled(next);
      setScanned(true);
    };
    const stop = watchProviders(scan);
    scan();
    const late = window.setTimeout(scan, 1200);
    return () => {
      stop();
      window.clearTimeout(late);
    };
  }, []);

  function save(next: SavedLink[]) {
    setLinks(next);
    localStorage.setItem(STORE, JSON.stringify(next));
  }

  async function connect(site: Site) {
    setBusy(site.id);
    setNote((n) => ({ ...n, [site.id]: "" }));
    try {
      const link = await connectSite(site.id);
      if (link === "opened") {
        setNote((n) => ({ ...n, [site.id]: "Đang mở ứng dụng ví trên máy. Trong ví, cho phép xem địa chỉ. Nếu chưa hiện hộp phép, bấm Kết nối thêm một lần." }));
        return;
      }
      const prev = loadLinks();
      save([link, ...prev.filter((l) => l.siteId !== site.id)]);
      const url = new URL(window.location.href);
      url.searchParams.delete("vi");
      url.hash = "";
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      setNote((n) => ({ ...n, [site.id]: `Đã nối ${shortAddr(link.address)} trên ${link.network}.` }));
    } catch (err) {
      setNote((n) => ({ ...n, [site.id]: explain(err) }));
    } finally {
      setBusy("");
    }
  }

  function disconnect(siteId: string) {
    save(loadLinks().filter((l) => l.siteId !== siteId));
  }

  const connectRef = useRef(connect);
  connectRef.current = connect;

  useEffect(() => {
    const id = pendingWalletId();
    const site = SITES.find((item) => item.id === id && item.kind !== "web");
    if (!site) return;
    let n = 0;
    let timer = 0;
    const tick = () => {
      n += 1;
      if (detectInstalled(site.id)) {
        void connectRef.current(site);
        return;
      }
      if (n < 8) timer = window.setTimeout(tick, 400);
    };
    timer = window.setTimeout(tick, 400);
    return () => window.clearTimeout(timer);
  }, []);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return SITES.filter((site) => {
      if (tab !== "all" && site.category !== tab) return false;
      if (!needle) return true;
      return site.name.toLowerCase().includes(needle) || site.blurb.toLowerCase().includes(needle);
    });
  }, [q, tab]);

  const groups = tab === "all" ? CATEGORIES.filter((c) => c.id !== "all") : CATEGORIES.filter((c) => c.id === tab);

  return (
    <div>
      <p className="text-xs text-subtle">36 trang tham khảo</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Kết nối ví web3</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Ví trên điện thoại mở thẳng ứng dụng đã cài, rồi hỏi quyền xem địa chỉ. Trên máy tính, tiện ích trình duyệt nối tại chỗ. DEX và các trang khác mở tab mới — ký ở trang đó, không ký ở Honamduy.
      </p>
      <p className="mt-3 max-w-2xl rounded-xl border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-muted">
        Không nhập cụm từ khôi phục hay khóa riêng. Chỉ xin địa chỉ công khai.
      </p>
      {links.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-2">
          {links.map((link) => {
            const site = SITES.find((s) => s.id === link.siteId);
            return (
              <li key={link.siteId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-3">
                <div>
                  <div className="text-sm font-medium">{site?.name ?? link.siteId}</div>
                  <div className="font-mono text-xs text-muted">
                    {shortAddr(link.address)} · {link.network}
                  </div>
                </div>
                <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => disconnect(link.siteId)}>
                  Ngắt
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-subtle">Chưa có ví nào được phép trên tab này.</p>
      )}
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm ví hoặc trang"
        className="mt-5 h-11 w-full rounded-sm border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="mt-3 flex gap-1 overflow-x-auto" role="tablist" aria-label="Nhóm kết nối">
        {CATEGORIES.map((cat) => {
          const count = cat.id === "all" ? SITES.length : SITES.filter((s) => s.category === cat.id).length;
          const on = tab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={on}
              className={
                on
                  ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg"
                  : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted hover:text-fg"
              }
              onClick={() => setTab(cat.id)}
            >
              {cat.label} {count}
            </button>
          );
        })}
      </div>
      {groups.map((group) => {
        const items = visible.filter((site) => site.category === group.id);
        if (items.length === 0) return null;
        return (
          <section key={group.id} className="mt-6">
            <h2 className="text-sm font-medium">{group.label}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((site) => (
                <SiteCard
                  key={site.id}
                  site={site}
                  scanned={scanned}
                  installed={!!installed[site.id]}
                  phone={phone}
                  onPhone={phone && hasPhoneLink(site.id)}
                  link={links.find((l) => l.siteId === site.id)}
                  busy={busy === site.id}
                  note={note[site.id] ?? ""}
                  href={openUrl(site, links)}
                  onConnect={() => void connect(site)}
                  onDisconnect={() => disconnect(site.id)}
                />
              ))}
            </div>
          </section>
        );
      })}
      {visible.length === 0 ? <p className="mt-6 text-sm text-muted">Không thấy trang khớp tìm kiếm.</p> : null}
    </div>
  );
}

function SiteCard({
  site,
  scanned,
  installed,
  phone,
  onPhone,
  link,
  busy,
  note,
  href,
  onConnect,
  onDisconnect,
}: {
  site: Site;
  scanned: boolean;
  installed: boolean;
  phone: boolean;
  onPhone: boolean;
  link?: SavedLink;
  busy: boolean;
  note: string;
  href: string;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  const cat = CATEGORIES.find((c) => c.id === site.category)?.label ?? site.category;
  const status = link
    ? "Đã kết nối"
    : site.kind === "web"
      ? "Mở trang chính thức"
      : !scanned
        ? "Đang kiểm tra trình duyệt…"
        : installed
          ? "Thấy trên trình duyệt"
          : phone && onPhone
            ? "Mở ứng dụng đã cài"
            : phone
              ? "Mở trong trình duyệt của ví"
              : "Chưa thấy trong trình duyệt này";
  return (
    <article className="flex flex-col rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-sm bg-surface-2 text-xs font-semibold">
          {site.name.slice(0, 2).toUpperCase()}
        </div>
        <span className="text-xs text-subtle">{cat}</span>
      </div>
      <h3 className="mt-3 text-base font-semibold">{site.name}</h3>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{site.blurb}</p>
      <p className={`mt-3 text-xs ${link ? "text-up" : "text-subtle"}`}>{status}</p>
      {link ? <p className="mt-1 font-mono text-xs text-muted">{shortAddr(link.address)}</p> : null}
      {note ? <p className="mt-2 text-xs leading-relaxed text-fg">{note}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {site.kind !== "web" && !link ? (
          <button
            type="button"
            disabled={busy}
            className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-40"
            onClick={onConnect}
          >
            {busy ? "Đang hỏi ví…" : installed ? "Kết nối" : phone && onPhone ? "Mở ví" : "Kết nối"}
          </button>
        ) : null}
        {link ? (
          <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={onDisconnect}>
            Ngắt
          </button>
        ) : null}
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center rounded-sm border border-border px-4 text-sm hover:bg-surface-2"
        >
          {site.kind === "web" ? "Mở trang" : "Trang cài"}
        </a>
      </div>
    </article>
  );
}
