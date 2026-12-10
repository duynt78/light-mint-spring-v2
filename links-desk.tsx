import { useEffect, useState } from "react";

const STORE = "honamduy-links";

type Profile = { name: string; handle: string; bio: string };
type LinkRow = { id: string; name: string; url: string; code: string; note: string };
type Book = { profile: Profile; links: LinkRow[] };

const SEED: Book = {
  profile: { name: "Affiliate Marketing", handle: "", bio: "Chọn nền tảng bạn muốn đăng ký bên dưới." },
  links: [
    { id: "binance", name: "Binance", url: "", code: "", note: "" },
    { id: "tiktok", name: "TikTok", url: "", code: "", note: "" },
    { id: "mexc", name: "MEXC", url: "", code: "", note: "" },
    { id: "bybit", name: "Bybit", url: "", code: "", note: "" },
    { id: "chatgpt", name: "ChatGPT", url: "", code: "", note: "" },
    { id: "deepseek", name: "DeepSeek", url: "", code: "", note: "" },
    { id: "claude", name: "Claude", url: "", code: "", note: "" },
    { id: "gemini", name: "Gemini", url: "", code: "", note: "" },
    { id: "blank1", name: "", url: "", code: "", note: "" },
    { id: "blank2", name: "", url: "", code: "", note: "" },
    { id: "blank3", name: "", url: "", code: "", note: "" },
  ],
};

function safeUrl(value: string): string {
  const text = value.trim();
  return /^https?:\/\/\S+$/i.test(text) ? text : "";
}

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function loadBook(): Book {
  if (typeof window === "undefined") return SEED;
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "") as Book;
    if (!raw?.profile || !Array.isArray(raw.links)) return SEED;
    return {
      profile: {
        name: clip(raw.profile.name, 80) === "Liên kết" ? "Affiliate Marketing" : clip(raw.profile.name, 80),
        handle: clip(raw.profile.handle, 40),
        bio: clip(raw.profile.bio, 180),
      },
      links: raw.links.slice(0, 24).map((item, index) => ({
        id: clip(item?.id, 24) || `l${index}`,
        name: clip(item?.name, 60),
        url: clip(item?.url, 400),
        code: clip(item?.code, 40),
        note: clip(item?.note, 120),
      })),
    };
  } catch {
    return SEED;
  }
}

