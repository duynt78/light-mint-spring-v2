export const DIM = 64;

export type Niche = { id: string; name: string; description: string; category: string };
export type MonthRow = {
  id: string;
  nicheId: string;
  month: string;
  searchVolume: number | null;
  competition: number | null;
  revenue: number | null;
  note: string;
};
export type Product = { id: string; nicheId: string; name: string; detail: string };
export type Review = { id: string; productId: string; body: string; stars: number };
export type Embedding = { id: string; nicheId: string; source: string; content: string; vector: number[] };

export type DubaseDb = {
  niches: Niche[];
  months: MonthRow[];
  products: Product[];
  reviews: Review[];
  embeddings: Embedding[];
};

export const emptyDb = (): DubaseDb => ({ niches: [], months: [], products: [], reviews: [], embeddings: [] });

export function embed(text: string): number[] {
  const vec = Array.from({ length: DIM }, () => 0);
  const tokens = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  for (const token of tokens) {
    let hash = 2166136261;
    for (let i = 0; i < token.length; i += 1) {
      hash ^= token.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const index = (hash >>> 0) % DIM;
    vec[index] += (hash >>> 8) & 1 ? 1 : -1;
  }
  let norm = 0;
  for (const value of vec) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  return vec.map((value) => value / norm);
}

export function cosine(left: number[], right: number[]): number {
  let score = 0;
  const size = Math.min(left.length, right.length);
  for (let i = 0; i < size; i += 1) score += left[i] * right[i];
  return score;
}

export function nicheText(db: DubaseDb, niche: Niche): string {
  const months = db.months.filter((row) => row.nicheId === niche.id);
  const products = db.products.filter((row) => row.nicheId === niche.id);
  const reviews = db.reviews.filter((row) => products.some((item) => item.id === row.productId));
  return [
    niche.name,
    niche.category,
    niche.description,
    ...months.map((row) => `${row.month} tìm kiếm ${row.searchVolume ?? "chưa có"} cạnh tranh ${row.competition ?? "chưa có"} doanh số ${row.revenue ?? "chưa có"} ${row.note}`),
    ...products.map((row) => `${row.name} ${row.detail}`),
    ...reviews.map((row) => `${row.stars} sao ${row.body}`),
  ].join("\n");
}

export type Match = { nicheId: string; name: string; content: string; distance: number };

export function matchNiches(db: DubaseDb, question: string, count = 5): Match[] {
  const query = embed(question);
  return db.embeddings
    .map((row) => {
      const niche = db.niches.find((item) => item.id === row.nicheId);
      return {
        nicheId: row.nicheId,
        name: niche?.name ?? "",
        content: row.content,
        distance: 1 - cosine(query, row.vector),
      };
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count);
}

export const DUBASE_SQL = `-- Dubase trên Supabase. Postgres và pgvector đều là mã nguồn mở.
-- Dashboard → Extensions → bật vector.
-- Gte-small của Supabase Edge Runtime ra vector 384 chiều.
-- OpenAI text-embedding-3-small là 1536. Gemini embedding-001 thường là 768.
-- Đổi số 384 ở bảng và hàm nếu bạn không dùng gte-small.

create extension if not exists vector;

create table if not exists niches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  category text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists monthly_data (
  id uuid primary key default gen_random_uuid(),
  niche_id uuid not null references niches(id) on delete cascade,
  month date not null,
  search_volume integer,
  competition numeric,
  revenue_estimate numeric,
  note text not null default '',
  unique (niche_id, month)
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  niche_id uuid not null references niches(id) on delete cascade,
  name text not null,
  detail text not null default ''
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  body text not null,
  stars integer check (stars between 1 and 5)
);

create table if not exists embeddings (
  id uuid primary key default gen_random_uuid(),
  niche_id uuid not null references niches(id) on delete cascade,
  source text not null,
  content text not null,
  embedding vector(384) not null,
  created_at timestamptz not null default now()
);

create index if not exists embeddings_cosine
  on embeddings using hnsw (embedding vector_cosine_ops);

create or replace function match_niches(
  query_embedding vector(384),
  match_count int default 5
)
returns table (niche_id uuid, name text, content text, distance float)
language sql stable as $$
  select e.niche_id, n.name, e.content, (e.embedding <=> query_embedding) as distance
  from embeddings e
  join niches n on n.id = e.niche_id
  order by e.embedding <=> query_embedding
  limit greatest(match_count, 1);
$$;

alter table niches enable row level security;
alter table monthly_data enable row level security;
alter table products enable row level security;
alter table reviews enable row level security;
alter table embeddings enable row level security;

-- Mọi tài khoản đã đăng nhập đều đọc và ghi. Đừng bật đăng ký công khai.
drop policy if exists niches_auth on niches;
drop policy if exists months_auth on monthly_data;
drop policy if exists products_auth on products;
drop policy if exists reviews_auth on reviews;
drop policy if exists embeddings_auth on embeddings;
create policy niches_auth on niches for all to authenticated using (true) with check (true);
create policy months_auth on monthly_data for all to authenticated using (true) with check (true);
create policy products_auth on products for all to authenticated using (true) with check (true);
create policy reviews_auth on reviews for all to authenticated using (true) with check (true);
create policy embeddings_auth on embeddings for all to authenticated using (true) with check (true);

-- Mỗi tháng, nếu đã bật pg_cron và pg_net. Thay URL và khóa của dự án bạn.
-- select cron.schedule(
--   'dubase-monthly',
--   '0 3 1 * *',
--   $$ select net.http_post(
--     url := 'https://PROJECT_REF.supabase.co/functions/v1/dubase-chat',
--     headers := '{"Content-Type":"application/json","Authorization":"Bearer YOUR_KEY"}'::jsonb,
--     body := '{"question":"Ngách nào có dữ liệu mới trong tháng này?"}'::jsonb
--   ); $$
-- );
`;

export const DUBASE_EDGE = `// supabase/functions/dubase-chat/index.ts
// supabase functions deploy dubase-chat
// Embedding: Supabase.ai gte-small, có sẵn trên Edge Runtime, 384 chiều.
// Câu trả lời: OPENAI_API_KEY hoặc GEMINI_API_KEY trong secrets. Không ghi khóa vào file.
// Body chat: { "messages": [{ "role": "user"|"assistant", "content": "..." }] }
// Body một câu, cho cron: { "question": "..." }
// Body nhúng: { "action": "embed", "niche_id": "...", "content": "..." }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Supabase: {
  ai: {
    Session: new (name: string) => {
      run: (input: string, opts: { mean_pool: boolean; normalize: boolean }) => Promise<number[]>;
    };
  };
};

const RULE = "Trả lời tiếng Việt. Chỉ dùng JSON được đưa. Không bịa lượng tìm kiếm, độ cạnh tranh, doanh số hay xu hướng. Số nào không có thì nói chưa có trong bảng. Không khuyên đầu tư.";

function chatMessages(body: { messages?: unknown; question?: unknown }): { role: "user" | "assistant"; content: string }[] {
  const messages: { role: "user" | "assistant"; content: string }[] = [];
  const raw = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as { role?: unknown; content?: unknown };
    const role = row.role === "assistant" ? "assistant" : row.role === "user" ? "user" : "";
    const content = String(row.content ?? "").trim().slice(0, 2000);
    if (role && content) messages.push({ role, content });
  }
  if (messages.length === 0) {
    const question = String(body.question ?? "").trim().slice(0, 2000);
    if (question) messages.push({ role: "user", content: question });
  }
  return messages;
}

async function answer(messages: { role: string; content: string }[], matches: unknown): Promise<string> {
  const openai = Deno.env.get("OPENAI_API_KEY");
  const gemini = Deno.env.get("GEMINI_API_KEY");
  const prior = messages.slice(0, -1);
  const user = \`Dữ liệu:\\n\${JSON.stringify(matches)}\\nCâu hỏi: \${messages[messages.length - 1].content}\`;
  if (openai) {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: \`Bearer \${openai}\`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [{ role: "system", content: RULE }, ...prior, { role: "user", content: user }],
      }),
    });
    const body = await res.json();
    return body.choices?.[0]?.message?.content ?? "OpenAI không trả lời.";
  }
  if (gemini) {
    const history = prior.map((item) => item.role + ": " + item.content).join("\\n");
    const res = await fetch(\`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=\${gemini}\`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: RULE + "\\n" + history + "\\n" + user }] }] }),
    });
    const body = await res.json();
    return body.candidates?.[0]?.content?.parts?.[0]?.text ?? "Gemini không trả lời.";
  }
  return "Chưa đặt OPENAI_API_KEY hay GEMINI_API_KEY. Bên dưới là các ngách gần nhất, chưa viết lại bằng LLM.";
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const body = await req.json();
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const session = new Supabase.ai.Session("gte-small");

  if (body.action === "embed") {
    const content = String(body.content ?? "").slice(0, 8000);
    const nicheId = String(body.niche_id ?? "");
    if (!content || !nicheId) return Response.json({ error: "Thiếu niche_id hoặc content" }, { status: 400 });
    const embedding = Array.from(await session.run(content, { mean_pool: true, normalize: true })).slice(0, 384);
    const { error } = await supabase.from("embeddings").insert({ niche_id: nicheId, source: "gte-small", content, embedding });
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  const messages = chatMessages(body);
  const question = [...messages].reverse().find((item) => item.role === "user")?.content ?? "";
  if (!question) return Response.json({ error: "Thiếu câu hỏi." }, { status: 400 });
  const embedding = Array.from(await session.run(question, { mean_pool: true, normalize: true })).slice(0, 384);
  const { data, error } = await supabase.rpc("match_niches", { query_embedding: embedding, match_count: 5 });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const text = await answer(messages, data ?? []);
  return Response.json({ answer: text, matches: data ?? [] });
});
`;

export const DUBASE_PAGE = `// app/hoi-ngach/page.tsx
// Frontend hoàn chỉnh cho hàm dubase-chat.
// Khóa anon là khóa công khai. Không dán service role vào file này.
// .env.local
// NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
// NEXT_PUBLIC_SUPABASE_ANON_KEY=khóa_anon

"use client";

import { FormEvent, KeyboardEvent, useState } from "react";

type Match = { niche_id: string; name: string; content: string; distance: number };
type Turn = { role: "user" | "assistant"; content: string; matches: Match[] };
type Reply = { answer?: string; matches?: Match[]; error?: string };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const EXAMPLES = [
  "Ngách nào đang lên trong tháng 10?",
  "Ngách nào có ghi chú về độ cạnh tranh?",
  "Đánh giá nào thấp trong bảng?",
];

function endpoint(): string {
  return url.replace(/\\/$/, "") + "/functions/v1/dubase-chat";
}

function distanceLabel(value: number): string {
  return Number.isFinite(value) ? value.toFixed(3) : "—";
}

export default function HoiNgachPage() {
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = Boolean(url && anon);

  async function send(text: string) {
    const content = text.trim().slice(0, 2000);
    if (!content || busy) return;
    if (!ready) {
      setError("Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY trong .env.local.");
      return;
    }
    const history = [...turns, { role: "user" as const, content, matches: [] }].slice(-8);
    setTurns(history);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const res = await fetch(endpoint(), {
        method: "POST",
        headers: {
          Authorization: "Bearer " + anon,
          apikey: anon,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: history.map((item) => ({ role: item.role, content: item.content })) }),
      });
      const body = (await res.json()) as Reply;
      if (!res.ok) {
        setError(body.error || "Hàm trả " + res.status);
        return;
      }
      setTurns((current) => [
        ...current,
        { role: "assistant", content: body.answer || "Hàm không viết câu trả lời.", matches: body.matches ?? [] },
      ]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không gọi được dubase-chat.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif", color: "#17211b" }}>
      <p style={{ letterSpacing: "0.08em", textTransform: "uppercase", color: "#667", fontSize: 12 }}>Dubase</p>
      <h1 style={{ fontSize: 32, lineHeight: 1.15, margin: "8px 0" }}>Hỏi ngách</h1>
      <p style={{ color: "#445", lineHeight: 1.55, marginTop: 0 }}>
        Trang này chỉ gọi hàm dubase-chat. Hàm tìm ngách gần câu hỏi trong pgvector rồi trả lời từ đúng các dòng đó.
      </p>
      <ol style={{ display: "grid", gap: 8, padding: 0, listStyle: "none" }}>
        <li style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}><b>1. Có dữ liệu.</b> Chạy file SQL, bật pgvector, rồi nhập ngách.</li>
        <li style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}><b>2. Có hàm.</b> Triển khai supabase/functions/dubase-chat rồi điền URL và khóa anon vào .env.local.</li>
        <li style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12 }}><b>3. Hỏi.</b> Trang hiện câu trả lời và các ngách hàm tìm được. Không tự điền số.</li>
      </ol>
      {!ready ? <p style={{ color: "#8a1f1f" }}>Chưa có URL hoặc khóa anon trong .env.local.</p> : <p style={{ color: "#667", fontSize: 13 }}>Đang gọi {endpoint()}</p>}
      {turns.length === 0 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {EXAMPLES.map((item) => (
            <button key={item} type="button" onClick={() => void send(item)} disabled={busy} style={{ minHeight: 44, padding: "8px 12px", textAlign: "left" }}>
              {item}
            </button>
          ))}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {turns.map((turn, index) => (
            <article key={turn.role + index} style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, background: turn.role === "assistant" ? "#f6f7f6" : "#fff" }}>
              <strong>{turn.role === "user" ? "Bạn" : "Dubase"}</strong>
              <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{turn.content}</p>
              {turn.matches.length ? (
                <ul style={{ display: "grid", gap: 8, padding: 0, listStyle: "none" }}>
                  {turn.matches.map((item) => (
                    <li key={item.niche_id + item.content.slice(0, 24)} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12, background: "#fff" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                        <b>{item.name}</b>
                        <span style={{ color: "#667", fontSize: 12 }}>khoảng cách {distanceLabel(Number(item.distance))}</span>
                      </div>
                      {item.content ? <p style={{ margin: "8px 0 0", color: "#333" }}>{item.content.slice(0, 500)}</p> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      )}
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 12, marginTop: 16 }}>
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown} rows={3} maxLength={2000} placeholder="Hỏi một ngách trong bảng của bạn" style={{ width: "100%", font: "inherit", padding: 12 }} />
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={busy || !draft.trim()} style={{ height: 44, padding: "0 16px" }}>{busy ? "Đang hỏi…" : "Hỏi"}</button>
          {turns.length > 0 ? <button type="button" onClick={() => { setTurns([]); setError(""); }} style={{ height: 44, padding: "0 16px" }}>Xóa hội thoại</button> : null}
        </div>
        <p style={{ color: "#667", fontSize: 12, margin: 0 }}>Enter để gửi. Shift+Enter để xuống dòng. Hội thoại gửi tối đa 8 lượt gần nhất.</p>
      </form>
      {error ? <p style={{ color: "#8a1f1f" }}>{error}</p> : null}
    </main>
  );
}
`;

export const DUBASE_N8N = `{
  "name": "Dubase mỗi tháng",
  "nodes": [
    {
      "parameters": { "rule": { "interval": [{ "field": "months", "monthsInterval": 1 }] } },
      "name": "Mỗi tháng",
      "type": "n8n-nodes-base.scheduleTrigger",
      "typeVersion": 1.2,
      "position": [0, 0]
    },
    {
      "parameters": {
        "method": "POST",
        "url": "https://PROJECT_REF.supabase.co/functions/v1/dubase-chat",
        "sendHeaders": true,
        "headerParameters": { "parameters": [{ "name": "Authorization", "value": "Bearer YOUR_KEY" }, { "name": "Content-Type", "value": "application/json" }] },
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "={\\"action\\":\\"ask\\",\\"question\\":\\"Ngách nào có dữ liệu mới trong tháng này?\\"}"
      },
      "name": "Hỏi Dubase",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.2,
      "position": [280, 0]
    }
  ],
  "connections": { "Mỗi tháng": { "main": [[{ "node": "Hỏi Dubase", "type": "main", "index": 0 }]] } }
}
`;
