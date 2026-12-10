import { useState } from "react";
import { publishDrop } from "@/lib/drop-api";

type Incoming = { path: string; file: File };
type Live = { id: string; path: string; files: string[] };

const ACCEPT = ".html,.htm,.css,.js,.mjs,.txt,.json,.svg,.png,.jpg,.jpeg,.gif,.webp,.ico,.woff,.woff2";

function readEntry(entry: FileSystemEntry): Promise<Incoming[]> {
  if (entry.isFile) {
    return new Promise((resolve, reject) => {
      (entry as FileSystemFileEntry).file((file) => {
        const path = entry.fullPath.replace(/^\/+/, "") || file.name;
        resolve([{ path, file }]);
      }, reject);
    });
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  return new Promise((resolve, reject) => {
    const all: FileSystemEntry[] = [];
    const take = () => {
      reader.readEntries(async (batch) => {
        if (batch.length === 0) {
          try {
            const nested = await Promise.all(all.map((item) => readEntry(item)));
            resolve(nested.flat());
          } catch (error) {
            reject(error);
          }
          return;
        }
        all.push(...batch);
        take();
      }, reject);
    };
    take();
  });
}

async function fromList(list: FileList | File[]): Promise<Incoming[]> {
  return Array.from(list).map((file) => ({ path: file.webkitRelativePath || file.name, file }));
}

function toBase64(file: File): Promise<string> {
  return file.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    let text = "";
    for (let i = 0; i < bytes.length; i += 4096) {
      text += String.fromCharCode(...bytes.subarray(i, i + 4096));
    }
    return btoa(text);
  });
}

export function StudyDeploy() {
  const [items, setItems] = useState<Incoming[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [live, setLive] = useState<Live | null>(null);

  async function take(next: Incoming[]) {
    const html = next.some((item) => /\.html?$/i.test(item.path));
    if (!html) {
      setNote("Cần ít nhất một file HTML.");
      return;
    }
    setItems(next.slice(0, 12));
    setLive(null);
    setNote(next.length > 12 ? "Chỉ giữ 12 file đầu." : "");
  }

  async function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setOver(false);
    const entries = [...event.dataTransfer.items].map((item) => item.webkitGetAsEntry?.()).filter((item): item is FileSystemEntry => Boolean(item));
    if (entries.length) {
      const nested = await Promise.all(entries.map((entry) => readEntry(entry)));
      await take(nested.flat());
      return;
    }
    await take(await fromList(event.dataTransfer.files));
  }

  async function publish() {
    setBusy(true);
    setNote("");
    try {
      const files = [];
      for (const item of items) files.push({ path: item.path, base64: await toBase64(item.file) });
      const saved = await publishDrop({ data: { files } });
      setLive(saved);
      setNote("Trang đã chạy. Mở địa chỉ bên dưới.");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không đăng được trang.");
    } finally {
      setBusy(false);
    }
  }

  const href = live ? `${window.location.origin}${live.path}` : "";

  return (
    <div className="grid max-w-3xl gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Deploy</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Kéo thả một file HTML, hoặc cả thư mục có HTML, CSS và ảnh. App tạo ngay một địa chỉ web, cùng cách dùng với Netlify Drop. Không cần tài khoản. Trang chạy trên web của app này. Script của trang bị cô lập, không đọc dữ liệu đã lưu trong app.</p>
      </div>
      <div
        className={over ? "grid min-h-44 place-items-center rounded-2xl border-2 border-dashed border-fg bg-surface px-4 py-8 text-center" : "grid min-h-44 place-items-center rounded-2xl border-2 border-dashed border-border px-4 py-8 text-center"}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => void onDrop(event)}
      >
        <div className="grid gap-3">
          <p className="font-medium">Thả file HTML vào đây</p>
          <p className="text-sm text-muted">Một file, hoặc một thư mục. Tối đa 12 file, mỗi file 400 KB.</p>
          <div className="flex flex-wrap justify-center gap-2">
            <label className="flex h-11 cursor-pointer items-center rounded-lg bg-fg px-3 text-sm font-medium text-bg">
              Chọn file
              <input type="file" accept={ACCEPT} multiple className="sr-only" onChange={(event) => { if (event.target.files) void fromList(event.target.files).then(take); event.target.value = ""; }} />
            </label>
            <label className="flex h-11 cursor-pointer items-center rounded-lg border border-border px-3 text-sm">
              Chọn thư mục
              <input type="file" accept={ACCEPT} multiple className="sr-only" {...{ webkitdirectory: "", directory: "" }} onChange={(event) => { if (event.target.files) void fromList(event.target.files).then(take); event.target.value = ""; }} />
            </label>
          </div>
        </div>
      </div>
      {items.length > 0 ? (
        <div className="grid gap-3">
          <ul className="grid gap-1 text-sm">
            {items.map((item) => (
              <li key={item.path} className="truncate text-muted">{item.path}</li>
            ))}
          </ul>
          <button type="button" disabled={busy} className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg disabled:opacity-50" onClick={() => void publish()}>{busy ? "Đang đăng" : "Đăng trang"}</button>
        </div>
      ) : null}
      {live ? (
        <div className="grid gap-3">
          <a className="break-all text-sm underline" href={live.path} target="_blank" rel="noreferrer">{href}</a>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void navigator.clipboard.writeText(href).then(() => setNote("Đã sao chép địa chỉ."), () => setNote("Trình duyệt không cho sao chép."))}>Sao chép</button>
            <a className="flex h-11 items-center rounded-lg border border-border px-3 text-sm" href={live.path} target="_blank" rel="noreferrer">Mở trang</a>
          </div>
          <iframe title="Trang vừa đăng" src={live.path} className="h-[70vh] w-full rounded-xl border border-border bg-bg" />
        </div>
      ) : null}
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}
