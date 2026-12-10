import { useEffect, useState } from "react";
import { createMnemonic, isStudyPhrase } from "@/lib/bip39";

type Saved = { id: string; at: number; length: 12 | 24; phrase: string };
const STORE = "honamduy-study-phrases";

function loadSaved(): Saved[] {
  try {
    const raw = localStorage.getItem(STORE);
    const parsed = raw ? (JSON.parse(raw) as Saved[]) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && (item.length === 12 || item.length === 24) && isStudyPhrase(item.phrase, item.length));
  } catch {
    return [];
  }
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function StudyMnemonic() {
  const [count, setCount] = useState<12 | 24>(12);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]);

  useEffect(() => setSaved(loadSaved()), []);

  function persist(next: Saved[]) {
    setSaved(next);
    localStorage.setItem(STORE, JSON.stringify(next));
  }

  async function create() {
    setBusy(true);
    try {
      const next = await createMnemonic(count);
      setPhrase(next);
      const item: Saved = { id: crypto.randomUUID(), at: Date.now(), length: count, phrase: next };
      persist([item, ...loadSaved()].slice(0, 30));
    } finally {
      setBusy(false);
    }
  }

  async function copy(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopied(id);
  }

  const dozen = saved.filter((item) => item.length === 12);
  const twoDozen = saved.filter((item) => item.length === 24);

  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight">Tạo ví bí mật</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Tạo cụm 12 hoặc 24 từ BIP39 ngẫu nhiên trên máy này, rồi sao chép hoặc lưu file. Không có ô nhập bộ từ có sẵn, nên không ai khác biết cụm bạn vừa tạo.
      </p>
      <div className="mt-4 flex gap-1">
        {[12, 24].map((n) => (
          <button
            key={n}
            type="button"
            className={count === n ? "h-11 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 rounded-sm px-3 text-sm text-muted"}
            onClick={() => setCount(n as 12 | 24)}
          >
            {n} chữ
          </button>
        ))}
      </div>
      <button type="button" className="mt-4 h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-40" disabled={busy} onClick={() => void create()}>
        {busy ? "Đang tạo…" : `Tạo ${count} chữ`}
      </button>
      {phrase ? (
        <div className="mt-4 max-w-xl rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-up">Đã tạo — checksum khớp</p>
          <textarea readOnly rows={count === 24 ? 6 : 4} value={phrase} className="mt-2 w-full rounded-sm border border-border bg-bg px-3 py-3 font-mono text-sm" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => void copy("current", phrase)}>
              {copied === "current" ? "Đã sao chép" : "Sao chép"}
            </button>
            <button
              type="button"
              className="h-11 rounded-sm border border-border px-4 text-sm"
              onClick={() => download(`cum-${count}-chu.txt`, `${count} chữ\n${new Date().toLocaleString("vi-VN")}\n\n${phrase}\n`)}
            >
              Lưu file
            </button>
          </div>
        </div>
      ) : null}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium">Cụm đã tạo trên máy này</h3>
          <p className="text-xs text-subtle">
            {dozen.length} cụm 12 chữ · {twoDozen.length} cụm 24 chữ
          </p>
        </div>
        {saved.length > 0 ? (
          <button type="button" className="h-11 rounded-sm px-3 text-sm text-muted" onClick={() => persist([])}>
            Xóa hết
          </button>
        ) : null}
      </div>
      {saved.length === 0 ? <p className="mt-3 text-sm text-muted">Chưa có cụm nào. Bấm tạo để sinh cụm mới.</p> : null}
      <ul className="mt-3 grid gap-3">
        {saved.map((item) => (
          <li key={item.id} className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-subtle">
              {item.length} chữ · {new Date(item.at).toLocaleString("vi-VN", { hour12: false })}
            </p>
            <p className="mt-2 break-words font-mono text-sm leading-relaxed">{item.phrase}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="h-11 rounded-sm border border-border px-3 text-sm" onClick={() => void copy(item.id, item.phrase)}>
                {copied === item.id ? "Đã sao chép" : "Sao chép"}
              </button>
              <button
                type="button"
                className="h-11 rounded-sm border border-border px-3 text-sm"
                onClick={() => download(`cum-${item.length}-${item.id.slice(0, 6)}.txt`, `${item.length} chữ\n${new Date(item.at).toLocaleString("vi-VN")}\n\n${item.phrase}\n`)}
              >
                Lưu file
              </button>
              <button type="button" className="h-11 rounded-sm px-3 text-sm text-muted" onClick={() => persist(saved.filter((row) => row.id !== item.id))}>
                Xóa
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-2xl text-xs leading-relaxed text-subtle">
        Chỉ để học. Cụm khớp checksum thì ví chuẩn nhận được, không có nghĩa đang có tiền. Đừng gửi tiền vào cụm tạo ở đây. Cụm nằm trong trình duyệt này cho đến khi bạn xóa.
      </p>
    </div>
  );
}
