import { useEffect, useMemo, useState } from "react";
import { askDuprompt } from "@/lib/duprompt-api";
import { MODS, RULES, TECH, TEMPLATES, blankState, buildPrompt, cleanState, fillVars, grade, lettersOf, scoreState, varNames, type Lang, type PromptState, type Style } from "@/lib/duprompt";

const DRAFT = "honamduy-duprompt";
const LIB = "honamduy-duprompt-lib";
type Face = "soan" | "mau" | "thuvien" | "camnang";
type LibItem = { id: string; title: string; at: number; kind: "form"; state: PromptState; style: Style; lang: Lang } | { id: string; title: string; at: number; kind: "text"; text: string };
type Lab = { score?: number; verdict?: string; strengths?: string[]; weaknesses?: string[]; fixes?: string[]; prompt?: string; changes?: string[]; text?: string };

function loadDraft(): PromptState {
  if (typeof window === "undefined") return blankState();
  try {
    return cleanState(JSON.parse(localStorage.getItem(DRAFT) || "{}"));
  } catch {
    return blankState();
  }
}

function loadLib(): LibItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = JSON.parse(localStorage.getItem(LIB) || "[]") as LibItem[];
    return Array.isArray(raw) ? raw.filter((item) => item && typeof item.id === "string").slice(0, 24) : [];
  } catch {
    return [];
  }
}

