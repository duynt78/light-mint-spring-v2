import { guessStyle, type DensityId, type ScaleId, type StyleId } from "@/lib/pattern-data";

export const TILE = 256;

export type DrawSpec = {
  prompt: string;
  seed: number;
  style?: StyleId;
  hex: string[];
  density: DensityId;
  scale: ScaleId;
  family: "diffusion" | "regular" | "irregular" | "forge";
};

function hash32(n: number): number {
  let x = n | 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

function unit(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  return hash32(Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed) / 4294967296;
}

function smooth(x: number, y: number, period: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = unit(x0, y0, period, seed);
  const b = unit(x0 + 1, y0, period, seed);
  const c = unit(x0, y0 + 1, period, seed);
  const d = unit(x0 + 1, y0 + 1, period, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(px: number, py: number, tile: number, seed: number, octaves: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 4;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const scale = tile / freq;
    value += amp * smooth(px / scale, py / scale, freq, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function ink(hexes: string[], t: number): string {
  const stops = hexes.map(rgb);
  const x = Math.min(0.999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(x);
  const c = mix(stops[i], stops[Math.min(stops.length - 1, i + 1)], x - i);
  return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
}

function cellsFor(density: DensityId): number {
  if (density === "sparse") return 3;
  if (density === "dense") return 6;
  return 4;
}

function radiusFor(cell: number, scale: ScaleId): number {
  if (scale === "small") return cell * 0.22;
  if (scale === "large") return cell * 0.46;
  return cell * 0.34;
}

function stamp(ctx: CanvasRenderingContext2D, tile: number, x: number, y: number, draw: () => void) {
  for (const ox of [-tile, 0, tile]) {
    for (const oy of [-tile, 0, tile]) {
      ctx.save();
      ctx.translate(x + ox, y + oy);
      draw();
      ctx.restore();
    }
  }
}

function flower(ctx: CanvasRenderingContext2D, r: number, color: string) {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.38, r * 0.22, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx: CanvasRenderingContext2D, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.8, -r * 0.2, r * 0.7, r * 0.6, 0, r);
  ctx.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.8, -r * 0.2, 0, -r);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function motif(ctx: CanvasRenderingContext2D, style: StyleId, r: number, color: string, spin: number) {
  ctx.rotate(spin);
  if (style === "floral" || style === "botanical") {
    if (style === "botanical") leaf(ctx, r, color);
    else flower(ctx, r, color);
    return;
  }
  if (style === "celestial") {
    if (spin > 0.4) star(ctx, r, color);
    else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.3, Math.PI * 1.7);
      ctx.arc(-r * 0.25, 0, r * 0.72, Math.PI * 1.7, 0.3, true);
      ctx.fill();
    }
    return;
  }
  if (style === "food") {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
      ctx.stroke();
    }
    return;
  }
  if (style === "animal") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.62, spin, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (style === "tropical") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.2);
      ctx.quadraticCurveTo(i * r * 0.8, -r * 0.2, i * r * 0.35, -r);
      ctx.stroke();
    }
    return;
  }
  if (style === "retro") {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    return;
  }
  if (style === "abstract" || style === "watercolor") {
    ctx.fillStyle = color;
    ctx.globalAlpha *= style === "watercolor" ? 0.55 : 0.9;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.66, spin, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  if (style === "minimalist") {
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.stroke();
    return;
  }
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.86, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.86, 0);
  ctx.closePath();
  ctx.fill();
}