export function LinksDesk() {
  const [book, setBook] = useState<Book>(SEED);
  const [draft, setDraft] = useState<Book>(SEED);
  const [editing, setEditing] = useState(false);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const saved = loadBook();
    setBook(saved);
    setDraft(saved);
    setReady(true);
  }, []);

  const live = book.links.filter((item) => safeUrl(item.url));
  const hidden = book.links.length - live.length;

  function patchProfile(key: keyof Profile, value: string) {
    setDraft((current) => ({ ...current, profile: { ...current.profile, [key]: value } }));
  }

  function patchLink(index: number, key: keyof LinkRow, value: string) {
    setDraft((current) => ({
      ...current,
      links: current.links.map((item, at) => (at === index ? { ...item, [key]: value } : item)),
    }));
  }

  function move(index: number, dir: -1 | 1) {
    setDraft((current) => {
      const next = current.links.slice();
      const to = index + dir;
      if (to < 0 || to >= next.length) return current;
      const [row] = next.splice(index, 1);
      next.splice(to, 0, row);
      return { ...current, links: next };
    });
  }

  function save() {
    const bad = draft.links.some((item) => item.url.trim() && !safeUrl(item.url));
    if (bad) {
      setNote("Link phải bắt đầu bằng https://");
      return;
    }
    const next: Book = {
      profile: {
        name: draft.profile.name.trim().slice(0, 80),
        handle: draft.profile.handle.trim().slice(0, 40),
        bio: draft.profile.bio.trim().slice(0, 180),
      },
      links: draft.links.slice(0, 24).map((item) => ({
        id: item.id,
        name: item.name.trim().slice(0, 60),
        url: item.url.trim().slice(0, 400),
        code: item.code.trim().slice(0, 40),
        note: item.note.trim().slice(0, 120),
      })),
    };
    setBook(next);
    setDraft(next);
    localStorage.setItem(STORE, JSON.stringify(next));
    setEditing(false);
    setNote("Đã lưu trên máy này.");
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setNote("Đã sao chép mã.");
    } catch {
      setNote("Trình duyệt không cho sao chép.");
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-lg gap-4">
      {!editing ? (
        <>
          <header className="grid justify-items-center gap-2 py-2 text-center">
            <div className="grid size-16 place-items-center rounded-full bg-fg text-2xl font-semibold text-bg" aria-hidden="true">
              {(book.profile.name || "L").trim().charAt(0).toUpperCase()}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">{book.profile.name || "Affiliate Marketing"}</h1>
            {book.profile.handle ? <p className="text-sm font-medium text-mint">{book.profile.handle}</p> : null}
            {book.profile.bio ? <p className="max-w-[34ch] text-sm text-muted">{book.profile.bio}</p> : null}
          </header>
          {live.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
              Chưa có liên kết nào hiển thị. Bấm Chỉnh sửa để dán link tiếp thị. Dòng chưa có https:// sẽ tự ẩn.
            </p>
          ) : (
            <ul className="grid gap-3">
              {live.map((item) => (
                <li key={item.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                  <a className="flex min-h-16 items-center gap-3 px-3 py-3" href={safeUrl(item.url)} target="_blank" rel="noopener noreferrer sponsored">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-surface-2 text-base font-semibold" aria-hidden="true">
                      {(item.name || "+").trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{item.name || "Liên kết"}</span>
                      {item.note ? <span className="block text-sm text-muted">{item.note}</span> : null}
                    </span>
                    <span className="shrink-0 rounded-full border border-border px-3 py-1 text-sm">Đăng ký</span>
                  </a>
                  {item.code ? (
                    <div className="flex min-h-11 items-center justify-between gap-3 border-t border-dashed border-border px-3 text-sm">
                      <span className="text-muted">Mã giới thiệu: <strong className="text-fg">{item.code}</strong></span>
                      <button type="button" className="h-11 px-2 font-medium" onClick={() => void copyCode(item.code)}>Sao chép</button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {hidden > 0 ? <p className="text-center text-sm text-muted">{hidden} dòng đang ẩn vì chưa có link hợp lệ.</p> : null}
          <p className="mx-auto max-w-[42ch] text-center text-xs leading-relaxed text-subtle">
            Một số liên kết trên là liên kết giới thiệu. Khi bạn đăng ký qua đó, chủ trang có thể nhận hoa hồng mà bạn không mất thêm phí.
          </p>
          <button type="button" className="h-11 justify-self-center rounded-full border border-border px-4 text-sm" onClick={() => { setDraft(book); setEditing(true); setNote(""); }}>
            Chỉnh sửa trang
          </button>
        </>
      ) : (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-semibold tracking-tight">Chỉnh sửa trang</h1>
            <button type="button" className="h-11 rounded-full border border-border px-3 text-sm" onClick={() => { setDraft(book); setEditing(false); setNote(""); }}>Hủy</button>
          </div>
          <section className="grid gap-2 rounded-xl border border-border bg-surface p-3">
            <h2 className="text-sm font-medium">Hồ sơ</h2>
            <Field label="Tên hiển thị" value={draft.profile.name} onChange={(value) => patchProfile("name", value)} />
            <Field label="Mã định danh" value={draft.profile.handle} onChange={(value) => patchProfile("handle", value)} />
            <Field label="Lời giới thiệu" value={draft.profile.bio} onChange={(value) => patchProfile("bio", value)} />
          </section>
          <section className="grid gap-3">
            <div>
              <h2 className="text-sm font-medium">Danh sách liên kết</h2>
              <p className="mt-1 text-sm text-muted">Dán link tiếp thị vào từng dòng. File gốc để trống các đường dẫn này, nên trang không tự điền link. Dòng chưa có https:// không hiện ra ngoài.</p>
            </div>
            {draft.links.map((item, index) => {
              const bad = Boolean(item.url.trim()) && !safeUrl(item.url);
              return (
                <div key={item.id} className="grid gap-2 rounded-xl border border-border p-3">
                  <p className="text-sm font-medium">{item.name || "Dòng trống"} · {bad ? "Link lỗi" : safeUrl(item.url) ? "Đang hiện" : "Đang ẩn"}</p>
                  <Field label="Tên nền tảng" value={item.name} onChange={(value) => patchLink(index, "name", value)} />
                  <Field label="Link tiếp thị" value={item.url} onChange={(value) => patchLink(index, "url", value)} />
                  {bad ? <p className="text-sm text-down">Link phải bắt đầu bằng https://</p> : null}
                  <Field label="Mã giới thiệu, không bắt buộc" value={item.code} onChange={(value) => patchLink(index, "code", value)} />
                  <Field label="Ghi chú ngắn, không bắt buộc" value={item.note} onChange={(value) => patchLink(index, "note", value)} />
                  <div className="flex gap-2">
                    <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" disabled={index === 0} onClick={() => move(index, -1)}>Lên</button>
                    <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" disabled={index === draft.links.length - 1} onClick={() => move(index, 1)}>Xuống</button>
                    <button type="button" className="ml-auto h-11 px-2 text-sm text-down" onClick={() => setDraft((current) => ({ ...current, links: current.links.filter((_, at) => at !== index) }))}>Xóa dòng</button>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              className="h-11 rounded-lg border border-dashed border-border text-sm"
              onClick={() => setDraft((current) => ({ ...current, links: [...current.links, { id: crypto.randomUUID(), name: "", url: "", code: "", note: "" }].slice(0, 24) }))}
            >
              Thêm dòng mới
            </button>
          </section>
          <button type="button" className="h-11 rounded-lg bg-fg text-sm font-medium text-bg" onClick={save}>Lưu</button>
        </div>
      )}
      {ready && note ? <p className="text-center text-sm text-muted">{note}</p> : null}
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} autoComplete="off" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
    </label>
  );
}
