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

/** Live "Sổ Python" notebook (so-python.vercel.app): Python runs in the browser via Pyodide. */
const SO_PYTHON_URL = "https://so-python.vercel.app";

export function StudyCode() {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs text-subtle">Sổ Python — chạy Python ngay trong trình duyệt</p>
        <a
          href={SO_PYTHON_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs"
        >
          Mở toàn màn hình
        </a>
      </div>
      <iframe
        title="Sổ Python"
        src={SO_PYTHON_URL}
        allow="clipboard-read; clipboard-write"
        className="h-[calc(100dvh-12rem)] min-h-[480px] w-full rounded-xl border border-border bg-white"
      />
    </div>
  );
}
