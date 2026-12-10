import { useState } from "react";
import { ACTIVEPIECES_COMPOSE, N8N_COMPOSE } from "@/lib/nocode";

type Tool = "n8n" | "pieces";

function downloadText(filename: string, source: string, type: string) {
  const url = URL.createObjectURL(new Blob([source], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function windowsBat(filename: string, source: string, openUrl: string): string {
  const bytes = new TextEncoder().encode(source);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const chunks = btoa(binary).match(/.{1,3000}/g) ?? [];
  return [
    "@echo off",
    "setlocal",
    "cd /d \"%~dp0\"",
    "chcp 65001 >nul",
    `set "B64=%TEMP%\\honamduy-%RANDOM%.b64"`,
    `set "YML=%~dp0${filename}"`,
    "(",
    ...chunks.map((chunk) => `echo(${chunk}`),
    ") > \"%B64%\"",
    "powershell -NoProfile -ExecutionPolicy Bypass -Command \"$b = ((Get-Content -Raw '%B64%') -replace '[^A-Za-z0-9+/=]',''); [IO.File]::WriteAllBytes('%YML%', [Convert]::FromBase64String($b))\"",
    "del /f /q \"%B64%\" >nul 2>&1",
    "docker compose version >nul 2>&1",
    "if errorlevel 1 (",
    "  echo Can Docker Desktop. Mo Docker, roi chay lai file nay.",
    "  pause",
    "  exit /b 1",
    ")",
    `docker compose -f "%YML%" up -d`,
    "echo.",
    `echo Mo trinh duyet: ${openUrl}`,
    "pause",
    "",
  ].join("\r\n");
}

export function StudyNoCode() {
  const [tool, setTool] = useState<Tool>("n8n");
  const [note, setNote] = useState("");
  const file = tool === "n8n" ? "n8n-compose.yml" : "activepieces-compose.yml";
  const source = tool === "n8n" ? N8N_COMPOSE : ACTIVEPIECES_COMPOSE;
  const openUrl = tool === "n8n" ? "http://localhost:5678" : "http://localhost:8080";

  async function copySource() {
    try {
      await navigator.clipboard.writeText(source);
      setNote("Đã chép file Compose.");
    } catch {
      setNote("Trình duyệt không cho chép.");
    }
  }

  return (
    <div>
      <p className="text-xs text-subtle">Tự chạy trên máy bạn</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">No code</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Hai công cụ kéo thả workflow. Trang này không cài chúng giúp bạn. File dưới đây kéo bản đã build từ mã trên GitHub, rồi chạy miễn phí bằng Docker trên máy tính.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="No code">
        <button type="button" role="tab" aria-selected={tool === "n8n"} className={tool === "n8n" ? "h-11 rounded-lg bg-fg text-sm font-medium text-bg" : "h-11 rounded-lg text-sm text-muted"} onClick={() => { setTool("n8n"); setNote(""); }}>
          n8n
        </button>
        <button type="button" role="tab" aria-selected={tool === "pieces"} className={tool === "pieces" ? "h-11 rounded-lg bg-fg text-sm font-medium text-bg" : "h-11 rounded-lg text-sm text-muted"} onClick={() => { setTool("pieces"); setNote(""); }}>
          Activepieces
        </button>
      </div>

      {tool === "n8n" ? (
        <section className="mt-4 grid gap-3">
          <p className="text-sm leading-relaxed text-muted">
            Mã nằm ở <a className="underline" href="https://github.com/n8n-io/n8n" target="_blank" rel="noreferrer">n8n-io/n8n</a>. Giấy phép là Sustainable Use License, không phải mã nguồn mở kiểu MIT. Bản Community miễn phí khi bạn tự chạy cho việc của mình hoặc của tổ chức mình. Không được mở trình sửa workflow cho người ngoài. Phần tên file có <span className="text-fg">.ee.</span> thuộc giấy phép Enterprise.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            File Compose này chỉ bật editor, cổng 5678, dữ liệu giữ trong volume. Múi giờ Việt Nam. Lệnh một dòng của n8n, <span className="text-fg">curl -fsSL https://get.n8n.io | sh</span>, cài thêm sandbox trợ lý và cần khoảng 4 GB RAM.
          </p>
        </section>
      ) : (
        <section className="mt-4 grid gap-3">
          <p className="text-sm leading-relaxed text-muted">
            Mã nằm ở <a className="underline" href="https://github.com/activepieces/activepieces" target="_blank" rel="noreferrer">activepieces/activepieces</a>. Lõi là MIT, tự chạy không giới hạn flow. Thư mục enterprise có giấy phép riêng và không nằm trong file này.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Ảnh đang ghim <span className="text-fg">ghcr.io/activepieces/activepieces:0.92.3-hotfix.1</span>. Ngày 24/10/2026 dự án bảo tag <span className="text-fg">latest</span> chưa có bản vá Node. Dữ liệu nằm trong volume, dùng PGlite, không cần cài Postgres riêng. Mở <span className="text-fg">http://localhost:8080</span>.
          </p>
        </section>
      )}

      <ol className="mt-4 grid list-decimal gap-1 pl-5 text-sm text-muted">
        <li>Cài Docker Desktop, hoặc Docker Engine kèm Compose.</li>
        <li>Tải file Compose, hoặc file Windows nếu máy đang dùng Windows.</li>
        <li>Chạy file. Lần đầu Docker tải ảnh, có thể mất vài phút.</li>
        <li>Mở {openUrl}. Dừng bằng <span className="text-fg">docker compose -f {file} down</span>.</li>
      </ol>

      <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{source}</pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg" onClick={() => downloadText(file, source, "application/yaml")}>
          Tải Compose
        </button>
        <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => downloadText(file.replace(/\.yml$/, ".bat"), windowsBat(file, source, openUrl), "application/octet-stream")}>
          Tải file Windows
        </button>
        <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => void copySource()}>
          Chép Compose
        </button>
      </div>
      {note ? <p className="mt-3 text-sm text-muted">{note}</p> : null}
    </div>
  );
}