function fillField(ctx: CanvasRenderingContext2D, tile: number, seed: number, hexes: string[], warp: number) {
  const image = ctx.createImageData(tile, tile);
  const data = image.data;
  const stops = hexes.map(rgb);
  for (let y = 0; y < tile; y++) {
    for (let x = 0; x < tile; x++) {
      const n = fbm(x, y, tile, seed, 4);
      const wx = x + (fbm(x, y, tile, seed + 11, 3) - 0.5) * warp;
      const wy = y + (n - 0.5) * warp;
      const v = fbm(wx, wy, tile, seed + 3, 4);
      const t = Math.min(0.999, Math.max(0, v));
      const span = (stops.length - 1) * t;
      const i = Math.floor(span);
      const c = mix(stops[i], stops[Math.min(stops.length - 1, i + 1)], span - i);
      const p = (y * tile + x) * 4;
      data[p] = c[0];
      data[p + 1] = c[1];
      data[p + 2] = c[2];
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function fillWeave(ctx: CanvasRenderingContext2D, tile: number, hexes: string[], irregular: boolean) {
  const image = ctx.createImageData(tile, tile);
  const data = image.data;
  const warp = rgb(hexes[0]);
  const weft = rgb(hexes[Math.min(2, hexes.length - 1)]);
  const yarn = 8;
  for (let y = 0; y < tile; y++) {
    for (let x = 0; x < tile; x++) {
      const shift = irregular ? Math.sin((y / tile) * Math.PI * 2) * 3 : 0;
      const xx = x + shift;
      const col = Math.floor(((xx % tile) + tile) % tile / yarn);
      const row = Math.floor(y / yarn);
      const over = (col + row * 2) % 4 < 2;
      const thread = ((xx % yarn) + yarn) % yarn;
      const shade = 0.82 + 0.18 * Math.sin((thread / yarn) * Math.PI);
      const src = over ? warp : weft;
      const p = (y * tile + x) * 4;
      data[p] = src[0] * shade;
      data[p + 1] = src[1] * shade;
      data[p + 2] = src[2] * shade;
      data[p + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function scatter(ctx: CanvasRenderingContext2D, tile: number, spec: DrawSpec, style: StyleId) {
  const n = cellsFor(spec.density);
  const cell = tile / n;
  const radius = radiusFor(cell, spec.scale);
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const gate = unit(col, row, n, spec.seed + 99);
      if (spec.density !== "dense" && gate > (spec.density === "sparse" ? 0.62 : 0.88)) continue;
      const jx = (unit(col, row, n, spec.seed + 3) - 0.5) * cell * 0.25;
      const jy = (unit(col, row, n, spec.seed + 5) - 0.5) * cell * 0.25;
      const x = col * cell + cell / 2 + jx;
      const y = row * cell + cell / 2 + jy;
      const color = ink(spec.hex, 0.35 + unit(col + 2, row + 2, n, spec.seed) * 0.6);
      const spin = unit(col, row, n, spec.seed + 7) * Math.PI;
      stamp(ctx, tile, x, y, () => motif(ctx, style, radius, color, spin));
    }
  }
}

function lattice(ctx: CanvasRenderingContext2D, tile: number, spec: DrawSpec) {
  ctx.fillStyle = ink(spec.hex, 0.08);
  ctx.fillRect(0, 0, tile, tile);
  const n = cellsFor(spec.density) + 1;
  const cell = tile / n;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const x = col * cell + cell / 2;
      const y = row * cell + cell / 2 + (col % 2 ? cell / 2 : 0);
      ctx.fillStyle = ink(spec.hex, ((col + row) % 2 === 0 ? 0.72 : 0.4));
      stamp(ctx, tile, x, y, () => {
        ctx.beginPath();
        ctx.moveTo(0, -cell * 0.34);
        ctx.lineTo(cell * 0.3, 0);
        ctx.lineTo(0, cell * 0.34);
        ctx.lineTo(-cell * 0.3, 0);
        ctx.closePath();
        ctx.fill();
      });
    }
  }
}

function waves(ctx: CanvasRenderingContext2D, tile: number, spec: DrawSpec) {
  ctx.fillStyle = ink(spec.hex, 0.12);
  ctx.fillRect(0, 0, tile, tile);
  ctx.strokeStyle = ink(spec.hex, 0.75);
  ctx.lineWidth = 1.5;
  const rows = 7;
  const s = tile / rows;
  for (let row = 0; row <= rows; row++) {
    for (let col = -1; col <= rows + 1; col++) {
      const x = col * s + (row % 2 ? s / 2 : 0);
      const y = row * s;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.48, 0, Math.PI);
      ctx.stroke();
    }
  }
}

export function paintTile(canvas: HTMLCanvasElement, spec: DrawSpec) {
  const tile = TILE;
  canvas.width = tile;
  canvas.height = tile;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const style = spec.style ?? guessStyle(spec.prompt);
  ctx.clearRect(0, 0, tile, tile);
  if (spec.family === "regular") {
    fillWeave(ctx, tile, spec.hex, false);
    ctx.globalAlpha = 0.88;
    scatter(ctx, tile, spec, style === "floral" ? "geometric" : style);
    ctx.globalAlpha = 1;
    return;
  }
  if (spec.family === "irregular") {
    fillField(ctx, tile, spec.seed, spec.hex, 28);
    ctx.globalAlpha = 0.8;
    scatter(ctx, tile, { ...spec, density: "sparse" }, style === "geometric" ? "botanical" : style);
    ctx.globalAlpha = 1;
    return;
  }
  if (style === "geometric" && spec.family === "forge") {
    lattice(ctx, tile, spec);
    return;
  }
  if (style === "japanese" && spec.family !== "diffusion") {
    waves(ctx, tile, spec);
    return;
  }
  const warp = spec.family === "diffusion" ? 10 : 0;
  if (warp || style === "watercolor" || style === "abstract") fillField(ctx, tile, spec.seed, spec.hex, warp || 16);
  else {
    ctx.fillStyle = ink(spec.hex, 0.06);
    ctx.fillRect(0, 0, tile, tile);
  }
  scatter(ctx, tile, spec, style);
}

export function seamScore(canvas: HTMLCanvasElement): number {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 0;
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const pix = (x: number, y: number, c: number) => data[(y * width + x) * 4 + c];
  const delta = (x1: number, y1: number, x2: number, y2: number) => {
    let d = 0;
    for (let c = 0; c < 3; c++) d += Math.abs(pix(x1, y1, c) - pix(x2, y2, c));
    return d;
  };
  let boundary = 0;
  let worst = 1;
  for (let y = 0; y < height; y++) {
    boundary += delta(0, y, width - 1, y);
    for (let x = 0; x < width; x++) worst = Math.max(worst, delta(x, y, (x + 1) % width, y));
  }
  for (let x = 0; x < width; x++) {
    boundary += delta(x, 0, x, height - 1);
    for (let y = 0; y < height; y++) worst = Math.max(worst, delta(x, y, x, (y + 1) % height));
  }
  return Math.round((boundary / (width + height) / worst) * 100) / 100;
}

function blendSeams(data: Uint8ClampedArray, w: number, h: number, band: number) {
  const src = new Uint8ClampedArray(data);
  const at = (x: number, y: number, c: number) => src[(((y % h) + h) % h) * w * 4 + ((((x % w) + w) % w) * 4) + c];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.min(x, w - x) / band;
      const dy = Math.min(y, h - y) / band;
      const hx = dx >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.max(0, dx) * Math.PI);
      const vy = dy >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.max(0, dy) * Math.PI);
      const ox = (x + (w >> 1)) % w;
      const oy = (y + (h >> 1)) % h;
      for (let c = 0; c < 3; c++) {
        const a = at(x, y, c) * hx + at(ox, y, c) * (1 - hx);
        const b = at(x, oy, c) * hx + at(ox, oy, c) * (1 - hx);
        data[(y * w + x) * 4 + c] = a * vy + b * (1 - vy);
      }
    }
  }
}

