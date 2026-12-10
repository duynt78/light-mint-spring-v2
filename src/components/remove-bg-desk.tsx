import { useEffect, useRef, useState } from "react";
import { blobBytes, canvasFromFile, fileSlug, loadCutter, paintResult, saveBlob, squareWhite, stamp, zipStore, type Backdrop } from "@/lib/remove-bg";

const SOURCE = "https://yangopen.com/vi/tools/remove-background/";
const MAX_FILES = 10;
const MAX_BYTES = 25 * 1024 * 1024;

type Shot = {
  id: string;
  name: string;
  source: HTMLCanvasElement;
  mask: Uint8ClampedArray | null;
  status: "wait" | "run" | "done" | "error";
  error?: string;
};

async function pngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Không xuất được PNG.");
  return blob;
}

async function jpgBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("Không xuất được JPG.");
  return blob;
}

export function RemoveBgDesk() {
  const [shots, setShots] = useState<Shot[]>([]);
  const [pick, setPick] = useState(0);
  const [mode, setMode] = useState<Backdrop>("clear");
  const [color, setColor] = useState("#ffffff");
  const [brush, setBrush] = useState<"restore" | "erase">("erase");
  const [radius, setRadius] = useState(28);
  const [split, setSplit] = useState(56);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const topRef = useRef<HTMLCanvasElement>(null);
  const maskRef = useRef<Uint8ClampedArray | null>(null);
  const undoRef = useRef<Uint8ClampedArray[]>([]);
  const drawing = useRef(false);
  const shot = shots[pick];

  const undoFn = useRef<() => void>(() => {});

  function redraw(current = shot, nextMask = maskRef.current) {
    const base = baseRef.current;
    const top = topRef.current;
    if (!current || !base || !top) return;
    base.width = current.source.width;
    base.height = current.source.height;
    base.getContext("2d")?.drawImage(current.source, 0, 0);
    if (nextMask) paintResult(top, current.source, nextMask, mode, color);
    else {
      top.width = current.source.width;
      top.height = current.source.height;
      top.getContext("2d")?.drawImage(current.source, 0, 0);
    }
  }

  useEffect(() => {
    maskRef.current = shot?.mask ? new Uint8ClampedArray(shot.mask) : null;
    undoRef.current = [];
    redraw();
  }, [shot?.id, mode, color]);

  useEffect(() => {
    if (!shot?.mask || maskRef.current) return;
    maskRef.current = new Uint8ClampedArray(shot.mask);
    redraw(shot, maskRef.current);
  }, [shot?.mask, shot?.id]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undoFn.current();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function undo() {
    const prev = undoRef.current.pop();
    if (!prev || !shot) return;
    maskRef.current = prev;
    setShots((list) => list.map((item) => (item.id === shot.id ? { ...item, mask: new Uint8ClampedArray(prev) } : item)));
    redraw(shot, prev);
  }
  undoFn.current = undo;

  async function addFiles(files: FileList | File[]) {
    const next: Shot[] = [];
    let skipped = "";
    for (const file of Array.from(files)) {
      if (shots.length + next.length >= MAX_FILES) {
        skipped = `Chỉ nhận tối đa ${MAX_FILES} ảnh mỗi lô.`;
        break;
      }
      const kind = file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp";
      if (!kind || file.size > MAX_BYTES) {
        skipped = "Chỉ nhận JPEG, PNG hoặc WebP, mỗi ảnh tối đa 25 MB.";
        continue;
      }
      try {
        next.push({ id: crypto.randomUUID(), name: file.name, source: await canvasFromFile(file), mask: null, status: "wait" });
      } catch (error) {
        skipped = error instanceof Error ? error.message : "Không đọc được ảnh.";
      }
    }
    if (next.length) {
      setShots((list) => [...list, ...next].slice(0, MAX_FILES));
      setPick(shots.length);
    }
    setStatus(skipped);
  }

  async function run() {
    const pending = shots.filter((item) => item.status !== "done");
    if (!pending.length) {
      setStatus("Chưa có ảnh mới để tách.");
      return;
    }
    setBusy(true);
    try {
      const cut = await loadCutter(setStatus);
      for (const item of pending) {
        setShots((list) => list.map((row) => (row.id === item.id ? { ...row, status: "run", error: undefined } : row)));
        setStatus(`Đang tách ${item.name}`);
        try {
          const mask = await cut(item.source);
          setShots((list) => list.map((row) => (row.id === item.id ? { ...row, status: "done", mask } : row)));
        } catch (error) {
          setShots((list) => list.map((row) => (row.id === item.id ? { ...row, status: "error", error: error instanceof Error ? error.message : "Không tách được." } : row)));
        }
      }
      setStatus("Xong. Kéo thanh để so với ảnh gốc, dùng bút nếu viền sai.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Không tải được mô hình.");
    } finally {
      setBusy(false);
    }
  }

  function point(event: React.PointerEvent<HTMLDivElement>) {
    const canvas = topRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  }

  function paintAt(x: number, y: number) {
    if (!shot || !maskRef.current) return;
    stamp(maskRef.current, shot.source.width, shot.source.height, x, y, radius, brush === "restore" ? 255 : 0);
    redraw(shot, maskRef.current);
  }

  async function downloadCurrent(kind: "png" | "jpg") {
    if (!shot?.mask) return;
    const mask = maskRef.current ?? shot.mask;
    if (kind === "jpg") {
      saveBlob(await jpgBlob(squareWhite(shot.source, mask)), `${fileSlug(shot.name, pick)}-1024.jpg`);
      return;
    }
    const canvas = document.createElement("canvas");
    paintResult(canvas, shot.source, mask, mode, color);
    saveBlob(await pngBlob(canvas), `${fileSlug(shot.name, pick)}.png`);
  }

  async function downloadZip() {
    const ready = shots.flatMap((item, index) => (item.mask ? [{ item, index }] : []));
    if (!ready.length) return;
    setStatus("Đang gộp zip.");
    const files = [];
    for (const { item, index } of ready) {
      const mask = item.id === shot?.id && maskRef.current ? maskRef.current : item.mask!;
      const png = document.createElement("canvas");
      paintResult(png, item.source, mask, "clear", "#ffffff");
      const slug = fileSlug(item.name, index);
      files.push({ name: `${slug}-nen.png`, data: await blobBytes(await pngBlob(png)) });
      files.push({ name: `${slug}-1024.jpg`, data: await blobBytes(await jpgBlob(squareWhite(item.source, mask))) });
    }
    const packed = zipStore(files);
    const body = new ArrayBuffer(packed.byteLength);
    new Uint8Array(body).set(packed);
    saveBlob(new Blob([body], { type: "application/zip" }), "xoa-nen.zip");
    setStatus("Đã tải zip: mỗi ảnh có PNG nền trong suốt và JPG 1024 nền trắng.");
  }

  async function copyPng() {
    if (!shot?.mask || !maskRef.current) return;
    const canvas = document.createElement("canvas");
    paintResult(canvas, shot.source, maskRef.current, mode, color);
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": await pngBlob(canvas) })]);
      setStatus("Đã sao chép ảnh để dán.");
    } catch {
      setStatus("Trình duyệt không cho dán ảnh. Hãy tải PNG.");
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Xóa nền nhiều ảnh cho sàn TMĐT</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Tối đa 10 ảnh mỗi lô. Mỗi ảnh ra hai bản trong một file zip: PNG nền trong suốt, và JPG vuông 1024 nền trắng với sản phẩm chiếm khoảng 80% khung. Trang gốc không cho nhúng vào app khác, nên phần này chạy trên máy bạn bằng mô hình MODNet. Ảnh không gửi lên máy chủ. Lần đầu trình duyệt tải trọng số từ Hugging Face. Viền người và thú thường sạch hơn ảnh sản phẩm phức tạp.</p>
        <p className="mt-2 text-xs text-subtle">Nguồn quy trình: <a className="underline" href={SOURCE} target="_blank" rel="noreferrer">{SOURCE}</a></p>
      </div>
      <ol className="grid gap-1 text-sm text-muted">
        <li>1. Chọn JPEG, PNG hoặc WebP, tối đa 25 MB mỗi ảnh.</li>
        <li>2. Tách nền trên máy này.</li>
        <li>3. Chọn nền trong suốt, một màu, hoặc làm mờ nền gốc.</li>
        <li>4. Bút khôi phục phần bị xóa nhầm, hoặc tẩy phần còn sót. Hoàn tác bằng Ctrl hoặc ⌘ Z.</li>
        <li>5. Tải PNG, JPG 1024, hoặc zip cả lô.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <label className="flex h-11 cursor-pointer items-center rounded-lg bg-fg px-3 text-sm font-medium text-bg">
          Chọn ảnh
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(event) => { if (event.target.files) void addFiles(event.target.files); event.target.value = ""; }} />
        </label>
        <button type="button" disabled={busy || shots.length === 0} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void run()}>{busy ? "Đang tách" : "Tách nền"}</button>
        <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => { setShots([]); setPick(0); setStatus(""); }}>Xóa danh sách</button>
      </div>
      {shots.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto">
          {shots.map((item, index) => (
            <button key={item.id} type="button" className={index === pick ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm"} onClick={() => setPick(index)}>
              {index + 1}. {item.status === "done" ? "Xong" : item.status === "run" ? "Đang chạy" : item.status === "error" ? "Lỗi" : "Chờ"}
            </button>
          ))}
        </div>
      ) : null}
      {shot ? (
        <div className="grid gap-3">
          <div
            className="relative overflow-hidden rounded-xl border border-border"
            style={mode === "clear" ? { backgroundImage: "linear-gradient(45deg,#d9dbe3 25%,transparent 25%),linear-gradient(-45deg,#d9dbe3 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#d9dbe3 75%),linear-gradient(-45deg,transparent 75%,#d9dbe3 75%)", backgroundSize: "20px 20px", backgroundPosition: "0 0,0 10px,10px -10px,-10px 0" } : undefined}
            onPointerDown={(event) => {
              if (!maskRef.current || !shot.mask) return;
              undoRef.current.push(new Uint8ClampedArray(maskRef.current));
              if (undoRef.current.length > 8) undoRef.current.shift();
              drawing.current = true;
              event.currentTarget.setPointerCapture(event.pointerId);
              const at = point(event);
              if (at) paintAt(at.x, at.y);
            }}
            onPointerMove={(event) => {
              if (!drawing.current) return;
              const at = point(event);
              if (at) paintAt(at.x, at.y);
            }}
            onPointerUp={() => {
              drawing.current = false;
              if (!shot || !maskRef.current) return;
              const saved = new Uint8ClampedArray(maskRef.current);
              setShots((list) => list.map((item) => (item.id === shot.id ? { ...item, mask: saved } : item)));
            }}
          >
            <canvas ref={baseRef} className="block w-full" />
            <canvas ref={topRef} className="absolute inset-0 h-full w-full" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
          </div>
          <label className="grid gap-1 text-sm">
            Kéo để so sánh ảnh gốc và ảnh đã xử lý
            <input type="range" min={0} max={100} value={split} onChange={(event) => setSplit(Number(event.target.value))} className="h-11" />
          </label>
          <div className="flex flex-wrap gap-2">
            {([["clear", "Trong suốt"], ["color", "Một màu"], ["blur", "Làm mờ nền"]] as const).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id} className={mode === id ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => setMode(id)}>{label}</button>
            ))}
            {mode === "color" ? <input type="color" value={color} aria-label="Màu nền" onChange={(event) => setColor(event.target.value)} className="h-11 w-14 rounded-lg border border-border bg-bg" /> : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={brush === "restore"} className={brush === "restore" ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => setBrush("restore")}>Khôi phục</button>
            <button type="button" aria-pressed={brush === "erase"} className={brush === "erase" ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => setBrush("erase")}>Tẩy</button>
            <label className="flex h-11 items-center gap-2 text-sm">Cỡ bút<input type="range" min={8} max={80} value={radius} onChange={(event) => setRadius(Number(event.target.value))} /></label>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={undo}>Hoàn tác</button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!shot.mask} className="h-11 rounded-lg bg-fg px-3 text-sm font-medium text-bg disabled:opacity-50" onClick={() => void downloadCurrent("png")}>Tải PNG</button>
            <button type="button" disabled={!shot.mask} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void downloadCurrent("jpg")}>Tải JPG 1024</button>
            <button type="button" disabled={!shot.mask} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void copyPng()}>Sao chép</button>
            <button type="button" disabled={!shots.some((item) => item.mask)} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void downloadZip()}>Tải zip</button>
          </div>
          {shot.error ? <p className="text-sm text-down">{shot.error}</p> : null}
        </div>
      ) : <p className="text-sm text-muted">Chưa có ảnh. Chọn ảnh sản phẩm, chân dung, thú cưng hoặc xe để bắt đầu.</p>}
      {status ? <p className="text-sm text-muted">{status}</p> : null}
      <section className="grid gap-2 text-sm">
        <h3 className="font-semibold">Câu hỏi thường gặp</h3>
        <p><span className="font-medium">Có miễn phí không?</span> Có. Chạy trên máy bạn, không trừ credit. Bạn chỉ tốn dữ liệu để tải mô hình lần đầu.</p>
        <p><span className="font-medium">Có tải PNG nền trong suốt không?</span> Có. Zip luôn kèm PNG trong suốt và JPG 1024 nền trắng.</p>
        <p><span className="font-medium">Ảnh có bị lưu lại không?</span> Không gửi ảnh đi. Ảnh chỉ nằm trong bộ nhớ trình duyệt cho đến khi bạn xóa danh sách hoặc đóng trang.</p>
        <p><span className="font-medium">Sửa được viền không?</span> Có. Khôi phục đưa lại phần bị xóa nhầm. Tẩy xóa phần còn sót.</p>
        <p><span className="font-medium">Xóa nhiều ảnh cùng lúc được không?</span> Được, tối đa 10 ảnh. Chúng chạy lần lượt.</p>
      </section>
    </div>
  );
}
