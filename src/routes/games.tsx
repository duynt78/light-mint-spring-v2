import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getGames, type GameCatalog } from "@/lib/games-api";

export const Route = createFileRoute("/games")({ component: GamesPage });

function GamesPage() {
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<GameCatalog | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let stop = false;
    getGames()
      .then((next) => {
        if (!stop) setCatalog(next);
      })
      .catch(() => {
        if (!stop) setError("Không tải được danh sách. Mở CrazyGames trực tiếp.");
      });
    return () => {
      stop = true;
    };
  }, []);

  const needle = query.trim().toLowerCase();
  const games = (catalog?.games ?? []).filter(
    (game) => !needle || game.name.toLowerCase().includes(needle) || game.category.toLowerCase().includes(needle),
  );

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-subtle uppercase">Khám phá</p>
          <h1 className="text-3xl leading-tight font-medium tracking-tight">Game tổng hợp</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">Game nổi bật và mới từ CrazyGames. Bấm thẻ để chơi trên trang gốc.</p>
        </div>
        <a
          href="https://www.crazygames.com/vn/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center rounded-sm border border-border px-3 text-sm hover:bg-surface-2"
        >
          Mở CrazyGames
        </a>
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Tìm game hoặc thể loại"
        aria-label="Tìm game hoặc thể loại"
        className="mb-4 h-11 w-full max-w-sm rounded-sm border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {catalog && catalog.categories.length > 0 ? (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {catalog.categories.map((category) => (
            <a
              key={category.url}
              href={category.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 shrink-0 items-center rounded-sm border border-border px-3 text-sm text-muted"
            >
              {category.name}
            </a>
          ))}
        </div>
      ) : null}
      {!catalog && !error ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </div>
      ) : null}
      {error ? <p className="text-sm text-muted">{error}</p> : null}
      {catalog && games.length === 0 ? <p className="text-sm text-muted">Không có game khớp.</p> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {games.map((game) => (
          <a key={game.id} href={game.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border border-border bg-surface">
            <img src={game.image} alt="" className="aspect-video w-full object-cover" />
            <div className="px-3 py-2">
              <div className="truncate text-sm font-medium">{game.name}</div>
              <div className="truncate text-xs text-subtle">{game.category || "CrazyGames"}</div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
