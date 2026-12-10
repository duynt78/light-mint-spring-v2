import { createFileRoute } from "@tanstack/react-router";
import { useSyncExternalStore, useState } from "react";
import { getNewsBoards, subscribeNews } from "@/lib/news-live";
import type { Topic } from "@/lib/news-api";

export const Route = createFileRoute("/news")({ component: NewsPage });

const TABS: { id: Topic; label: string }[] = [
  { id: "crypto", label: "Tiền điện tử" },
  { id: "economy", label: "Kinh tế" },
  { id: "politics", label: "Chính trị" },
  { id: "tech", label: "Công nghệ" },
  { id: "cars", label: "Xe" },
  { id: "property", label: "Bất động sản" },
];

function NewsPage() {
  const [topic, setTopic] = useState<Topic>("crypto");
  const boards = useSyncExternalStore(subscribeNews, getNewsBoards, getNewsBoards);
  const board = boards[topic];
  const updatedLabel = board.updatedAt
    ? new Date(board.updatedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div>
      <p className="text-xs text-subtle">Đọc thêm</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Tin tức</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Tin từ báo lớn và bốn sàn nhà đất CafeLand, Batdongsan.com.vn, Nhà Tốt, Alonhadat. Chỉ để đọc, không phải lời mời giao dịch.
      </p>
      <div className="mt-4 flex gap-1 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={topic === tab.id ? "h-11 shrink-0 rounded-sm bg-surface-2 px-3 text-sm" : "h-11 shrink-0 rounded-sm px-3 text-sm text-muted"}
            onClick={() => setTopic(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {board.items.length === 0 ? (
        <p className="mt-6 text-sm text-muted">{board.updatedAt ? "Chưa có tin trong mục này." : "Đang lấy tin…"}</p>
      ) : null}
      <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
        {board.items.map((item) => (
          <li key={item.link}>
            <a href={item.link} target="_blank" rel="noopener noreferrer" className="block px-4 py-3 hover:bg-surface-2">
              <div className="text-sm leading-relaxed">{item.title}</div>
              <div className="mt-1 text-xs text-subtle">
                {item.source}
                {item.time ? ` · ${item.time}` : ""}
              </div>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-subtle">
        Tất cả các mục tự cập nhật tin mới nhất mỗi 10 phút
        {updatedLabel ? ` · lần cuối ${updatedLabel}` : ""}.
      </p>
    </div>
  );
}
