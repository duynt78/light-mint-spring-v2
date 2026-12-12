import type { ReactNode } from "react";

/**
 * Full-height embed of another web app (one of the owner's own Vercel pages), with a
 * link to open it full screen — handy on phones and for pages that need wallet
 * extensions, which usually do not work inside an iframe.
 */
export function EmbedPage({ title, src, children }: { title: string; src: string; children?: ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 shrink-0 items-center rounded-md border border-border px-3 text-xs"
        >
          Mở toàn màn hình
        </a>
      </div>
      {children}
      <iframe
        title={title}
        src={src}
        allow="clipboard-read; clipboard-write; fullscreen"
        className="h-[calc(100dvh-10rem)] min-h-[480px] w-full rounded-xl border border-border bg-white"
      />
    </div>
  );
}
