import { useState, type FormEvent, type ReactNode } from "react";

const PASS = "3112";

export function PassGate({ title, children }: { title: string; children: ReactNode }) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [wrong, setWrong] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (value === PASS) {
      setOpen(true);
      setWrong(false);
      return;
    }
    setWrong(true);
  }

  if (open) return children;
  return (
    <form onSubmit={submit} className="grid max-w-sm gap-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <p className="text-sm text-muted">Nhập mật khẩu để dùng phần này. Mật khẩu chỉ mở trên máy này, không gửi đi đâu.</p>
      <label className="grid gap-1 text-sm">
        Mật khẩu
        <input value={value} onChange={(event) => { setValue(event.target.value); setWrong(false); }} type="password" autoComplete="current-password" inputMode="numeric" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
      </label>
      {wrong ? <p className="text-sm text-down">Sai mật khẩu.</p> : null}
      <button type="submit" className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg">Vào</button>
    </form>
  );
}
