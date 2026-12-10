import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/airdrops")({ component: AirdropPage });

const ITEMS = [
  { name: "Airdrops.io", url: "https://airdrops.io", note: "Danh sách nhiệm vụ cộng đồng. Tự kiểm tra hợp đồng trước khi kết nối ví." },
  { name: "Revoke.cash", url: "https://revoke.cash", note: "Sau khi làm nhiệm vụ, thu hồi quyền chi tiêu token." },
  { name: "DeFiLlama Airdrops", url: "https://defillama.com/airdrops", note: "Các đợt được cộng đồng ghi nhận, không phải lời mời gửi tiền." },
];

function AirdropPage() {
  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-subtle uppercase">Khám phá</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Airdrops</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Chỉ để theo dõi, không phải lời khuyên. Không gửi seed phrase cho bất kỳ form nào. Tự kiểm tra trước khi làm nhiệm vụ.
      </p>
      <ul className="mt-5 grid gap-3">
        {ITEMS.map((item) => (
          <li key={item.url} className="rounded-xl border border-border bg-surface p-4">
            <h2 className="text-base font-semibold">{item.name}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{item.note}</p>
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex h-11 items-center text-sm underline">
              Mở trang
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
