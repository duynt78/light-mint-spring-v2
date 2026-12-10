import { createServerFn } from "@tanstack/react-start";

export type GameCard = {
  id: string;
  name: string;
  category: string;
  url: string;
  image: string;
};

export type GameCategory = { name: string; url: string };

export type GameCatalog = { games: GameCard[]; categories: GameCategory[] };

type RawGame = {
  id?: string | number;
  name?: string;
  slug?: string;
  cover?: string;
  categoryName?: string;
};

type RawCat = {
  slug?: string;
  tag?: { name?: string; slug?: string; isCategory?: boolean };
};

let cache: { at: number; catalog: GameCatalog } | null = null;

function imageOf(cover: string): string {
  return `https://imgs.crazygames.com/${cover.replace(/^\//, "")}?metadata=none&quality=70&width=480&fit=crop`;
}

function gameOf(raw: RawGame): GameCard | null {
  if (!raw.slug || !raw.name || !raw.cover) return null;
  return {
    id: String(raw.id ?? raw.slug),
    name: raw.name,
    category: raw.categoryName || "CrazyGames",
    url: `https://www.crazygames.com/vn/game/${raw.slug}`,
    image: imageOf(raw.cover),
  };
}

function categoryOf(raw: RawCat): GameCategory | null {
  const slug = raw.tag?.slug || raw.slug;
  const name = raw.tag?.name;
  if (!slug || !name) return null;
  const kind = raw.tag?.isCategory ? "c" : "t";
  return { name, url: `https://www.crazygames.com/vn/${kind}/${slug}` };
}

export const getGames = createServerFn({ method: "GET" }).handler(async () => {
  if (cache && Date.now() - cache.at < 10 * 60_000) return cache.catalog;
  const res = await fetch("https://www.crazygames.com/vn/", {
    headers: { accept: "text/html", "user-agent": "Mozilla/5.0" },
  });
  if (!res.ok) throw new Error("Không tải được danh sách game.");
  const html = await res.text();
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/);
  if (!match?.[1]) throw new Error("Không đọc được danh sách game.");
  const page = JSON.parse(match[1]) as {
    props?: { pageProps?: { featuredGames?: { items?: RawGame[] }; newGames?: { items?: RawGame[] }; homepageCat?: RawCat[] } };
  };
  const props = page.props?.pageProps;
  const seen = new Set<string>();
  const games: GameCard[] = [];
  for (const raw of [...(props?.featuredGames?.items ?? []), ...(props?.newGames?.items ?? [])]) {
    const game = gameOf(raw);
    if (!game || seen.has(game.id)) continue;
    seen.add(game.id);
    games.push(game);
  }
  const categories = (props?.homepageCat ?? []).flatMap((raw) => {
    const category = categoryOf(raw);
    return category ? [category] : [];
  });
  if (games.length === 0) throw new Error("Không có game.");
  const catalog = { games, categories };
  cache = { at: Date.now(), catalog };
  return catalog;
});
