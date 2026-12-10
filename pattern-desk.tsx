import { useEffect, useRef, useState } from "react";
import { DENSITIES, DIFFUSION_PY, IDEAS, MCP_CONFIG, MOODS, PALETTES, PRODUCTS, RECRAFT_NOTE, SCHEMES, SCALES, STYLES, TEXTILE_NOTE, schemeHex, type DensityId, type MoodId, type ProductId, type ScaleId, type StyleId } from "@/lib/pattern-data";
import { TILE, downloadBlob, paintSample, paintTile, patternSvg, seamScore, type DrawSpec } from "@/lib/pattern-draw";

type Face = "diff" | "textile" | "api";

function Chip({ on, children, onClick }: { on: boolean; children: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} className={on ? "h-11 shrink-0 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 shrink-0 rounded-full border border-border bg-bg px-3 text-sm"} onClick={onClick}>
      {children}
    </button>
  );
}

function CodeBlock({ title, code }: { title: string; code: string }) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{title}</p>
      <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-bg p-3 text-xs leading-relaxed whitespace-pre-wrap">{code}</pre>
    </div>
  );
}

export function PatternDesk() {
  const [face, setFace] = useState<Face>("diff");
  const [api, setApi] = useState<"forge" | "recraft">("forge");
  const [prompt, setPrompt] = useState("hoa nhỏ trên nền sáng");
  const [seed, setSeed] = useState(7);
  const [style, setStyle] = useState<StyleId>("floral");
  const [hex, setHex] = useState<string[]>(schemeHex("muted"));
  const [density, setDensity] = useState<DensityId>("medium");
  const [scale, setScale] = useState<ScaleId>("medium");
  const [weave, setWeave] = useState<"regular" | "irregular">("regular");
  const [product, setProduct] = useState<ProductId>("fabric");
  const [mood, setMood] = useState<MoodId>("calm");
  const [preview, setPreview] = useState("");
  const [seam, setSeam] = useState<number | null>(null);
  const [svg, setSvg] = useState("");
  const [note, setNote] = useState("");
  const [codeFace, setCodeFace] = useState<Face | null>(null);
  const tileRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function spec(family: DrawSpec["family"], picked?: StyleId): DrawSpec {
    return { prompt, seed, style: picked, hex, density, scale, family };
  }

  function showCanvas() {
    const canvas = tileRef.current;
    if (!canvas) return;
    setPreview(canvas.toDataURL("image/png"));
    setSeam(seamScore(canvas));
  }

  function drawFamily(family: DrawSpec["family"], picked?: StyleId, nextSeed = seed) {
    const canvas = tileRef.current;
    if (!canvas) return;
    paintTile(canvas, { ...spec(family, picked), seed: nextSeed });
    showCanvas();
    setNote("");
  }

  function bump(family: DrawSpec["family"], picked?: StyleId) {
    const next = seed + 1;
    setSeed(next);
    drawFamily(family, picked, next);
  }

  useEffect(() => {
    drawFamily("diffusion");
    // first paint only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSample(next: File | undefined) {
    if (!next) return;
    if (next.type !== "image/jpeg" && next.type !== "image/png") {
      setNote("Chọn JPG hoặc PNG.");
      return;
    }
    const canvas = tileRef.current;
    if (!canvas) return;
    try {
      await paintSample(canvas, next, weave === "irregular");
      showCanvas();
      setNote("Đã ghép mép mẫu. Không phải IP-Adapter.");
    } catch {
      setNote("Không đọc được ảnh.");
    }
  }

  function onSvg() {
    const text = patternSvg(spec("forge", style));
    setSvg(text);
    setNote("");
  }

  async function copyText(text: string, ok: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNote(ok);
    } catch {
      setNote("Trình duyệt không cho chép.");
    }
  }

  async function downloadNotebook(url: string, filename: string, pairs: Record<string, string>) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("missing");
      const nb = (await res.json()) as { cells?: { source?: string | string[] }[] };
      let hits = 0;
      for (const item of nb.cells ?? []) {
        const src = Array.isArray(item.source) ? item.source.join("") : item.source ?? "";
        let next = src;
        for (const [token, value] of Object.entries(pairs)) {
          if (!next.includes(token)) continue;
          hits += 1;
          next = next.replaceAll(token, value);
        }
        const lines = next.split("\n");
        item.source = lines.map((line, index) => (index < lines.length - 1 ? `${line}\n` : line));
      }
      if (hits < Object.keys(pairs).length) throw new Error("token");
      downloadBlob(filename, new Blob([JSON.stringify(nb)], { type: "application/x-ipynb+json" }));
      setNote("Đã tải notebook. Jupyter trên máy có GPU, hoặc Colab: File → Upload notebook, Runtime → GPU.");
    } catch {
      setNote("Không tải được notebook.");
    }
  }

  function savePng() {
    const canvas = tileRef.current;
    if (!canvas || !preview) return;
    canvas.toBlob((blob) => {
      if (blob) downloadBlob("hoa-van-o.png", blob);
    });
  }

  const ideas = IDEAS[product];
  const palettes = PALETTES[mood];
  const showRaster = !(face === "api" && api === "recraft");

  return (
    <div className="grid gap-4">
      <div className="grid gap-1 rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Cách tạo hình">
        {(
          [
            ["diff", "Text Pattern Diffusion"],
            ["textile", "Textile Generation"],
            ["api", "Giải pháp API"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={face === id} className={face === id ? "min-h-11 rounded-lg bg-fg px-3 py-2 text-left text-sm font-medium text-bg" : "min-h-11 rounded-lg px-3 py-2 text-left text-sm text-muted"} onClick={() => setFace(id)}>
            {label}
          </button>
        ))}
      </div>

      {showRaster ? (
        <div className="grid gap-2">
          <canvas ref={tileRef} width={TILE} height={TILE} className="h-28 w-28 rounded-lg border border-border" />
          {preview ? (
            <>
              <div className="h-56 w-full rounded-lg border border-border" style={{ backgroundImage: `url(${preview})`, backgroundSize: "128px" }} role="img" aria-label="Ô lặp ốp kín" />
              <p className="text-xs text-subtle">{seam !== null && seam <= 1.05 ? "Mép khít khi ốp." : "Mép còn thấy khi ốp."}</p>
              <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={savePng}>
                Tải ô PNG
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <canvas ref={tileRef} width={TILE} height={TILE} className="hidden" />
      )}

      {face === "diff" ? (
        <section className="grid gap-4 rounded-xl border border-border bg-surface p-4">
          <div>
            <h2 className="text-lg font-semibold">Text Pattern Diffusion</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Mã suy luận nằm trên Hugging Face, model <a className="underline" href="https://huggingface.co/Arrexel/pattern-diffusion" target="_blank" rel="noreferrer">Arrexel/pattern-diffusion</a> của Alex Reid, giấy phép Apache 2.0. Đây là Stable Diffusion 2, train trên khoảng 6,8 triệu hoa văn lặp. Máy có GPU chạy bằng <span className="text-fg">diffusers</span> và <span className="text-fg">torch</span>: float16, CUDA, lịch DDPM, 50 bước, ảnh 1024×1024.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              80% bước đầu cuộn latent nửa ô (ở 1024px là <span className="text-fg">shifts=(64, 64)</span>). 20% bước cuối mới bật padding vòng trên UNet và VAE. Model không viết được chữ, sinh vật dễ sai tay chân, caro đơn giản cũng lệch.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Nút Tạo ô lặp chỉ vẽ xem trước trên trang, vì trang không có GPU. Nút Tải notebook ghi mô tả hiện tại vào file. Mở bằng Jupyter trên máy có GPU NVIDIA hoặc Apple, notebook tự tải weight. Không có GPU thì đưa file lên Colab, chọn Runtime → GPU.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Mô tả</span>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={3} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={() => drawFamily("diffusion")}>
              Tạo ô lặp
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => bump("diffusion")}>
              Đổi hạt
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void downloadNotebook("/pattern-diffusion.ipynb", "hoa-van-diffusion.ipynb", { __HONAMDUY_PROMPT_JSON__: JSON.stringify(prompt), __HONAMDUY_SEED_JSON__: JSON.stringify(seed) })}>
              Tải notebook
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => setCodeFace((on) => (on === "diff" ? null : "diff"))}>
              {codeFace === "diff" ? "Ẩn mã Python" : "Xem mã Python"}
            </button>
          </div>
          {codeFace === "diff" ? (
            <>
              <CodeBlock title="Mẫu suy luận, theo model card" code={DIFFUSION_PY} />
              <p className="text-xs text-subtle">Mã trong notebook tự chọn CUDA, GPU Apple hoặc CPU, và tải weight. Bản chép dưới đây là phần suy luận, chưa gồm ô cài thư viện.</p>
              <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => void copyText(DIFFUSION_PY, "Đã chép mã Python.")}>
                Chép mã Python
              </button>
            </>
          ) : null}
        </section>
      ) : null}

      {face === "textile" ? (
        <section className="grid gap-4 rounded-xl border border-border bg-surface p-4">
          <div>
            <h2 className="text-lg font-semibold">Textile Generation</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Luận văn thạc sĩ Kỹ thuật máy tính tại UNIBO, giấy phép GPL-2.0. Toàn bộ code nằm trong Jupyter Notebook trên <a className="underline" href="https://github.com/federicadigiaimo/textile-generation" target="_blank" rel="noreferrer">federicadigiaimo/textile-generation</a>.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              <span className="text-fg">main_regular.ipynb</span> cho hoa văn hình học: mẫu 256 trên khung 512, nhân latent từ khoảng 60% bước. <span className="text-fg">main_irregular.ipynb</span> cho hoa văn hữu cơ: mẫu 512 trên khung 1024, không nhân latent. Cả hai dùng Stable Diffusion 1.5, VAE ft-mse và IP-Adapter.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Nút Vẽ nhánh này chỉ xem trước trên trang. Notebook tải <span className="text-fg">sd-legacy/stable-diffusion-inpainting</span>, <span className="text-fg">stabilityai/sd-vae-ft-mse</span> và <span className="text-fg">h94/IP-Adapter</span>, rồi chạy đúng nhánh đang chọn trên GPU máy bạn hoặc Colab (Runtime → GPU). Trên Colab, ô cuối hỏi ảnh. Trên máy, mở ô cuối và điền SAMPLE_PATH. Không có ảnh thì dừng.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip on={weave === "regular"} onClick={() => setWeave("regular")}>Hình học</Chip>
            <Chip on={weave === "irregular"} onClick={() => setWeave("irregular")}>Hữu cơ</Chip>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Mô tả</span>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={() => drawFamily(weave)}>
              Vẽ nhánh này
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => fileRef.current?.click()}>
              Chèn mẫu
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => bump(weave)}>
              Đổi hạt
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void downloadNotebook("/textile-generation.ipynb", "hoa-van-textile.ipynb", { __HONAMDUY_MODE_JSON__: JSON.stringify(weave), __HONAMDUY_PROMPT_JSON__: JSON.stringify(prompt), __HONAMDUY_SEED_JSON__: JSON.stringify(seed) })}>
              Tải notebook
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => setCodeFace((on) => (on === "textile" ? null : "textile"))}>
              {codeFace === "textile" ? "Ẩn ghi chú notebook" : "Xem ghi chú notebook"}
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(event) => { void onSample(event.target.files?.[0]); event.target.value = ""; }} />
          <p className="text-xs text-subtle">Chèn mẫu trên trang chỉ hòa mép để xem trước. Ảnh trong notebook mới là mẫu cho IP-Adapter.</p>
          {codeFace === "textile" ? <CodeBlock title="Hai notebook trong repo" code={TEXTILE_NOTE} /> : null}
        </section>
      ) : null}

      {face === "api" ? (
        <section className="grid gap-4 rounded-xl border border-border bg-surface p-4">
          <h2 className="text-lg font-semibold">Giải pháp API</h2>
          <div className="grid gap-1 rounded-lg border border-border p-1" role="tablist" aria-label="API">
            <button type="button" role="tab" aria-selected={api === "forge"} className={api === "forge" ? "min-h-11 rounded-md bg-fg px-3 text-sm font-medium text-bg" : "min-h-11 rounded-md px-3 text-sm text-muted"} onClick={() => setApi("forge")}>
              PatternForge (MCP)
            </button>
            <button type="button" role="tab" aria-selected={api === "recraft"} className={api === "recraft" ? "min-h-11 rounded-md bg-fg px-3 text-sm font-medium text-bg" : "min-h-11 rounded-md px-3 text-sm text-muted"} onClick={() => setApi("recraft")}>
              Recraft V4 Pro SVG
            </button>
          </div>
          {api === "forge" ? (
            <div className="grid gap-4">
              <p className="text-sm leading-relaxed text-muted">
                <a className="underline" href="https://www.npmjs.com/package/patternforge-create-mcp" target="_blank" rel="noreferrer">patternforge-create-mcp</a> 0.1.0 (MIT, tác giả Crawde) là máy chủ MCP kiểu stdio. Claude Desktop và các công cụ cùng kiểu gọi được. Trang web điện thoại không chạy tiến trình đó, nên gói không được cài vào app. Bạn chép cấu hình dưới đây vào Claude Desktop. Lệnh là <span className="text-fg">npx -y patternforge-create-mcp</span>.
              </p>
              <p className="text-sm leading-relaxed text-muted">
                Server gửi mô tả tới patternforge.art. Tài khoản miễn phí khoảng 3 ảnh mỗi ngày, sau đó gói Pro. Công cụ <span className="text-fg">generate_seamless_pattern</span> nhận prompt, 12 phong cách, 8 bảng màu, mật độ thưa/vừa/dày và cỡ nhỏ/vừa/lớn. Trang dùng đúng các lựa chọn đó để vẽ ô tại chỗ, không tiêu lượt của PatternForge.
              </p>
              <CodeBlock title="Cấu hình MCP cho Claude Desktop" code={MCP_CONFIG} />
              <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => void copyText(MCP_CONFIG, "Đã chép cấu hình MCP.")}>
                Chép cấu hình MCP
              </button>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">12 phong cách</legend>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {STYLES.map((item) => (
                    <Chip key={item.id} on={style === item.id} onClick={() => setStyle(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">8 bảng màu</legend>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {SCHEMES.map((item) => (
                    <Chip key={item.id} on={hex.join(",") === item.hex.join(",")} onClick={() => setHex([...item.hex])}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Mật độ</legend>
                <div className="flex flex-wrap gap-2">
                  {DENSITIES.map((item) => (
                    <Chip key={item.id} on={density === item.id} onClick={() => setDensity(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Cỡ họa tiết</legend>
                <div className="flex flex-wrap gap-2">
                  {SCALES.map((item) => (
                    <Chip key={item.id} on={scale === item.id} onClick={() => setScale(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <label className="grid gap-2">
                <span className="text-sm font-medium">Mô tả</span>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              </label>
              <button type="button" className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={() => drawFamily("forge", style)}>
                Tạo hoa văn
              </button>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Gợi ý theo đồ</legend>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {PRODUCTS.map((item) => (
                    <Chip key={item.id} on={product === item.id} onClick={() => setProduct(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <ul className="grid gap-2">
                {ideas.trending.slice(0, 3).map((idea) => (
                  <li key={idea}>
                    <button type="button" className="min-h-11 w-full rounded-lg border border-border px-3 py-2 text-left text-sm" onClick={() => setPrompt(idea)}>
                      {idea}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-subtle">{ideas.tips[0]}</p>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Bảng theo mood</legend>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {MOODS.map((item) => (
                    <Chip key={item.id} on={mood === item.id} onClick={() => setMood(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <ul className="grid gap-3">
                {palettes.map((palette) => (
                  <li key={palette.name}>
                    <button type="button" className="grid w-full gap-2 rounded-lg border border-border p-3 text-left" onClick={() => setHex([...palette.hex])}>
                      <span className="text-sm font-medium">{palette.name}</span>
                      <span className="flex gap-1">
                        {palette.hex.map((color) => (
                          <span key={color} className="h-8 flex-1 rounded-md border border-border" style={{ backgroundColor: color }} />
                        ))}
                      </span>
                      <span className="text-xs text-subtle">{palette.desc}. {palette.bestFor}.</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="grid gap-4">
              <p className="text-sm leading-relaxed text-muted">
                Recraft V4 Pro SVG tạo đồ họa vector từ chữ, sửa được như file Illustrator, khác ảnh raster. Có trên Cloudflare Workers AI (model <span className="text-fg">recraft/recraftv4-pro-vector</span>, khoảng 0,30 USD một ảnh) và Replicate (model <span className="text-fg">recraft-ai/recraft-v4-pro-svg</span>).
              </p>
              <p className="text-sm leading-relaxed text-muted">
                Trang không giữ khóa Cloudflare hay Replicate, nên không gửi mô tả đi. SVG dưới đây vẽ tại chỗ bằng thẻ pattern, tải về mở trong phần mềm vẽ. Không phải ảnh của Recraft.
              </p>
              <CodeBlock title="Chỗ gọi API" code={RECRAFT_NOTE} />
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Phong cách</legend>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {STYLES.map((item) => (
                    <Chip key={item.id} on={style === item.id} onClick={() => setStyle(item.id)}>{item.label}</Chip>
                  ))}
                </div>
              </fieldset>
              <label className="grid gap-2">
                <span className="text-sm font-medium">Mô tả</span>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              </label>
              <button type="button" className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg" onClick={onSvg}>
                Tạo SVG
              </button>
              {svg ? (
                <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="Hoa văn vector lặp" className="w-full rounded-lg border border-border" />
              ) : null}
              {svg ? (
                <button type="button" className="h-11 justify-self-start rounded-lg border border-border px-3 text-sm" onClick={() => downloadBlob("hoa-van.svg", new Blob([svg], { type: "image/svg+xml" }))}>
                  Tải SVG
                </button>
              ) : null}
            </div>
          )}
        </section>
      ) : null}
      {note ? <p className="text-sm text-muted">{note}</p> : null}
    </div>
  );
}
