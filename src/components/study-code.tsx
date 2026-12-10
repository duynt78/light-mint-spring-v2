import { useEffect, useRef, useState } from "react";
import { readPython, startPython, stopPython, type PythonRun } from "@/lib/python-api";

function windowsBat(filename: string, source: string): string {
  const bytes = new TextEncoder().encode(source);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const chunks = btoa(binary).match(/.{1,3000}/g) ?? [];
  const pyName = filename.replace(/[^\w.\-]/g, "_") || "main.py";
  const lines = [
    "@echo off",
    "setlocal",
    "chcp 65001 >nul",
    'set "B64=%TEMP%\\honamduy-%RANDOM%.b64"',
    `set "PY=%TEMP%\\${pyName}"`,
    "(",
    ...chunks.map((chunk) => `echo(${chunk}`),
    ') > "%B64%"',
    "powershell -NoProfile -ExecutionPolicy Bypass -Command \"$b = ((Get-Content -Raw '%B64%') -replace '[^A-Za-z0-9+/=]',''); [IO.File]::WriteAllBytes('%PY%', [Convert]::FromBase64String($b))\"",
    'where py >nul 2>&1 && (py -3 -u "%PY%") || (python -u "%PY%")',
    "echo.",
    "echo Ma thoat %ERRORLEVEL%",
    'del /f /q "%B64%" "%PY%" >nul 2>&1',
    "pause",
    "",
  ];
  return lines.join("\r\n");
}

export function downloadWindowsFile(filename: string, source: string) {
  const batName = `${filename.replace(/\.py$/i, "") || "main"}.bat`;
  const blob = new Blob([windowsBat(filename, source)], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = batName;
  link.click();
  URL.revokeObjectURL(url);
}

export function StudyCode() {
  const [filename, setFilename] = useState("main.py");
  const [source, setSource] = useState("");
  const [running, setRunning] = useState(false);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<PythonRun | null>(null);
  const runId = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      const id = runId.current;
      if (id) void stopPython({ data: { id } });
    };
  }, []);

  useEffect(() => {
    const id = result?.id;
    if (!id || !running) return;
    let stop = false;
    const tick = () => {
      void readPython({ data: { id } })
        .then((row) => {
          if (stop || !row) return;
          setResult(row);
          if (!row.running) {
            setRunning(false);
            setNote(row.stopped ? "Đã dừng." : `Xong. Mã thoát ${row.code ?? "—"}.`);
          }
        })
        .catch(() => undefined);
    };
    const timer = window.setInterval(tick, 400);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [result?.id, running]);

  function loadFile(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".py")) {
      setNote("Chỉ nhận file .py.");
      return;
    }
    void file.text().then((text) => {
      setFilename(file.name);
      setSource(text);
      setNote("");
    });
  }

  async function run() {
    setRunning(true);
    setNote("Đang chạy. Bấm Dừng khi muốn tắt.");
    setResult(null);
    try {
      const next = await startPython({ data: { source, filename } });
      runId.current = next.id;
      setResult(next);
      if (!next.running) {
        setRunning(false);
        setNote(next.stderr || "Không chạy được file.");
      }
    } catch (error) {
      setRunning(false);
      setNote(error instanceof Error ? error.message : "Không chạy được file.");
    }
  }

  async function stop() {
    const id = runId.current;
    if (!id) return;
    const row = await stopPython({ data: { id } });
    if (row) setResult(row);
    setNote("Đã dừng.");
    setRunning(false);
  }

  return (
    <div>
      <p className="text-xs text-subtle">Python</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">Code</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Chương trình chạy cho đến khi bạn bấm Dừng. Có thể tải file .bat để chạy cùng mã trên Windows. Cần đã cài Python.
      </p>
      <label className="mt-4 flex h-24 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border bg-surface px-4 text-sm text-muted hover:bg-surface-2">
        Chọn file Python
        <input
          type="file"
          accept=".py,text/x-python"
          className="sr-only"
          onChange={(event) => {
            loadFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      <p className="mt-2 font-mono text-xs text-subtle">{filename}</p>
      <textarea
        value={source}
        onChange={(event) => setSource(event.target.value)}
        spellCheck={false}
        placeholder={"print('xin chào')"}
        className="mt-2 h-64 w-full rounded-xl border border-border bg-surface p-3 font-mono text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={running || !source.trim()}
          className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50"
          onClick={() => void run()}
        >
          Chạy file
        </button>
        <button
          type="button"
          disabled={!running}
          className="h-11 rounded-sm border border-down px-4 text-sm text-down disabled:opacity-50"
          onClick={() => void stop()}
        >
          Dừng
        </button>
        <button
          type="button"
          disabled={!source.trim()}
          className="h-11 rounded-sm border border-border px-4 text-sm disabled:opacity-50"
          onClick={() => downloadWindowsFile(filename, source)}
        >
          Tạo file Windows
        </button>
      </div>
      {note ? <p className="mt-3 text-sm text-muted">{note}</p> : null}
      {result ? (
        <div className="mt-4 grid gap-3">
          <Output title="stdout" text={result.stdout || "—"} />
          <Output title="stderr" text={result.stderr || "—"} />
        </div>
      ) : null}
    </div>
  );
}

function Output({ title, text }: { title: string; text: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="border-b border-border px-3 py-2 text-xs text-subtle">{title}</div>
      <pre className="max-h-80 overflow-auto px-3 py-3 font-mono text-sm whitespace-pre-wrap">{text}</pre>
    </div>
  );
}
