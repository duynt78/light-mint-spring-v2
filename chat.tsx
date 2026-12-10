import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/chat")({ component: ChatPage });

const AIS = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    href: "https://chatgpt.com",
    note: "Bản miễn phí trên trang chính thức của OpenAI.",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    href: "https://chat.deepseek.com",
    note: "Bản miễn phí trên trang chính thức của DeepSeek.",
  },
] as const;

const PROMPTS = ["Tóm tắt tin crypto hôm nay", "Giải thích một lệnh giấy", "So sánh BTC và ETH", "Nhắc rủi ro khi kết nối ví"];

function ChatPage() {
  const [active, setActive] = useState<(typeof AIS)[number]["id"]>("chatgpt");
  const [status, setStatus] = useState("");
  const current = AIS.find((item) => item.id === active) ?? AIS[0];

  function open(prompt?: string) {
    setStatus("Đang mở trang chính thức…");
    const opened = window.open(current.href, "_blank", "noopener,noreferrer");
    if (!opened) {
      setStatus("Trình duyệt đã chặn cửa sổ mới. Hãy bấm nút Mở bên dưới.");
      return;
    }
    setStatus(prompt ? `Đã mở ${current.name}. Dán câu: ${prompt}` : `Đã mở ${current.name}.`);
  }

  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">AI</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Chat AI</h1>
      <p className="mt-2 max-w-xl text-sm text-muted">ChatGPT và DeepSeek bản miễn phí. Trang gốc không cho nhúng, nên hội thoại mở ở tab mới.</p>
      <div className="mt-4 flex gap-1" role="tablist">
        {AIS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === item.id}
            className={active === item.id ? "h-11 rounded-md bg-surface-2 px-3 text-sm font-medium" : "h-11 rounded-md px-3 text-sm text-muted"}
            onClick={() => {
              setActive(item.id);
              setStatus("");
            }}
          >
            {item.name}
          </button>
        ))}
      </div>
      <section className="mt-4 flex min-h-80 flex-col rounded-xl border border-border bg-surface">
        <div className="flex-1 p-4">
          <div className="max-w-lg rounded-xl bg-surface-2 px-4 py-3 text-sm leading-relaxed">
            Chọn một gợi ý hoặc mở {current.name}. {current.note}
          </div>
          {status ? <p className="mt-3 text-sm text-muted">{status}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border p-3">
          {PROMPTS.map((prompt) => (
            <button key={prompt} type="button" className="h-10 rounded-full border border-border px-3 text-sm hover:bg-surface-2" onClick={() => open(prompt)}>
              {prompt}
            </button>
          ))}
        </div>
      </section>
      <button type="button" className="mt-4 inline-flex h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg" onClick={() => open()}>
        Mở {current.name}
      </button>
    </div>
  );
}
