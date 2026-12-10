import { Link, useRouterState } from "@tanstack/react-router";

const TABS = [
  { to: "/lab", label: "Phòng lab" },
  { to: "/trade", label: "Giao dịch" },
  { to: "/bot", label: "Bot" },
  { to: "/portfolio", label: "Danh mục" },
] as const;

export function LabTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto" role="tablist" aria-label="Phòng lab">
      {TABS.map((item) => {
        const on = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            role="tab"
            aria-selected={on}
            className={
              on
                ? "inline-flex h-11 shrink-0 items-center rounded-sm bg-surface-2 px-3 text-sm font-medium text-fg"
                : "inline-flex h-11 shrink-0 items-center rounded-sm px-3 text-sm text-muted hover:text-fg"
            }
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