export async function paintSample(canvas: HTMLCanvasElement, file: Blob, irregular: boolean) {
  const bitmap = await createImageBitmap(file);
  const tile = TILE;
  canvas.width = tile;
  canvas.height = tile;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const scale = Math.max(tile / bitmap.width, tile / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  ctx.drawImage(bitmap, (tile - w) / 2, (tile - h) / 2, w, h);
  const image = ctx.getImageData(0, 0, tile, tile);
  blendSeams(image.data, tile, tile, irregular ? 36 : 28);
  if (irregular) {
    const src = new Uint8ClampedArray(image.data);
    for (let y = 0; y < tile; y++) {
      for (let x = 0; x < tile; x++) {
        const sx = Math.round(x + Math.sin((y / tile) * Math.PI * 2) * 4);
        const sy = Math.round(y + Math.sin((x / tile) * Math.PI * 2) * 4);
        const sxx = ((sx % tile) + tile) % tile;
        const syy = ((sy % tile) + tile) % tile;
        const p = (y * tile + x) * 4;
        const q = (syy * tile + sxx) * 4;
        image.data[p] = src[q];
        image.data[p + 1] = src[q + 1];
        image.data[p + 2] = src[q + 2];
        image.data[p + 3] = 255;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  bitmap.close();
}

function svgMotif(style: StyleId, r: number, color: string): string {
  if (style === "floral" || style === "botanical") {
    return `<g fill="${color}"><circle cx="0" cy="-${r * 0.4}" r="${r * 0.28}"/><circle cx="${r * 0.38}" cy="-${r * 0.12}" r="${r * 0.28}"/><circle cx="${r * 0.24}" cy="${r * 0.32}" r="${r * 0.28}"/><circle cx="-${r * 0.24}" cy="${r * 0.32}" r="${r * 0.28}"/><circle cx="-${r * 0.38}" cy="-${r * 0.12}" r="${r * 0.28}"/><circle cx="0" cy="0" r="${r * 0.18}"/></g>`;
  }
  if (style === "celestial") return `<polygon points="0,${-r} ${r * 0.22},${-r * 0.22} ${r},0 ${r * 0.22},${r * 0.22} 0,${r} ${-r * 0.22},${r * 0.22} ${-r},0 ${-r * 0.22},${-r * 0.22}" fill="${color}"/>`;
  if (style === "japanese") return `<path d="M ${-r} 0 A ${r} ${r} 0 0 1 ${r} 0" fill="none" stroke="${color}" stroke-width="2"/>`;
  return `<polygon points="0,${-r} ${r},0 0,${r} ${-r},0" fill="${color}"/>`;
}

export function patternSvg(spec: DrawSpec): string {
  const tile = 160;
  const style = spec.style ?? guessStyle(spec.prompt);
  const n = cellsFor(spec.density);
  const cell = tile / n;
  const r = radiusFor(cell, spec.scale) * 0.7;
  const ground = spec.hex[0];
  const parts: string[] = [`<rect width="${tile}" height="${tile}" fill="${ground}"/>`];
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (spec.density === "sparse" && (col + row) % 2 === 1) continue;
      const x = (col + 0.5) * cell;
      const y = (row + 0.5) * cell;
      const color = spec.hex[(col + row) % spec.hex.length];
      parts.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${svgMotif(style, r, color)}</g>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">\n  <defs>\n    <pattern id="tile" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse">\n      ${parts.join("\n      ")}\n    </pattern>\n  </defs>\n  <rect width="640" height="640" fill="url(#tile)"/>\n</svg>\n`;
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
