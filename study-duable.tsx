import { useEffect, useState } from "react";
import {
  DUABLE_COMMANDS,
  DUABLE_INIT_BAT,
  DUABLE_INIT_SH,
  DUABLE_REPO,
  DUABLE_STEPS,
  duableEnvFile,
  emptyDuableEnv,
  type DuableEnv,
} from "@/lib/duable";

const CHECKS = "honamduy-duable-checks";
type Face = "start" | "agent" | "sandbox" | "deploy" | "admin";

function downloadText(filename: string, source: string, type: string) {
  const url = URL.createObjectURL(new Blob([source], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function StudyDuable() {
  const [face, setFace] = useState<Face>("start");
  const [env, setEnv] = useState<DuableEnv>(emptyDuableEnv);
  const [checks, setChecks] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECKS) || "[]") as unknown;
      if (Array.isArray(saved)) setChecks(saved.filter((item) => typeof item === "string"));
    } catch {
      /* chưa có mục đã đánh dấu */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(CHECKS, JSON.stringify(checks));
  }, [checks, ready]);

  function patch<K extends keyof DuableEnv>(key: K, value: DuableEnv[K]) {
    setEnv((current) => ({ ...current, [key]: value }));
  }

  function toggle(id: string) {
    setChecks((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function copy(source: string) {
    try {
      await navigator.clipboard.writeText(source);
      setNote("Đã chép.");
    } catch {
      setNote("Trình duyệt không cho chép.");
    }
  }

  const done = DUABLE_STEPS.filter((step) => checks.includes(step.id)).length;

  return (
    <div>
      <p className="text-xs text-subtle">Apache 2.0 · tự chạy trên máy bạn</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">Duable</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Lấy từ <a className="underline" href={DUABLE_REPO} target="_blank" rel="noreferrer">TencentCloudBase/OpenVibeCoding</a>, giấy phép Apache 2.0, dẫn từ coding-agent-template của Vercel. Nền tảng viết ứng dụng bằng hội thoại, xem trước và triển khai lên CloudBase. Trang này không nhúng máy chủ, sandbox hay khóa của họ. Các mục dưới là đủ bước để chạy bản gốc trên máy bạn.
      </p>
      <p className="mt-2 text-sm text-muted">Đã xong {done}/{DUABLE_STEPS.length} mục kiểm tra. Mục này lưu trên máy, không gồm khóa.</p>

      <div className="mt-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Duable">
        {(
          [
            ["start", "Bắt đầu"],
            ["agent", "Agent"],
            ["sandbox", "Sandbox"],
            ["deploy", "Triển khai"],
            ["admin", "Quản trị"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={face === id} className={face === id ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm text-fg" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"} onClick={() => { setFace(id); setNote(""); }}>
            {label}
          </button>
        ))}
      </div>

      {face === "start" ? (
        <section className="mt-4 grid gap-4">
          <p className="text-sm leading-relaxed text-muted">
            Cần Node.js 18 trở lên, pnpm, Docker, một môi trường CloudBase và CodeBuddy. <span className="text-fg">./init.sh</span> trên macOS, Linux hoặc WSL. Windows dùng <span className="text-fg">node scripts/init.mjs</span>. Script gốc lần lượt kiểm tra Node, cài pnpm, tạo .env.local, kiểm tra Docker, nối CloudBase, xác thực CodeBuddy, cấu hình TCR và khởi tạo cơ sở dữ liệu.
          </p>
          <ul className="grid gap-2">
            {DUABLE_STEPS.map((step) => (
              <li key={step.id}>
                <label className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-sm">
                  <input type="checkbox" checked={checks.includes(step.id)} onChange={() => toggle(step.id)} />
                  {step.label}
                </label>
              </li>
            ))}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Cách đăng nhập
              <select value={env.auth} onChange={(event) => patch("auth", event.target.value as DuableEnv["auth"])} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm">
                <option value="local">local</option>
                <option value="github">github</option>
                <option value="cloudbase">cloudbase</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Cách tách môi trường
              <select value={env.provision} onChange={(event) => patch("provision", event.target.value as DuableEnv["provision"])} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm">
                <option value="shared">shared</option>
                <option value="isolated">isolated</option>
                <option value="task">task</option>
              </select>
            </label>
            <Field label="TCB_SECRET_ID" value={env.secretId} onChange={(value) => patch("secretId", value)} />
            <Field label="TCB_SECRET_KEY" value={env.secretKey} onChange={(value) => patch("secretKey", value)} secret />
            <Field label="TENCENTCLOUD_ACCOUNT_ID" value={env.accountId} onChange={(value) => patch("accountId", value)} />
            <Field label="TCB_ENV_ID" value={env.envId} onChange={(value) => patch("envId", value)} />
            <Field label="TCR_NAMESPACE" value={env.tcrNamespace} onChange={(value) => patch("tcrNamespace", value)} />
            <Field label="TCR_PASSWORD" value={env.tcrPassword} onChange={(value) => patch("tcrPassword", value)} secret />
            <Field label="TCR_IMAGE" value={env.tcrImage} onChange={(value) => patch("tcrImage", value)} />
            <Field label="MAX_MESSAGES_PER_DAY" value={env.maxMessages} onChange={(value) => patch("maxMessages", value)} />
            <Field label="MAX_SANDBOX_DURATION" value={env.maxSandbox} onChange={(value) => patch("maxSandbox", value)} />
          </div>
          <p className="text-xs leading-relaxed text-subtle">Khóa chỉ nằm trong ô cho đến khi bạn tải file. Trang không gửi chúng đi và không ghi vào bộ nhớ máy. JWE_SECRET và ENCRYPTION_KEY do init.sh tự sinh. Để trống mục CloudBase nếu bạn muốn script gốc hỏi từng dòng.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg" onClick={() => downloadText("duable-init.sh", DUABLE_INIT_SH, "text/x-sh")}>Tải init Linux</button>
            <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => downloadText("duable-init.bat", DUABLE_INIT_BAT.replaceAll("\n", "\r\n"), "application/octet-stream")}>Tải init Windows</button>
            <button type="button" className="h-11 rounded-sm border border-border px-4 text-sm" onClick={() => downloadText(".env.local", duableEnvFile(env), "text/plain")}>Tải .env.local</button>
          </div>
        </section>
      ) : null}

      {face === "agent" ? (
        <Section
          body="Repo có hai máy agent, đổi trên giao diện: CodeBuddy qua @tencent-ai/agent-sdk, và OpenCode qua ACP. Vòng lặp là soạn prompt, gọi mô hình, đọc tool call, chạy công cụ, trả kết quả. Human-in-the-loop có bốn giá trị allow, always, deny và exit, cộng form hỏi ngay trong hội thoại. Plan mode chặn ghi và đưa ba nút execute, refine, reject. Trang này không gọi hai máy đó."
          code={DUABLE_COMMANDS.agent}
          onCopy={() => void copy(DUABLE_COMMANDS.agent)}
        />
      ) : null}

      {face === "sandbox" ? (
        <Section
          body="Sandbox là container SCF, ảnh lấy từ TCR. Lạnh khởi động rồi mở PTY và Vite. Cổng xem trước cấp động từ 5173 đến 5199. Một phiên có thể có nhiều workspace, mỗi workspace một dev server. MAX_SANDBOX_DURATION mặc định 300 giây. Không có TCB_ENV_ID, secret và TCR thì phần này không chạy. SQLite chỉ là phương án cục bộ cho Drizzle, không thay sandbox."
          code={`${DUABLE_COMMANDS.sandbox}\n\n${DUABLE_COMMANDS.db}`}
          onCopy={() => void copy(`${DUABLE_COMMANDS.sandbox}\n\n${DUABLE_COMMANDS.db}`)}
        />
      ) : null}

      {face === "deploy" ? (
        <Section
          body="Máy bạn: pnpm dev mở web ở cổng 5174 và server Hono ở cổng 3001. Bản production: pnpm build rồi pnpm start, server cổng 3001 phục vụ cả API và file tĩnh. Lên CloudBase CloudRun: cài @cloudbase/cli rồi pnpm deploy:cloud. Dịch vụ tên vibecoding-platform, cổng 80. Cần đã chạy init và có TCB_ENV_ID, TCB_SECRET_ID, TCB_SECRET_KEY. Địa chỉ dạng https://vibecoding-platform-id.region.run.tcloudbase.com."
          code={`${DUABLE_COMMANDS.dev}\n\n${DUABLE_COMMANDS.deploy}`}
          onCopy={() => void copy(`${DUABLE_COMMANDS.dev}\n\n${DUABLE_COMMANDS.deploy}`)}
        />
      ) : null}

      {face === "admin" ? (
        <Section
          body="Ba mức tách môi trường: shared, isolated theo người dùng, task theo từng việc, đổi nóng từ trang quản trị. Kho môi trường tạo sẵn CloudBase, CAM và policy để khỏi chờ vài phút. Gói packages/dashboard nhúng DB, Storage và Functions vào trang việc. Quản trị còn có người dùng, nhật ký và cron có khóa phân tán. Mã nằm ở packages/server, packages/web, packages/dashboard và packages/shared. Tài liệu: docs/setup.md, docs/architecture.md, docs/scf-session-sharing.md."
          code={DUABLE_COMMANDS.db}
          onCopy={() => void copy(DUABLE_COMMANDS.db)}
        />
      ) : null}

      {note ? <p className="mt-3 text-sm text-muted">{note}</p> : null}
    </div>
  );
}

function Field({ label, value, onChange, secret }: { label: string; value: string; onChange: (value: string) => void; secret?: boolean }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input value={value} type={secret ? "password" : "text"} autoComplete="off" onChange={(event) => onChange(event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
    </label>
  );
}

function Section({ body, code, onCopy }: { body: string; code: string; onCopy: () => void }) {
  return (
    <section className="mt-4 grid gap-3">
      <p className="text-sm leading-relaxed text-muted">{body}</p>
      <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap">{code}</pre>
      <button type="button" className="h-11 justify-self-start rounded-sm border border-border px-4 text-sm" onClick={onCopy}>Chép lệnh</button>
    </section>
  );
}
