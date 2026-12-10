import { useEffect, useState } from "react";
import { DubaseChat } from "@/components/dubase-chat";
import { DUBASE_EDGE, DUBASE_N8N, DUBASE_PAGE, DUBASE_SQL, emptyDb, embed, nicheText, type DubaseDb, type Product } from "@/lib/dubase";

const STORE = "honamduy-dubase";
type Face = "ask" | "data" | "sql";
type Table = "niches" | "months" | "products" | "reviews";

function loadDb(): DubaseDb {
  if (typeof window === "undefined") return emptyDb();
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "") as DubaseDb;
    if (!raw || !Array.isArray(raw.niches)) return emptyDb();
    return {
      niches: raw.niches.slice(0, 40),
      months: Array.isArray(raw.months) ? raw.months.slice(0, 80) : [],
      products: Array.isArray(raw.products) ? raw.products.slice(0, 80) : [],
      reviews: Array.isArray(raw.reviews) ? raw.reviews.slice(0, 120) : [],
      embeddings: Array.isArray(raw.embeddings) ? raw.embeddings.slice(0, 40) : [],
    };
  } catch {
    return emptyDb();
  }
}

function numOrNull(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  const next = Number(text);
  return Number.isFinite(next) ? next : null;
}

function download(filename: string, source: string) {
  const url = URL.createObjectURL(new Blob([source], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function DubaseDesk() {
  const [face, setFace] = useState<Face>("ask");
  const [table, setTable] = useState<Table>("niches");
  const [db, setDb] = useState<DubaseDb>(emptyDb);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [nicheId, setNicheId] = useState("");
  const [month, setMonth] = useState("");
  const [volume, setVolume] = useState("");
  const [competition, setCompetition] = useState("");
  const [revenue, setRevenue] = useState("");
  const [monthNote, setMonthNote] = useState("");
  const [productName, setProductName] = useState("");
  const [productDetail, setProductDetail] = useState("");
  const [productId, setProductId] = useState("");
  const [stars, setStars] = useState("5");
  const [review, setReview] = useState("");

  useEffect(() => {
    const saved = loadDb();
    setDb(saved);
    setNicheId(saved.niches[0]?.id ?? "");
    setProductId(saved.products[0]?.id ?? "");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify(db));
  }, [db, ready]);

  function refreshEmbedding(next: DubaseDb, id: string): DubaseDb {
    const niche = next.niches.find((item) => item.id === id);
    if (!niche) return next;
    const content = nicheText(next, niche);
    const row = { id: crypto.randomUUID(), nicheId: id, source: "local-hash", content, vector: embed(content) };
    return { ...next, embeddings: [row, ...next.embeddings.filter((item) => item.nicheId !== id)].slice(0, 40) };
  }

  function addNiche() {
    if (!name.trim()) {
      setNote("Chưa có tên ngách.");
      return;
    }
    const niche = { id: crypto.randomUUID(), name: name.trim(), category: category.trim(), description: description.trim() };
    setDb((current) => refreshEmbedding({ ...current, niches: [niche, ...current.niches].slice(0, 40) }, niche.id));
    setNicheId(niche.id);
    setName("");
    setCategory("");
    setDescription("");
    setNote("Đã thêm ngách.");
  }

  function addMonth() {
    if (!nicheId || !month) {
      setNote("Chọn ngách và tháng.");
      return;
    }
    const row = {
      id: crypto.randomUUID(),
      nicheId,
      month,
      searchVolume: numOrNull(volume),
      competition: numOrNull(competition),
      revenue: numOrNull(revenue),
      note: monthNote.trim(),
    };
    setDb((current) => refreshEmbedding({ ...current, months: [row, ...current.months.filter((item) => !(item.nicheId === nicheId && item.month === month))].slice(0, 80) }, nicheId));
    setNote("Đã ghi tháng. Ô để trống nghĩa là chưa có số, không phải số 0.");
  }

  function addProduct() {
    if (!nicheId || !productName.trim()) {
      setNote("Chọn ngách và tên sản phẩm.");
      return;
    }
    const row: Product = { id: crypto.randomUUID(), nicheId, name: productName.trim(), detail: productDetail.trim() };
    setDb((current) => refreshEmbedding({ ...current, products: [row, ...current.products].slice(0, 80) }, nicheId));
    setProductId(row.id);
    setProductName("");
    setProductDetail("");
    setNote("Đã thêm sản phẩm.");
  }

  function addReview() {
    const product = db.products.find((item) => item.id === productId);
    const score = Number(stars);
    if (!product || !review.trim() || score < 1 || score > 5) {
      setNote("Chọn sản phẩm, số sao từ 1 đến 5, và nội dung đánh giá.");
      return;
    }
    const row = { id: crypto.randomUUID(), productId, body: review.trim(), stars: score };
    setDb((current) => refreshEmbedding({ ...current, reviews: [row, ...current.reviews].slice(0, 120) }, product.nicheId));
    setReview("");
    setNote("Đã thêm đánh giá.");
  }

  async function copy(source: string) {
    try {
      await navigator.clipboard.writeText(source);
      setNote("Đã chép.");
    } catch {
      setNote("Trình duyệt không cho chép.");
    }
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm leading-relaxed text-muted">
        Dubase là bàn Postgres cho ngách bạn tự nhập. Trang hỏi gọi hàm dubase-chat khi bạn điền URL và khóa anon. Chưa điền thì câu trả lời lấy từ bảng trên máy, do Grok viết. File SQL và hàm phía dưới chạy trên Supabase của bạn.
      </p>
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Dubase">
        {(
          [
            ["ask", "Hỏi ngách"],
            ["data", "Dữ liệu"],
            ["sql", "Mã Supabase"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={face === id} className={face === id ? "h-11 rounded-lg bg-fg text-sm font-medium text-bg" : "h-11 rounded-lg text-sm text-muted"} onClick={() => setFace(id)}>
            {label}
          </button>
        ))}
      </div>

      {face === "ask" ? <DubaseChat db={db} /> : null}

      {face === "data" ? (
        <section className="grid gap-4">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1" role="tablist" aria-label="Bảng">
            {(
              [
                ["niches", "Ngách"],
                ["months", "Tháng"],
                ["products", "Sản phẩm"],
                ["reviews", "Đánh giá"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={table === id} className={table === id ? "h-11 shrink-0 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 shrink-0 rounded-full border border-border px-3 text-sm"} onClick={() => setTable(id)}>
                {label}
              </button>
            ))}
          </div>
          {table === "niches" ? (
            <div className="grid gap-2">
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Tên ngách" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Danh mục" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="Mô tả" className="rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              <button type="button" className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={addNiche}>Thêm ngách</button>
            </div>
          ) : null}
          {table === "months" ? (
            <div className="grid gap-2">
              <select value={nicheId} onChange={(event) => setNicheId(event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm">
                {db.niches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm" />
              <input value={volume} onChange={(event) => setVolume(event.target.value)} inputMode="numeric" placeholder="Lượng tìm kiếm, bỏ trống nếu chưa có" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <input value={competition} onChange={(event) => setCompetition(event.target.value)} inputMode="decimal" placeholder="Độ cạnh tranh, bỏ trống nếu chưa có" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <input value={revenue} onChange={(event) => setRevenue(event.target.value)} inputMode="decimal" placeholder="Doanh số ước tính, bỏ trống nếu chưa có" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <input value={monthNote} onChange={(event) => setMonthNote(event.target.value)} placeholder="Ghi chú nguồn số" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <button type="button" className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={addMonth}>Ghi tháng</button>
            </div>
          ) : null}
          {table === "products" ? (
            <div className="grid gap-2">
              <select value={nicheId} onChange={(event) => setNicheId(event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm">
                {db.niches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <input value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="Tên sản phẩm" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <textarea value={productDetail} onChange={(event) => setProductDetail(event.target.value)} rows={2} placeholder="Chi tiết" className="rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              <button type="button" className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={addProduct}>Thêm sản phẩm</button>
            </div>
          ) : null}
          {table === "reviews" ? (
            <div className="grid gap-2">
              <select value={productId} onChange={(event) => setProductId(event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm">
                {db.products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <input value={stars} onChange={(event) => setStars(event.target.value)} inputMode="numeric" placeholder="Số sao 1 đến 5" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <textarea value={review} onChange={(event) => setReview(event.target.value)} rows={3} placeholder="Nội dung đánh giá" className="rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              <button type="button" className="h-11 justify-self-start rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={addReview}>Thêm đánh giá</button>
            </div>
          ) : null}
          <ul className="grid gap-2">
            {table === "niches" ? db.niches.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
                <span className="font-medium">{item.name}</span>
                <span className="text-muted">{item.category}</span>
                <button type="button" className="ml-auto text-down" onClick={() => setDb((current) => ({ ...current, niches: current.niches.filter((row) => row.id !== item.id), embeddings: current.embeddings.filter((row) => row.nicheId !== item.id) }))}>Xóa</button>
              </li>
            )) : null}
            {table === "months" ? db.months.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
                <span>{item.month}</span>
                <span className="text-muted">{db.niches.find((row) => row.id === item.nicheId)?.name}</span>
                <button type="button" className="ml-auto text-down" onClick={() => setDb((current) => refreshEmbedding({ ...current, months: current.months.filter((row) => row.id !== item.id) }, item.nicheId))}>Xóa</button>
              </li>
            )) : null}
            {table === "products" ? db.products.map((item) => (
              <li key={item.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
                <span className="font-medium">{item.name}</span>
                <button type="button" className="ml-auto text-down" onClick={() => setDb((current) => refreshEmbedding({ ...current, products: current.products.filter((row) => row.id !== item.id), reviews: current.reviews.filter((row) => row.productId !== item.id) }, item.nicheId))}>Xóa</button>
              </li>
            )) : null}
            {table === "reviews" ? db.reviews.map((item) => (
              <li key={item.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                <span>{item.stars} sao</span>
                <p className="mt-1 text-muted">{item.body}</p>
                <button type="button" className="mt-1 text-down" onClick={() => setDb((current) => {
                  const product = current.products.find((row) => row.id === item.productId);
                  const next = { ...current, reviews: current.reviews.filter((row) => row.id !== item.id) };
                  return product ? refreshEmbedding(next, product.nicheId) : next;
                })}>Xóa</button>
              </li>
            )) : null}
          </ul>
        </section>
      ) : null}

      {face === "sql" ? (
        <section className="grid gap-4">
          <p className="text-sm leading-relaxed text-muted">
            Supabase và Postgres là mã nguồn mở. Trang không nhúng cả máy chủ Supabase. Chạy file SQL trong SQL Editor của dự án bạn, rồi triển khai Edge Function. n8n hoặc pg_cron gọi hàm đó mỗi tháng. Node thu thập Google Trends hay sàn thương mại để trống cho API của bạn. Trang không gọi các API đó.
          </p>
          <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs whitespace-pre-wrap">{DUBASE_SQL}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => download("dubase.sql", DUBASE_SQL)}>Tải SQL</button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copy(DUBASE_SQL)}>Chép SQL</button>
          </div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs whitespace-pre-wrap">{DUBASE_EDGE}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => download("dubase-chat.ts", DUBASE_EDGE)}>Tải dubase-chat</button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copy(DUBASE_EDGE)}>Chép hàm</button>
          </div>
          <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs whitespace-pre-wrap">{DUBASE_PAGE}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => download("page.tsx", DUBASE_PAGE)}>Tải trang hỏi ngách</button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copy(DUBASE_PAGE)}>Chép trang</button>
          </div>
          <pre className="max-h-56 overflow-auto rounded-xl border border-border bg-surface p-3 font-mono text-xs whitespace-pre-wrap">{DUBASE_N8N}</pre>
          <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => download("dubase-n8n.json", DUBASE_N8N)}>Tải workflow n8n</button>
        </section>
      ) : null}
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}