export function DupromptDesk() {
  const [face, setFace] = useState<Face>("soan");
  const [mod, setMod] = useState(0);
  const [state, setState] = useState<PromptState>(blankState);
  const [style, setStyle] = useState<Style>("xml");
  const [lang, setLang] = useState<Lang>("vi");
  const [vars, setVars] = useState<Record<string, string>>({});
  const [ready, setReady] = useState(false);
  const [library, setLibrary] = useState<LibItem[]>([]);
  const [title, setTitle] = useState("");
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [lab, setLab] = useState<Lab | null>(null);

  useEffect(() => {
    setState(loadDraft());
    setLibrary(loadLib());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(DRAFT, JSON.stringify(state));
  }, [state, ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LIB, JSON.stringify(library));
  }, [library, ready]);

  const prompt = useMemo(() => buildPrompt(state, style, lang), [state, style, lang]);
  const filled = useMemo(() => fillVars(prompt, vars), [prompt, vars]);
  const names = useMemo(() => varNames(prompt), [prompt]);
  const scored = useMemo(() => scoreState(state), [state]);
  const current = MODS[mod];

  function setText(key: keyof PromptState, value: string) {
    setState((item) => ({ ...item, [key]: value }));
  }

  function toggleChip(key: keyof PromptState, value: string, single?: boolean) {
    setState((item) => {
      if (single) return { ...item, [key]: item[key] === value ? "" : value };
      const list = Array.isArray(item[key]) ? [...(item[key] as string[])] : [];
      const next = list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
      return { ...item, [key]: next };
    });
  }

  function saveLib(item: LibItem) {
    setLibrary((list) => [item, ...list.filter((entry) => entry.id !== item.id)].slice(0, 24));
    setNote("Đã lưu vào thư viện trên máy này.");
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNote("Đã sao chép.");
    } catch {
      setNote("Trình duyệt không cho sao chép.");
    }
  }

  function download(text: string, name: string) {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40) || "duprompt"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function run(mode: "frame" | "run" | "critique" | "upgrade") {
    setBusy(mode);
    setNote("");
    try {
      const result = await askDuprompt({ data: { mode, idea, prompt: filled || prompt } });
      if (mode === "frame" && result && "state" in result && result.state) {
        setState(cleanState(result.state));
        setMod(0);
        setNote("Đã dựng khung. Đi qua từng chữ cái để sửa.");
      } else {
        setLab(result as Lab);
      }
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không gọi được.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="grid gap-4">
      <div>
        <p className="text-xs text-subtle">DUPROMPT · Direction User Persona Reference Output Method Pitfalls Test</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">Duprompt</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Viết prompt theo 8 mô-đun, đo chất lượng ngay trên máy. Phòng thử chỉ gọi Grok khi môi trường có khóa. Không có khóa thì không bịa câu trả lời.</p>
      </div>
      <div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Duprompt">
        {([["soan", "Soạn"], ["mau", "Mẫu"], ["thuvien", "Thư viện"], ["camnang", "Cẩm nang"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={face === id} className={face === id ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm text-muted"} onClick={() => setFace(id)}>{label}</button>
        ))}
      </div>

      {face === "soan" ? (
        <div className="grid gap-4">
          <div className="flex gap-1 overflow-x-auto" aria-label="Các mô-đun">
            {MODS.map((item, index) => (
              <button key={`${item.en}-${index}`} type="button" aria-current={mod === index ? "step" : undefined} className={mod === index ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-semibold text-bg" : "h-11 shrink-0 rounded-lg border border-border px-3 text-sm"} onClick={() => setMod(index)}>{item.L} {item.vi}</button>
            ))}
          </div>
          <section className="grid gap-3 rounded-xl border border-border p-3">
            <h3 className="text-lg font-semibold">{current.en} · {current.vi}</h3>
            <p className="text-sm text-muted">{current.q} {current.desc}</p>
            {mod === 0 ? (
              <div className="grid gap-2 rounded-lg bg-surface p-3">
                <p className="text-sm text-muted">Chỉ có ý tưởng thô? Viết vài dòng, Grok dựng 8 mô-đun để bạn sửa.</p>
                <textarea value={idea} onChange={(event) => setIdea(event.target.value)} rows={3} placeholder="Ví dụ: tôi cần AI viết mô tả sản phẩm cho cửa hàng cà phê, khách là dân văn phòng" className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
                <button type="button" disabled={busy !== ""} className="h-11 justify-self-start rounded-lg bg-fg px-3 text-sm font-medium text-bg disabled:opacity-50" onClick={() => void run("frame")}>{busy === "frame" ? "Đang dựng" : "Dựng khung bằng Grok"}</button>
              </div>
            ) : null}
            {current.fields.map((field) => {
              if (field.t === "text" || field.t === "area") {
                const value = String(state[field.k] ?? "");
                return (
                  <label key={field.k} className="grid gap-1 text-sm">
                    {field.label}
                    {field.t === "text" ? <input value={value} placeholder={field.ph} onChange={(event) => setText(field.k, event.target.value)} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" /> : <textarea value={value} rows={field.tall ? 6 : 3} placeholder={field.ph} onChange={(event) => setText(field.k, event.target.value)} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />}
                  </label>
                );
              }
              if (field.t === "chips") {
                const selected = field.single ? [String(state[field.k] ?? "")] : (state[field.k] as string[]);
                return (
                  <div key={field.k} className="grid gap-2">
                    <p className="text-sm font-medium">{field.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {field.opts.map((option) => (
                        <button key={option} type="button" aria-pressed={selected.includes(option)} className={selected.includes(option) ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => toggleChip(field.k, option, field.single)}>{option}</button>
                      ))}
                    </div>
                  </div>
                );
              }
              if (field.t === "tech") {
                return (
                  <div key="tech" className="grid gap-2">
                    <p className="text-sm font-medium">{field.label}</p>
                    {TECH.map((item) => (
                      <button key={item.k} type="button" aria-pressed={state.tech.includes(item.k)} className={state.tech.includes(item.k) ? "rounded-lg border border-fg bg-surface px-3 py-2 text-left text-sm" : "rounded-lg border border-border px-3 py-2 text-left text-sm"} onClick={() => toggleChip("tech", item.k)}>
                        <span className="font-medium">{item.n}</span>
                        <span className="mt-0.5 block text-muted">{item.d}</span>
                      </button>
                    ))}
                  </div>
                );
              }
              return (
                <div key="examples" className="grid gap-2">
                  <p className="text-sm font-medium">{field.label}</p>
                  {state.examples.map((example, index) => (
                    <div key={index} className="grid gap-2 rounded-lg border border-dashed border-border p-2">
                      <div className="flex items-center justify-between text-sm"><span>Ví dụ {index + 1}</span><button type="button" className="h-11 px-2 text-down" onClick={() => setState((item) => ({ ...item, examples: item.examples.filter((_, at) => at !== index) }))}>Xóa</button></div>
                      <textarea value={example.in} rows={2} placeholder="Đầu vào mẫu" onChange={(event) => setState((item) => ({ ...item, examples: item.examples.map((row, at) => at === index ? { ...row, in: event.target.value } : row) }))} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
                      <textarea value={example.out} rows={2} placeholder="Đầu ra mong muốn" onChange={(event) => setState((item) => ({ ...item, examples: item.examples.map((row, at) => at === index ? { ...row, out: event.target.value } : row) }))} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
                    </div>
                  ))}
                  <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => setState((item) => ({ ...item, examples: [...item.examples, { in: "", out: "" }].slice(0, 4) }))}>Thêm ví dụ</button>
                </div>
              );
            })}
            <div className="flex flex-wrap gap-2">
              {mod > 0 ? <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => setMod(mod - 1)}>Quay lại: {MODS[mod - 1].vi}</button> : null}
              {mod < 7 ? <button type="button" className="h-11 rounded-lg bg-fg px-3 text-sm font-medium text-bg" onClick={() => setMod(mod + 1)}>Tiếp theo: {MODS[mod + 1].vi}</button> : null}
            </div>
          </section>

          <section className="grid gap-3 rounded-xl border border-border p-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-semibold">{scored.score} · {grade(scored.score)}</h3>
              <p className="text-xs text-subtle">{prompt ? `${prompt.trim().split(/\s+/).length} từ` : "Chưa có prompt"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([["xml", "XML"], ["md", "Markdown"], ["plain", "Văn bản"]] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={style === id} className={style === id ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => setStyle(id)}>{label}</button>
              ))}
              {([["vi", "VI"], ["en", "EN"]] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={lang === id} className={lang === id ? "h-11 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 rounded-full border border-border px-3 text-sm"} onClick={() => setLang(id)}>{label}</button>
              ))}
            </div>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-xs leading-relaxed">{prompt || "Bắt đầu bằng nhiệm vụ ở chữ D. Prompt sẽ hiện ở đây."}</pre>
            {names.length > 0 ? (
              <div className="grid gap-2">
                <p className="text-sm font-medium">Biến trong prompt</p>
                {names.map((name) => (
                  <label key={name} className="grid gap-1 text-sm">
                    {`{{${name}}}`}
                    <input value={vars[name] || ""} onChange={(event) => setVars((current) => ({ ...current, [name]: event.target.value }))} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
                  </label>
                ))}
              </div>
            ) : null}
            <ul className="grid gap-1 text-sm">
              {scored.checks.map((item) => (
                <li key={item.label}>
                  <button type="button" className={item.ok ? "text-left text-muted" : "text-left underline"} onClick={() => setMod(item.module)}>{item.ok ? "Đạt" : "Thiếu"} · {item.label}{item.tip ? "" : ` · ${item.points}`}</button>
                </li>
              ))}
            </ul>
            {scored.vague.length > 0 ? <p className="text-sm text-down">Từ mơ hồ: {scored.vague.join(", ")}. Trừ {Math.min(9, scored.vague.length * 3)} điểm.</p> : null}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="h-11 rounded-lg bg-fg px-3 text-sm font-medium text-bg" onClick={() => void copy(filled || prompt)}>Sao chép</button>
              <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => download(filled || prompt, title || state.task || "duprompt")}>Tải .md</button>
            </div>
            <div className="flex gap-2">
              <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Tên để lưu" className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              <button type="button" className="h-11 shrink-0 rounded-lg border border-border px-3 text-sm" onClick={() => saveLib({ id: crypto.randomUUID(), title: title.trim() || state.task.split("\n")[0].slice(0, 50) || "Prompt", at: Date.now(), kind: "form", state, style, lang })}>Lưu thư viện</button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy !== ""} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void run("run")}>{busy === "run" ? "Đang chạy" : "Chạy thử"}</button>
              <button type="button" disabled={busy !== ""} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void run("critique")}>{busy === "critique" ? "Đang chấm" : "Chấm chuyên sâu"}</button>
              <button type="button" disabled={busy !== ""} className="h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-50" onClick={() => void run("upgrade")}>{busy === "upgrade" ? "Đang nâng" : "Nâng cấp"}</button>
            </div>
            {lab?.text ? <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-xs">{lab.text}</pre> : null}
            {typeof lab?.score === "number" ? (
              <div className="grid gap-2 text-sm">
                <p className="font-medium">Điểm chuyên sâu: {lab.score}/100</p>
                {lab.verdict ? <p>{lab.verdict}</p> : null}
                <List title="Điểm mạnh" items={lab.strengths} />
                <List title="Điểm yếu" items={lab.weaknesses} />
                <List title="Sửa ngay" items={lab.fixes} />
              </div>
            ) : null}
            {lab?.prompt ? (
              <div className="grid gap-2 text-sm">
                <p className="font-medium">Phiên bản nâng cấp</p>
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 text-xs">{lab.prompt}</pre>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="h-11 rounded-lg bg-fg px-3 text-sm text-bg" onClick={() => void copy(lab.prompt || "")}>Sao chép bản này</button>
                  <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => saveLib({ id: crypto.randomUUID(), title: `Nâng cấp: ${(state.task || "prompt").split("\n")[0].slice(0, 40)}`, at: Date.now(), kind: "text", text: lab.prompt || "" })}>Lưu bản nâng cấp</button>
                </div>
                <List title="Đã thay đổi" items={lab.changes} />
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      {face === "mau" ? (
        <ul className="grid gap-3">
          {TEMPLATES.map((item) => (
            <li key={item.name} className="grid gap-2 rounded-xl border border-border p-3">
              <h3 className="font-semibold">{item.name}</h3>
              <p className="text-sm text-muted">{item.detail}</p>
              <p className="font-mono text-xs tracking-widest text-subtle">{lettersOf(cleanState(item.state))}</p>
              <button type="button" className="h-11 justify-self-start rounded-lg bg-fg px-3 text-sm font-medium text-bg" onClick={() => { setState(cleanState(item.state)); setVars({}); setMod(0); setFace("soan"); setNote(`Đã nạp mẫu ${item.name}.`); }}>Dùng mẫu này</button>
            </li>
          ))}
        </ul>
      ) : null}

      {face === "thuvien" ? (
        library.length === 0 ? <p className="text-sm text-muted">Thư viện còn trống. Soạn một prompt rồi bấm Lưu thư viện.</p> : (
          <ul className="grid gap-3">
            {library.map((item) => {
              const text = item.kind === "text" ? item.text : buildPrompt(item.state, item.style, item.lang);
              return (
                <li key={item.id} className="grid gap-2 rounded-xl border border-border p-3 text-sm">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-muted">{item.kind === "text" ? "Bản nâng cấp" : "Soạn theo khung"} · {new Date(item.at).toLocaleDateString("vi-VN")}</p>
                  <p className="line-clamp-4 text-muted">{text.slice(0, 240)}</p>
                  <div className="flex flex-wrap gap-2">
                    {item.kind === "form" ? <button type="button" className="h-11 rounded-lg bg-fg px-3 text-sm text-bg" onClick={() => { setState(item.state); setStyle(item.style); setLang(item.lang); setMod(0); setFace("soan"); }}>Mở để sửa</button> : null}
                    <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copy(text)}>Sao chép</button>
                    <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => download(text, item.title)}>Tải .md</button>
                    <button type="button" className="h-11 px-2 text-sm text-down" onClick={() => setLibrary((list) => list.filter((entry) => entry.id !== item.id))}>Xóa</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : null}

      {face === "camnang" ? (
        <div className="grid gap-4">
          <p className="text-sm leading-relaxed text-muted">Prompt tốt không phải là prompt dài, mà là prompt không bắt AI phải đoán. DUPROMPT gom mọi thứ AI cần biết vào 8 mô-đun.</p>
          <section className="grid gap-3">
            <h3 className="font-semibold">8 mô-đun</h3>
            {MODS.map((item, index) => (
              <p key={`${item.en}-${index}`} className="text-sm"><span className="font-semibold">{item.L} {item.en}, {item.vi}.</span> {item.q} {item.desc}</p>
            ))}
          </section>
          <section className="grid gap-2">
            <h3 className="font-semibold">Bảy nguyên tắc</h3>
            <ol className="grid list-decimal gap-2 pl-5 text-sm">
              {RULES.map(([title, body]) => <li key={title}><span className="font-medium">{title}.</span> <span className="text-muted">{body}</span></li>)}
            </ol>
          </section>
          <section className="grid gap-2">
            <h3 className="font-semibold">Khi nào bật kỹ thuật nâng cao</h3>
            {TECH.map((item) => (
              <p key={item.k} className="text-sm"><span className="font-medium">{item.n}.</span> {item.d}. Dùng khi {item.use}.</p>
            ))}
          </section>
        </div>
      ) : null}
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}

function List({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="font-medium">{title}</p>
      <ul className="mt-1 list-disc pl-5">{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );
}
