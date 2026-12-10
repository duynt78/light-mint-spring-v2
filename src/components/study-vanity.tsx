import { useEffect, useRef, useState } from "react";
import { bytesToHex, hexToBytes, patternIssue, toWif, type AddressType } from "@/lib/btc-address";

type Hit = { pattern: string; address: string; hex: string };

const TYPES: { id: AddressType; label: string }[] = [
  { id: "segwit", label: "SegWit (bc1q…)" },
  { id: "legacy", label: "Legacy (1…)" },
  { id: "p2sh", label: "P2SH (3…)" },
];

export function StudyVanity() {
  const [patterns, setPatterns] = useState("bc1qa");
  const [type, setType] = useState<AddressType>("segwit");
  const [threads, setThreads] = useState(2);
  const [running, setRunning] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [found, setFound] = useState<Hit[]>([]);
  const [error, setError] = useState("");
  const workers = useRef<Worker[]>([]);
  const attemptsRef = useRef(0);
  const foundRef = useRef<Hit[]>([]);
  const started = useRef(0);

  function stop() {
    for (const worker of workers.current) worker.terminate();
    workers.current = [];
    setRunning(false);
  }

  useEffect(() => () => stop(), []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - started.current) / 1000;
      setAttempts(attemptsRef.current);
      setSpeed(elapsed > 0 ? Math.round(attemptsRef.current / elapsed) : 0);
      setFound(foundRef.current.slice(0, 12));
    }, 400);
    return () => window.clearInterval(timer);
  }, [running]);

  function start() {
    const lines = [...new Set(patterns.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
    if (lines.length === 0) {
      setError("Nhập ít nhất một pattern, mỗi dòng một cái.");
      return;
    }
    for (const line of lines) {
      const issue = patternIssue(line, type);
      if (issue) {
        setError(issue);
        return;
      }
    }
    stop();
    setError("");
    attemptsRef.current = 0;
    foundRef.current = [];
    setAttempts(0);
    setFound([]);
    setSpeed(0);
    started.current = Date.now();
    setRunning(true);
    for (let i = 0; i < threads; i++) {
      const worker = new Worker(new URL("../workers/vanity.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<{ attempts: number; found: Hit[] }>) => {
        attemptsRef.current += event.data.attempts || 0;
        if (event.data.found?.length) {
          foundRef.current = [...event.data.found, ...foundRef.current].slice(0, 12);
        }
      };
      worker.postMessage({ cmd: "start", type, patterns: lines });
      workers.current.push(worker);
    }
  }

  function download() {
    if (foundRef.current.length === 0) return;
    const lines = ["Địa chỉ Bitcoin học tập — khóa mới, tạo trên máy này", new Date().toLocaleString("vi-VN"), ""];
    foundRef.current.forEach((hit, index) => {
      const secret = hexToBytes(hit.hex);
      lines.push(`#${index + 1} ${hit.pattern}`);
      lines.push(`Địa chỉ: ${hit.address}`);
      lines.push(`Khóa hex: ${hit.hex}`);
      lines.push(`WIF nén: ${toWif(secret, true)}`);
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dia-chi-bitcoin-hoc-tap.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight">Tạo địa chỉ Bitcoin yêu thích</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Máy thử khóa mới cho đến khi địa chỉ vừa tạo khớp pattern. Không quét ví có sẵn, không đọc blockchain, không gửi khóa đi đâu.
      </p>
      <div className="mt-4 max-w-xl rounded-xl border border-border bg-surface p-4">
        <label className="text-xs text-subtle" htmlFor="vanity-patterns">
          Pattern, mỗi dòng một cái. Hỗ trợ * và dạng 1R'(abcdef)
        </label>
        <textarea
          id="vanity-patterns"
          value={patterns}
          onChange={(e) => setPatterns(e.target.value)}
          rows={3}
          className="mt-2 w-full rounded-sm border border-border bg-bg px-3 py-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <label className="mt-2 block text-xs text-subtle" htmlFor="vanity-type">
          Loại địa chỉ
        </label>
        <select
          id="vanity-type"
          value={type}
          onChange={(e) => setType(e.target.value as AddressType)}
          className="mt-1 h-11 w-full rounded-sm border border-border bg-bg px-2 text-sm text-fg"
        >
          {TYPES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <label className="mt-3 block text-xs text-subtle" htmlFor="vanity-threads">
          Số luồng
        </label>
        <select
          id="vanity-threads"
          value={threads}
          onChange={(e) => setThreads(Number(e.target.value))}
          className="mt-1 h-11 w-full rounded-sm border border-border bg-bg px-2 text-sm text-fg"
        >
          <option value={2}>2 luồng</option>
          <option value={4}>4 luồng</option>
        </select>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg" disabled={running} onClick={start}>
            Bắt đầu tìm
          </button>
          <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" disabled={!running} onClick={stop}>
            Dừng
          </button>
          <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" disabled={found.length === 0} onClick={download}>
            Lưu kết quả
          </button>
        </div>
        <p className="mt-3 font-mono text-xs text-subtle">
          {attempts.toLocaleString("en-US")} lần thử · {speed.toLocaleString("en-US")} khóa/giây · {found.length} kết quả
        </p>
        {error ? <p className="mt-2 text-sm text-down">{error}</p> : null}
      </div>
      <ul className="mt-4 grid max-w-xl gap-3">
        {found.map((hit) => {
          const secret = hexToBytes(hit.hex);
          return (
            <li key={hit.hex} className="rounded-xl border border-border bg-surface p-4">
              <p className="text-xs text-up">Khớp {hit.pattern}</p>
              <Field label="Địa chỉ" value={hit.address} />
              <Field label="Khóa riêng (hex)" value={bytesToHex(secret)} />
              <Field label="WIF nén" value={toWif(secret, true)} />
            </li>
          );
        })}
      </ul>
      <p className="mt-4 max-w-xl text-xs leading-relaxed text-subtle">
        Chỉ tạo địa chỉ mới trên thiết bị này. Đừng gửi Bitcoin thật vào khóa hiện trên màn hình. Pattern dài hơn vài ký tự sẽ rất chậm. SegWit phân biệt chữ thường.
      </p>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-3">
      <div className="text-xs text-subtle">{label}</div>
      <div className="mt-1 break-all rounded-sm bg-bg px-3 py-2 font-mono text-xs">{value}</div>
    </div>
  );
}
