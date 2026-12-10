import type { ProgressInfo } from "@huggingface/transformers";

const MAX_EDGE = 1280;

type Cutter = (image: HTMLCanvasElement) => Promise<Uint8ClampedArray>;

let loading: Promise<Cutter> | null = null;

export function loadCutter(onStatus: (text: string) => void): Promise<Cutter> {
  if (!loading) {
    loading = (async () => {
      onStatus("Đang tải mô hình tách nền. Lần đầu có thể mất một lúc.");
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const segmenter = await pipeline("background-removal", "Xenova/modnet", {
        device: "wasm",
        dtype: "q8",
        progress_callback: (info: ProgressInfo) => {
          if (info.status === "progress") onStatus(`Đang tải ${info.file}: ${Math.round(info.progress)}%`);
          else if (info.status === "ready") onStatus("Mô hình đã sẵn sàng.");
          else onStatus("Đang chuẩn bị mô hình.");
        },
      });
      return async (image: HTMLCanvasElement) => {
        const frames = await segmenter(image);
        const cut = frames[0].toCanvas() as HTMLCanvasElement;
        const sized = document.createElement("canvas");
        sized.width = image.width;
        sized.height = image.height;
        const ctx = sized.getContext("2d");
        if (!ctx) throw new Error("Trình duyệt không vẽ được ảnh.");
        ctx.drawImage(cut, 0, 0, image.width, image.height);
        const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
        const mask = new Uint8ClampedArray(image.width * image.height);
        for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4 + 3];
        return mask;
      };
    })().catch((error: unknown) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}

export function canvasFromFile(file: File): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Trình duyệt không vẽ được ảnh."));
        return;
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không đọc được ảnh."));
    };
    image.src = url;
  });
}

export type Backdrop = "clear" | "color" | "blur";

export function subjectCanvas(source: HTMLCanvasElement, mask: Uint8ClampedArray): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.drawImage(source, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < mask.length; i++) pixels.data[i * 4 + 3] = mask[i];
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

export function paintResult(target: HTMLCanvasElement, source: HTMLCanvasElement, mask: Uint8ClampedArray, mode: Backdrop, color: string) {
  target.width = source.width;
  target.height = source.height;
  const ctx = target.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, target.width, target.height);
  if (mode === "color") {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, target.width, target.height);
  } else if (mode === "blur") {
    ctx.filter = "blur(18px)";
    ctx.drawImage(source, 0, 0);
    ctx.filter = "none";
  }
  ctx.drawImage(subjectCanvas(source, mask), 0, 0);
}

export function squareWhite(source: HTMLCanvasElement, mask: Uint8ClampedArray): HTMLCanvasElement {
  const subject = subjectCanvas(source, mask);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 1024);
  let minX = source.width;
  let minY = source.height;
  let maxX = 0;
  let maxY = 0;
  let any = false;
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (mask[y * source.width + x] > 16) {
        any = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const box = any ? { minX, minY, maxX, maxY } : { minX: 0, minY: 0, maxX: source.width - 1, maxY: source.height - 1 };
  const bw = box.maxX - box.minX + 1;
  const bh = box.maxY - box.minY + 1;
  const scale = (1024 * 0.8) / Math.max(bw, bh);
  const dw = bw * scale;
  const dh = bh * scale;
  ctx.drawImage(subject, box.minX, box.minY, bw, bh, (1024 - dw) / 2, (1024 - dh) / 2, dw, dh);
  return canvas;
}

export function stamp(mask: Uint8ClampedArray, width: number, height: number, x: number, y: number, radius: number, alpha: number) {
  const r = Math.max(1, radius);
  const x0 = Math.max(0, Math.floor(x - r));
  const y0 = Math.max(0, Math.floor(y - r));
  const x1 = Math.min(width - 1, Math.ceil(x + r));
  const y1 = Math.min(height - 1, Math.ceil(y + r));
  const r2 = r * r;
  for (let py = y0; py <= y1; py++) {
    for (let px = x0; px <= x1; px++) {
      const dx = px - x;
      const dy = py - y;
      if (dx * dx + dy * dy <= r2) mask[py * width + px] = alpha;
    }
  }
}

function crc32(data: Uint8Array): number {
  let crc = ~0;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i];
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

export function zipStore(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const crc = crc32(file.data);
    const local = new Uint8Array(30 + name.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, file.data.length, true);
    view.setUint32(22, file.data.length, true);
    view.setUint16(26, name.length, true);
    local.set(name, 30);
    parts.push(local, file.data);
    const central = new Uint8Array(46 + name.length);
    const dir = new DataView(central.buffer);
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, file.data.length, true);
    dir.setUint32(24, file.data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);
    offset += local.length + file.data.length;
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const tail = new DataView(end.buffer);
  tail.setUint32(0, 0x06054b50, true);
  tail.setUint16(8, files.length, true);
  tail.setUint16(10, files.length, true);
  tail.setUint32(12, centralSize, true);
  tail.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + end.length);
  let cursor = 0;
  for (const part of [...parts, ...centrals, end]) {
    out.set(part, cursor);
    cursor += part.length;
  }
  return out;
}

export async function blobBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function fileSlug(name: string, index: number): string {
  const stem = name.replace(/\.[^.]+$/, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 32);
  return `${String(index + 1).padStart(2, "0")}-${stem || "anh"}`;
}
