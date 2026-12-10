import { useEffect, useState } from "react";
import { scanDusearch } from "@/lib/dusearch-api";
import { PATTERN_LABEL, SOURCE_LIST, THEME_LABEL, ageLabel, type ScoredPost, type SourceId, type Theme } from "@/lib/dusearch";

const STORE = "honamduy-dusearch";
const SOURCE_STORE = "honamduy-dusearch-sources";
const POST_STORE = "honamduy-dusearch-posts";
type ResultFilter = "all" | "pain" | "desire" | "solution" | "buyer" | "rival";
type Job = "audience" | "customer" | "brand" | "idea";
type Watch = { id: string; job: Job; name: string; subs: string; keywords: string; rivals: string; brand: string; idea: string };

const PACK: Record<Exclude<Job, "brand" | "idea">, string> = {
  audience: "frustrating, annoying, struggle, I wish, hate when",
  customer: "looking for, recommend, how do I, anyone use, alternative to",
};

const JOBS = [
  ["audience", "Khán giả"],
  ["customer", "Khách hàng"],
  ["brand", "Thương hiệu"],
  ["idea", "Ý tưởng"],
] as const;

function loadWatches(): Watch[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "[]") as Watch[];
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item) => item && typeof item.subs === "string")
      .slice(0, 12)
      .map((item) => ({
        id: item.id || crypto.randomUUID(),
        job: JOBS.some(([id]) => id === item.job) ? item.job : "audience",
        name: item.name || item.subs,
        subs: item.subs,
        keywords: item.keywords || "",
        rivals: item.rivals || "",
        brand: item.brand || "",
        idea: item.idea || "",
      }));
  } catch {
    return [];
  }
}

function spoken(posts: ScoredPost[], theme: Theme): string[] {
  const found = new Map<string, number>();
  for (const post of posts) {
    if (!post.themes.includes(theme)) continue;
    const line = (post.text || post.title).replace(/\s+/g, " ").trim();
    if (line.length < 12) continue;
    found.set(line.slice(0, 180), (found.get(line.slice(0, 180)) ?? 0) + 1);
  }
  return [...found.keys()].slice(0, 4);
}

