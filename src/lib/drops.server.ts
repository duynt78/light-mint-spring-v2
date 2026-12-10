import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const ROOT = join(process.cwd(), "data", "drops");
const KEEP = 20;
const MAX_FILES = 12;
const MAX_FILE = 400_000;
const MAX_TOTAL = 1_500_000;

const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  json: "application/json; charset=utf-8",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
};

type Incoming = { path: string; base64: string };
type Saved = { id: string; path: string; files: string[] };

function siteId(): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => alphabet[byte % 36]).join("");
}

function cleanPath(input: string): string | null {
  const path = input.replace(/\\/g, "/").replace(/^(\.\/)+/, "").replace(/^\/+/, "");
  if (!path || path.length > 180) return null;
  if (path.split("/").some((part) => !part || part === "." || part === "..")) return null;
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (!MIME[ext]) return null;
  return path;
}

function siteDir(id: string): string | null {
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  return join(ROOT, id);
}

function fileInSite(id: string, rel: string): string | null {
  const dir = siteDir(id);
  const path = cleanPath(rel);
  if (!dir || !path) return null;
  const full = resolve(dir, path);
  if (full !== resolve(dir) && !full.startsWith(resolve(dir) + "/")) return null;
  return full;
}

export async function saveDrop(input: Incoming[]): Promise<Saved> {
  if (!Array.isArray(input) || input.length === 0) throw new Error("Chưa có file.");
  if (input.length > MAX_FILES) throw new Error(`Chỉ nhận tối đa ${MAX_FILES} file.`);
  const files: { path: string; body: Buffer }[] = [];
  let total = 0;
  for (const item of input) {
    const path = cleanPath(typeof item?.path === "string" ? item.path : "");
    const raw = typeof item?.base64 === "string" ? item.base64.replace(/\s/g, "") : "";
    if (!path || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) throw new Error("File không đúng định dạng.");
    const body = Buffer.from(raw, "base64");
    if (body.length === 0 || body.length > MAX_FILE) throw new Error("Mỗi file tối đa 400 KB.");
    total += body.length;
    if (total > MAX_TOTAL) throw new Error("Cả lô tối đa 1,5 MB.");
    files.push({ path, body });
  }
  const html = files.filter((file) => /\.html?$/i.test(file.path));
  if (html.length === 0) throw new Error("Cần ít nhất một file HTML.");
  if (!files.some((file) => file.path === "index.html")) {
    const root = html.find((file) => !file.path.includes("/")) ?? html[0];
    files.push({ path: "index.html", body: root.body });
  }
  const id = siteId();
  const dir = siteDir(id);
  if (!dir) throw new Error("Không tạo được trang.");
  await mkdir(dir, { recursive: true });
  for (const file of files) {
    const full = fileInSite(id, file.path);
    if (!full) throw new Error("Đường dẫn file không hợp lệ.");
    await mkdir(join(full, ".."), { recursive: true });
    await writeFile(full, file.body);
  }
  await writeFile(join(dir, "_meta.json"), JSON.stringify({ id, createdAt: new Date().toISOString(), files: files.map((file) => file.path) }));
  await trimOld();
  return { id, path: `/d/${id}/index.html`, files: files.map((file) => file.path) };
}

async function trimOld() {
  const entries = await readdir(ROOT, { withFileTypes: true }).catch(() => []);
  const sites = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^[a-z0-9]{8}$/.test(entry.name)) continue;
    const stat = await readFile(join(ROOT, entry.name, "_meta.json"), "utf8").catch(() => "");
    let created = 0;
    try {
      created = Date.parse(JSON.parse(stat).createdAt);
    } catch {
      created = 0;
    }
    sites.push({ id: entry.name, created });
  }
  sites.sort((a, b) => b.created - a.created);
  for (const old of sites.slice(KEEP)) {
    await rm(join(ROOT, old.id), { recursive: true, force: true });
  }
}

export async function handleDropRequest(pathname: string): Promise<Response | null> {
  const match = pathname.match(/^\/d\/([a-z0-9]{8})(?:\/(.*))?$/);
  if (!match) return null;
  let rel = match[2] ? decodeURIComponent(match[2]) : "index.html";
  if (!rel || rel.endsWith("/")) rel += "index.html";
  const full = fileInSite(match[1], rel);
  if (!full) return new Response("Không thấy file.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  const body = await readFile(full).catch(() => null);
  if (!body) return new Response("Không thấy file.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  const ext = rel.split(".").pop()?.toLowerCase() ?? "";
  const headers = new Headers({
    "content-type": MIME[ext] ?? "application/octet-stream",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  if (ext === "html" || ext === "htm") {
    headers.set("content-security-policy", "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads");
  } else {
    headers.set("access-control-allow-origin", "*");
  }
  return new Response(body, { headers });
}
