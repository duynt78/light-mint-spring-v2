import { FormEvent, KeyboardEvent, useEffect, useState } from "react";
import { askDubase } from "@/lib/dubase-api";
import { matchNiches, type DubaseDb } from "@/lib/dubase";

const SETUP = "honamduy-dubase-chat";
const EXAMPLES = [
  "Ngách nào đang lên trong tháng 10?",
  "Ngách nào có ghi chú về độ cạnh tranh?",
  "Đánh giá nào thấp trong bảng?",
];

type Match = { id: string; name: string; content: string; distance: number };
type Turn = { id: string; role: "user" | "assistant"; content: string; matches: Match[]; via: string };

function chatEndpoint(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:") return null;
    return `${url.origin}/functions/v1/dubase-chat`;
  } catch {
    return null;
  }
}

function distanceLabel(value: number): string {
  return Number.isFinite(value) ? value.toFixed(3) : "—";
}

export function DubaseChat({ db }: { db: DubaseDb }) {
  const [projectUrl, setProjectUrl] = useState("");
  const [anonKey, setAnonKey] = useState("");
  const [setupOpen, setSetupOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SETUP) || "") as { url?: string; anon?: string };
      const url = typeof saved.url === "string" ? saved.url : "";
      const anon = typeof saved.anon === "string" ? saved.anon : "";
      setProjectUrl(url);
      setAnonKey(anon);
      if (chatEndpoint(url) && anon.trim()) setSetupOpen(false);
    } catch {
      /* chưa có cấu hình */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SETUP, JSON.stringify({ url: projectUrl.trim(), anon: anonKey.trim() }));
  }, [projectUrl, anonKey, ready]);

  const remote = chatEndpoint(projectUrl);
  const key = anonKey.trim();
  const linked = Boolean(remote && key);
  const status = !projectUrl.trim()
    ? "Chưa nối dubase-chat. Khóa anon chỉ lưu trên máy này. Không dán service role."
    : !remote
      ? "URL phải bắt đầu bằng https, ví dụ https://xxxx.supabase.co."
      : !key
        ? "Đã có URL. Còn thiếu khóa anon."
        : `Đang gọi ${new URL(remote).origin} /functions/v1/dubase-chat.`;

  async function send(text: string) {
    const content = text.trim().slice(0, 2000);
    if (!content || busy) return;
    const userTurn: Turn = { id: crypto.randomUUID(), role: "user", content, matches: [], via: "" };
    const history = [...turns, userTurn].slice(-8);
    setTurns(history);
    setDraft("");
    setNote("");
    setBusy(true);
    try {
      if (linked && remote) {
        const res = await fetch(remote, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            apikey: key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ messages: history.map((item) => ({ role: item.role, content: item.content })) }),
        });
        const body = (await res.json()) as {
          answer?: string;
          error?: string;
          matches?: { niche_id?: string; name?: string; content?: string; distance?: number }[];
        };
        if (!res.ok) throw new Error(body.error || `dubase-chat trả ${res.status}`);
        const matches = (body.matches ?? []).slice(0, 5).map((item) => ({
          id: String(item.niche_id ?? crypto.randomUUID()),
          name: String(item.name || "Ngách"),
          content: String(item.content ?? "").slice(0, 500),
          distance: Number(item.distance ?? NaN),
        }));
        setTurns((current) => [
          ...current,
          { id: crypto.randomUUID(), role: "assistant", content: body.answer || "Hàm không viết câu trả lời.", matches, via: "dubase-chat" },
        ]);
        return;
      }
      const rows = matchNiches(db, content, 5);
      if (rows.length === 0) throw new Error("Chưa có ngách trên máy này. Thêm ở mục Dữ liệu, hoặc điền URL và khóa anon để gọi dubase-chat.");
      const result = await askDubase({ data: { question: content, rows } });
      setTurns((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.answer,
          matches: rows.map((row) => ({ id: row.nicheId, name: row.name, content: row.content.slice(0, 500), distance: row.distance })),
          via: "bảng trên máy",
        },
      ]);
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không hỏi được.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  }

  return (
    <section className="grid gap-4">
      <div className="rounded-xl border border-border bg-surface p-4">
        <p className="text-xs font-medium tracking-wide text-subtle uppercase">Dubase</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">Hỏi ngách</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Đặt câu hỏi bằng tiếng Việt. Trang gửi hội thoại tới hàm dubase-chat. Hàm tìm ngách gần nhất rồi trả lời từ đúng các dòng đó.
        </p>
      </div>

      <ol className="grid gap-2 text-sm">
        <li className="rounded-lg border border-border px-3 py-3"><span className="font-medium">1. Có dữ liệu.</span> <span className="text-muted">Nhập ngách ở mục Dữ liệu, hoặc chạy file SQL trên Supabase của bạn.</span></li>
        <li className="rounded-lg border border-border px-3 py-3"><span className="font-medium">2. Có hàm.</span> <span className="text-muted">Triển khai dubase-chat. Điền URL dự án và khóa anon nếu muốn gọi hàm đó.</span></li>
        <li className="rounded-lg border border-border px-3 py-3"><span className="font-medium">3. Hỏi.</span> <span className="text-muted">Trang chỉ hiện câu trả lời và các ngách hàm tìm được. Không điền số khi bảng trống.</span></li>
      </ol>

      <div className="rounded-xl border border-border p-3">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">Nối dubase-chat</p>
          <button type="button" className="ml-auto h-11 rounded-lg px-3 text-sm text-muted" onClick={() => setSetupOpen((open) => !open)}>
            {setupOpen ? "Ẩn" : "Đổi"}
          </button>
        </div>
        {setupOpen ? (
          <div className="mt-2 grid gap-2">
            <label className="grid gap-1 text-sm">
              URL dự án
              <input value={projectUrl} onChange={(event) => setProjectUrl(event.target.value)} placeholder="https://xxxx.supabase.co" autoComplete="off" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
            </label>
            <label className="grid gap-1 text-sm">
              Khóa anon
              <input value={anonKey} onChange={(event) => setAnonKey(event.target.value)} type="password" autoComplete="off" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
            </label>
          </div>
        ) : null}
        <p className="mt-2 text-xs leading-relaxed text-subtle">{status}</p>
      </div>

      {turns.length === 0 ? (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((item) => (
            <button key={item} type="button" disabled={busy} className="min-h-11 rounded-lg border border-border px-3 py-2 text-left text-sm" onClick={() => void send(item)}>
              {item}
            </button>
          ))}
        </div>
      ) : (
        <div className="grid gap-2">
          {turns.map((turn) => (
            <article key={turn.id} className={turn.role === "user" ? "rounded-xl border border-border px-3 py-3 text-sm" : "rounded-xl border border-border bg-surface px-3 py-3 text-sm"}>
              <p className="text-xs text-subtle">{turn.role === "user" ? "Bạn" : `Dubase${turn.via ? ` · ${turn.via}` : ""}`}</p>
              <p className="mt-1 leading-relaxed whitespace-pre-wrap">{turn.content}</p>
              {turn.matches.length > 0 ? (
                <ul className="mt-3 grid gap-2">
                  {turn.matches.map((item) => (
                    <li key={item.id} className="rounded-lg border border-border bg-bg px-3 py-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-medium">{item.name}</span>
                        <span className="shrink-0 text-xs text-subtle">khoảng cách {distanceLabel(item.distance)}</span>
                      </div>
                      {item.content ? <p className="mt-1 leading-relaxed text-muted">{item.content}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="grid gap-2">
        <label className="grid gap-1 text-sm">
          Câu hỏi
          <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} rows={3} maxLength={2000} placeholder="Hỏi một ngách trong bảng của bạn" className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy || !draft.trim()} className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg disabled:opacity-50">
            {busy ? "Đang hỏi" : "Hỏi"}
          </button>
          {turns.length > 0 ? (
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => { setTurns([]); setNote(""); }}>
              Xóa hội thoại
            </button>
          ) : null}
        </div>
        <p className="text-xs text-subtle">Enter để gửi. Shift+Enter để xuống dòng.</p>
      </form>
      {note ? <p className="text-sm text-down">{note}</p> : null}
    </section>
  );
}