export function DusearchDesk() {
  const [job, setJob] = useState<Job>("audience");
  const [watches, setWatches] = useState<Watch[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [subs, setSubs] = useState("");
  const [keywords, setKeywords] = useState("");
  const [rivals, setRivals] = useState("");
  const [brand, setBrand] = useState("");
  const [idea, setIdea] = useState("");
  const [posts, setPosts] = useState<ScoredPost[]>([]);
  const [filter, setFilter] = useState<ResultFilter>("all");
  const [sourcesOn, setSourcesOn] = useState(false);
  const [picked, setPicked] = useState<SourceId[]>(["reddit"]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    setWatches(loadWatches());
    try {
      const savedPosts = JSON.parse(localStorage.getItem(POST_STORE) || "[]") as ScoredPost[];
      if (Array.isArray(savedPosts)) {
        setPosts(savedPosts.filter((item) => item && typeof item.href === "string" && typeof item.title === "string").slice(0, 40).map((item) => ({ ...item, source: item.source || "Reddit" })));
      }
    } catch {
      /* chưa có kết quả đã lưu */
    }
    try {
      const saved = JSON.parse(localStorage.getItem(SOURCE_STORE) || "") as { on?: boolean; picked?: string[] };
      if (saved && typeof saved === "object") {
        if (saved.on) setSourcesOn(true);
        const ids = SOURCE_LIST.map((item) => item.id).filter((id) => Array.isArray(saved.picked) && saved.picked.includes(id));
        if (ids.length) setPicked(ids);
      }
    } catch {
      /* chưa có danh sách nguồn */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify(watches));
    localStorage.setItem(POST_STORE, JSON.stringify(posts.slice(0, 40)));
    localStorage.setItem(SOURCE_STORE, JSON.stringify({ on: sourcesOn, picked }));
  }, [watches, sourcesOn, picked, posts, ready]);

  function queryOf(source: Pick<Watch, "job" | "keywords" | "rivals" | "brand" | "idea">): { keywords: string; rivals: string } {
    if (source.job === "brand") {
      const names = [source.brand, source.rivals].filter(Boolean).join(", ");
      return { keywords: names, rivals: source.rivals };
    }
    if (source.job === "idea") return { keywords: source.idea, rivals: "" };
    const pack = PACK[source.job];
    return { keywords: [source.keywords, pack].filter(Boolean).join(", "), rivals: source.rivals };
  }

  function saveWatch() {
    if (!subs.trim()) {
      setNote("Cần ít nhất một subreddit.");
      return;
    }
    const watch: Watch = {
      id: crypto.randomUUID(),
      job,
      name: name.trim() || subs.trim(),
      subs: subs.trim(),
      keywords: keywords.trim(),
      rivals: rivals.trim(),
      brand: brand.trim(),
      idea: idea.trim(),
    };
    setWatches((current) => [watch, ...current].slice(0, 12));
    setName("");
    setNote("Đã lưu bộ theo dõi trên máy này.");
  }

  async function scan(source?: Watch) {
    const body = source ?? { job, subs, keywords, rivals, brand, idea, name, id: "" };
    if (picked.length === 0) {
      setNote("Chọn ít nhất một nguồn trong danh sách.");
      return;
    }
    if (body.job === "brand" && !body.brand.trim() && !body.rivals.trim()) {
      setNote("Điền tên sản phẩm hoặc tên đối thủ rồi quét.");
      return;
    }
    if (body.job === "idea" && body.idea.trim().length < 2) {
      setNote("Viết ý tưởng cần kiểm tra, rồi quét.");
      return;
    }
    const query = queryOf(body);
    setBusy(true);
    setNote("");
    try {
      const result = await scanDusearch({ data: { subs: body.subs, keywords: query.keywords, rivals: query.rivals, sources: picked } });
      setPosts(result.posts);
      setFilter("all");
      setJob(body.job);
      setNote(result.posts.length === 0 ? result.warning || "Nguồn công khai không có bài khớp. Không có bài không có nghĩa là thị trường không cần." : result.warning);
    } catch (error) {
      setPosts([]);
      setNote(error instanceof Error ? error.message : "Không quét được.");
    } finally {
      setBusy(false);
    }
  }

  const pains = spoken(posts, "pain");
  const wants = spoken(posts, "desire");
  const seekers = posts.filter((post) => post.lane === "buyer" || post.themes.includes("solution"));
  const rivalHits = posts.filter((post) => post.patterns.includes("rivals"));
  const filters = [
    ["all", "Tất cả", posts.length],
    ["pain", "Điểm đau", posts.filter((post) => post.themes.includes("pain")).length],
    ["desire", "Mong muốn", posts.filter((post) => post.themes.includes("desire")).length],
    ["solution", "Xin giải pháp", seekers.length],
    ["buyer", "Tín hiệu mua", posts.filter((post) => post.lane === "buyer").length],
    ["rival", "Nhắc tên", rivalHits.length],
  ] as const;
  const shown = posts.filter((post) => {
    if (filter === "all") return true;
    if (filter === "buyer") return post.lane === "buyer";
    if (filter === "rival") return post.patterns.includes("rivals");
    return post.themes.includes(filter);
  });

  return (
    <div className="grid gap-4">
      <div>
        <p className="text-xs text-subtle">RSS công khai · không đăng bài</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Dusearch</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          GummySearch không mở mã nguồn và ngừng nhận người mới từ 30/11/2025. Bốn mục dưới làm đúng việc nghiên cứu khán giả của họ. Nguồn mở đọc được thì lấy bài công khai. Quora, Discord và Facebook Groups không có API tìm, nên chọn cũng không ra bài. Trang không bịa nỗi đau và không trả lời hộ bạn.
        </p>
      </div>

      <div className="grid gap-2">
        <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => setSourcesOn(true)}>
          Lấy danh sách nguồn
        </button>
        {sourcesOn ? (
          <ul className="grid gap-1 rounded-xl border border-border p-2">
            {SOURCE_LIST.map((item) => (
              <li key={item.id}>
                <label className="flex min-h-11 items-start gap-3 rounded-lg px-2 py-2 text-sm">
                  <input
                    className="mt-1"
                    type="checkbox"
                    checked={picked.includes(item.id)}
                    onChange={() => setPicked((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id].slice(0, 8))}
                  />
                  <span>
                    <span className="font-medium">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-subtle">{item.note}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs leading-relaxed text-subtle">Bấm nút để hiện danh sách rồi chọn nguồn sẽ quét. Tối đa 8 nguồn một lần.</p>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Dusearch">
        {JOBS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={job === id} className={job === id ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm text-muted"} onClick={() => { setJob(id); setFilter("all"); setNote(""); }}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-2">
        <label className="grid gap-1 text-sm">
          Subreddit, tối đa 3
          <input value={subs} onChange={(event) => setSubs(event.target.value)} placeholder="SaaS, smallbusiness" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
        </label>
        {job === "audience" || job === "customer" ? (
          <label className="grid gap-1 text-sm">
            Từ khóa thêm, cách nhau bởi dấu phẩy
            <input value={keywords} onChange={(event) => setKeywords(event.target.value)} placeholder={job === "audience" ? "kế toán, hóa đơn" : "phần mềm kho"} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
          </label>
        ) : null}
        {job === "brand" ? (
          <>
            <label className="grid gap-1 text-sm">
              Tên sản phẩm của bạn
              <input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Tên đang theo dõi" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
            </label>
            <label className="grid gap-1 text-sm">
              Đối thủ, cách nhau bởi dấu phẩy
              <input value={rivals} onChange={(event) => setRivals(event.target.value)} placeholder="QuickBooks, Xero" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
            </label>
          </>
        ) : null}
        {job === "idea" ? (
          <label className="grid gap-1 text-sm">
            Ý tưởng cần kiểm tra
            <input value={idea} onChange={(event) => setIdea(event.target.value)} maxLength={120} placeholder="Ứng dụng nhắc hạn hóa đơn cho hộ kinh doanh" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
          </label>
        ) : null}
        <label className="grid gap-1 text-sm">
          Tên bộ theo dõi
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="Để trống thì lấy tên subreddit" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg disabled:opacity-50" onClick={() => void scan()}>
            {busy ? "Đang đọc RSS" : "Quét"}
          </button>
          <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={saveWatch}>Lưu bộ</button>
        </div>
        <p className="text-xs leading-relaxed text-subtle">
          {job === "audience" ? "Mục này đọc bài than phiền và câu ước. Câu trích chỉ lấy từ bài RSS trả về." : null}
          {job === "customer" ? "Mục này tìm người đang hỏi công cụ, xin gợi ý hoặc tìm sản phẩm thay." : null}
          {job === "brand" ? "Mục này chỉ hiện bài có nhắc tên bạn hoặc đối thủ đã điền, trên những nguồn đang chọn." : null}
          {job === "idea" ? "Mục này tìm bài đang nói về đúng cụm ý tưởng. Số bài không phải bằng chứng người sẽ trả tiền." : null}
        </p>
      </div>

      {watches.filter((item) => item.job === job).length > 0 ? (
        <ul className="grid gap-2">
          {watches.filter((item) => item.job === job).map((watch) => (
            <li key={watch.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{watch.name}</span>
              <button type="button" className="h-11 shrink-0 px-2" onClick={() => void scan(watch)}>Quét</button>
              <button type="button" className="h-11 shrink-0 px-2 text-down" onClick={() => setWatches((current) => current.filter((item) => item.id !== watch.id))}>Xóa</button>
            </li>
          ))}
        </ul>
      ) : null}

      {posts.length > 0 && job === "audience" ? (
        <section className="grid gap-2 rounded-xl border border-border p-3 text-sm">
          <h3 className="font-medium">Ngôn ngữ trong các bài vừa đọc</h3>
          {pains.length === 0 && wants.length === 0 ? <p className="text-muted">Các bài này không có cụm điểm đau hay mong muốn mà bộ từ đang bắt.</p> : null}
          {pains.map((line) => <p key={line} className="leading-relaxed text-muted">Điểm đau: {line}</p>)}
          {wants.map((line) => <p key={line} className="leading-relaxed text-muted">Mong muốn: {line}</p>)}
        </section>
      ) : null}

      {posts.length > 0 ? (
        <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Lọc kết quả">
          {filters.map(([id, label, count]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "h-11 shrink-0 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 shrink-0 rounded-full border border-border px-3 text-sm"} onClick={() => setFilter(id)}>
              {label} {count}
            </button>
          ))}
        </div>
      ) : null}

      {posts.length > 0 && shown.length === 0 ? <p className="text-sm text-muted">Không có bài trong bộ lọc này. Chọn Tất cả để xem {posts.length} bài đã quét.</p> : null}

      {posts.length > 0 && job === "idea" ? (
        <p className="text-sm text-muted">
          {posts.length} bài có cụm ý tưởng. {seekers.length} bài trong số đó đang xin giải pháp. Hãy đọc nguồn. Đừng coi số này là nhu cầu thị trường.
        </p>
      ) : null}

      <ul className="grid gap-2">
        {shown.map((post) => (
          <li key={post.href} className="rounded-xl border border-border px-3 py-3 text-sm">
            <p className="text-xs text-subtle">
              {post.source} · {post.source === "Reddit" ? `r/${post.sub}` : post.sub} · {ageLabel(post.at)} · {post.lane === "buyer" ? "Tín hiệu mua" : "Uy tín"} · {post.score}
            </p>
            <a className="mt-1 block font-medium underline" href={post.href} target="_blank" rel="noreferrer">{post.title}</a>
            {post.text ? <p className="mt-1 leading-relaxed text-muted">{post.text}</p> : null}
            <p className="mt-2 text-xs text-subtle">
              {[...post.patterns.map((item) => PATTERN_LABEL[item]), ...post.themes.map((item) => THEME_LABEL[item])].join(" · ") || "Chưa khớp kiểu tín hiệu"}
            </p>
          </li>
        ))}
      </ul>
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}
