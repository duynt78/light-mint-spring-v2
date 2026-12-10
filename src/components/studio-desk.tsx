import { useEffect, useRef, useState } from "react";
import { CLIP_SECONDS, clipPrompt, emptyBrief, FRAMES, LENGTHS, LANGS, NICHES, nicheHint, nicheLabel, PLATFORMS, RESOLUTIONS, scriptText, spokenText, TONES, VOICES, type Brief, type Clip, type FrameId, type ResolutionId, type Script, type VoiceId } from "@/lib/studio";
import { DupromptDesk } from "@/components/duprompt-desk";
import { PassGate } from "@/components/pass-gate";
import { readClip, speakLine, startClip, writeScript } from "@/lib/studio-api";

const STORE = "honamduy-studio";

type Desk = "script" | "video";
type Room = "duprompt" | "studio" | "lyrics" | "market";

function loadStore(): { scripts: Script[]; clips: Clip[] } {
  if (typeof window === "undefined") return { scripts: [], clips: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || "{}") as { scripts?: Script[]; clips?: Clip[] };
    return {
      scripts: Array.isArray(raw.scripts) ? raw.scripts.slice(0, 16) : [],
      clips: Array.isArray(raw.clips) ? raw.clips.slice(0, 8) : [],
    };
  } catch {
    return { scripts: [], clips: [] };
  }
}

function Chip({ on, children, onClick }: { on: boolean; children: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} className={on ? "h-11 shrink-0 rounded-full bg-fg px-3 text-sm text-bg" : "h-11 shrink-0 rounded-full border border-border bg-surface px-3 text-sm"} onClick={onClick}>
      {children}
    </button>
  );
}

export function StudioDesk() {
  const [desk, setDesk] = useState<Desk>("script");
  const [room, setRoom] = useState<Room>("studio");
  const [brief, setBrief] = useState<Brief>(emptyBrief);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [voiceId, setVoiceId] = useState<VoiceId>("eve");
  const [seconds, setSeconds] = useState<(typeof CLIP_SECONDS)[number]>(6);
  const [frame, setFrame] = useState<FrameId>("tiktok");
  const [resolution, setResolution] = useState<ResolutionId>("720p");
  const [sound, setSound] = useState(true);
  const [grade, setGrade] = useState(true);
  const [fade, setFade] = useState(false);
  const [zoom, setZoom] = useState(true);
  const [prompt, setPrompt] = useState("");
  const [promptDirty, setPromptDirty] = useState(false);
  const [image, setImage] = useState("");
  const [imageSize, setImageSize] = useState<{ w: number; h: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"write" | "speak" | "clip" | null>(null);
  const [note, setNote] = useState("");
  const [audio, setAudio] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadStore();
    setScripts(saved.scripts);
    setClips(saved.clips);
    setActiveId(saved.scripts[0]?.id ?? null);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify({ scripts, clips }));
  }, [scripts, clips, ready]);

  const script = scripts.find((item) => item.id === activeId) ?? null;
  const aspect = FRAMES.find((item) => item.id === frame)?.aspect ?? "9:16";
  const look = { sound, grade, fade, zoom };

  useEffect(() => {
    if (!script || promptDirty) return;
    setPrompt(clipPrompt(script, beatIndex, seconds, aspect, look));
  }, [script, beatIndex, seconds, aspect, sound, grade, fade, zoom, promptDirty]);

  function patchBrief(next: Partial<Brief>) {
    setBrief((current) => ({ ...current, ...next }));
  }

  function patchScript(next: Partial<Script>) {
    if (!script) return;
    setScripts((items) => items.map((item) => (item.id === script.id ? { ...item, ...next } : item)));
  }

  async function onWrite() {
    setBusy("write");
    setNote("");
    try {
      const draft = await writeScript({ data: brief });
      const next: Script = { ...brief, ...draft, id: crypto.randomUUID(), nicheLabel: draft.nicheLabel };
      setScripts((items) => [next, ...items.filter((item) => item.id !== next.id)].slice(0, 16));
      setActiveId(next.id);
      setBeatIndex(0);
      setPromptDirty(false);
      setDesk("script");
      requestAnimationFrame(() => document.getElementById("script-sheet")?.scrollIntoView({ block: "start" }));
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Có lỗi khi gọi Grok. Thử lại.");
    } finally {
      setBusy(null);
    }
  }

  async function onSpeak() {
    if (!script) return;
    const full = spokenText(script, -1);
    if (!full) {
      setNote("Chưa có lời để đọc.");
      return;
    }
    setBusy("speak");
    setNote(full.length > 4000 ? "Đọc phần đầu, vì lời dài hơn giới hạn một lượt." : "");
    try {
      const result = await speakLine({ data: { text: full.slice(0, 4000), voiceId, language: script.language } });
      setAudio(result.audio);
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không đọc được lời thoại.");
    } finally {
      setBusy(null);
    }
  }

  function saveScript() {
    if (!script) return;
    setScripts((items) => [script, ...items.filter((item) => item.id !== script.id)].slice(0, 16));
    setNote("Đã lưu kịch bản trên máy này.");
  }

  async function copyLines() {
    if (!script) return;
    const lines = spokenText(script, -1);
    if (!lines) {
      setNote("Chưa có lời để chép.");
      return;
    }
    try {
      await navigator.clipboard.writeText(lines);
      setNote("Đã chép lời thoại.");
    } catch {
      setNote("Trình duyệt không cho chép. Chọn chữ rồi chép tay.");
    }
  }

  async function onPickImage(file: File | undefined) {
    if (!file) return;
    if (file.type !== "image/jpeg" && file.type !== "image/png") {
      setNote("Không đọc được ảnh. Chọn JPG hoặc PNG.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(2, Math.round(bitmap.width * scale));
      const h = Math.max(2, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Không đọc được ảnh này. Chọn JPG hoặc PNG.");
      ctx.drawImage(bitmap, 0, 0, w, h);
      const url = canvas.toDataURL("image/jpeg", 0.82);
      if (url.length > 1_700_000) throw new Error("Ảnh còn quá nặng sau khi thu nhỏ. Chọn ảnh khác.");
      setImage(url);
      setImageSize({ w, h });
      setNote("");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không đọc được ảnh.");
    }
  }

  async function onClip() {
    if (busy === "clip") return;
    if (prompt.trim().length < 20) {
      setNote(script ? "Chưa đủ cảnh để dựng." : "Viết kịch bản, hoặc gõ prompt, rồi tạo video.");
      return;
    }
    setBusy("clip");
    setNote("Đang dựng. Tính vào hạn mức video Grok của bạn.");
    const started = Date.now();
    try {
      const job = await startClip({ data: { prompt, duration: seconds, aspect, resolution, image, sound } });
      for (;;) {
        if (Date.now() - started > 240_000) {
          setNote("Dựng lâu hơn dự kiến. Bấm tạo lại nếu clip không hiện.");
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 4000));
        const row = await readClip({ data: { requestId: job.requestId } });
        if (row.status === "done" && row.url) {
          const beat = script?.beats[beatIndex];
          const clip: Clip = {
            id: crypto.randomUUID(),
            scriptId: script?.id ?? "",
            label: beat ? `${script?.title ?? "Clip"} · ${beat.time}` : script?.title || "Clip",
            url: row.url,
            duration: seconds,
            aspect,
          };
          setClips((items) => [clip, ...items].slice(0, 8));
          setNote("");
          break;
        }
        if (row.status === "failed" || row.status === "expired") {
          setNote(row.error || "Không tạo được clip.");
          break;
        }
      }
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không tạo được clip.");
    } finally {
      setBusy(null);
    }
  }

  async function copyScript() {
    if (!script) return;
    try {
      await navigator.clipboard.writeText(scriptText(script));
      setNote("Đã chép kịch bản.");
    } catch {
      setNote("Trình duyệt không cho chép. Chọn chữ rồi chép tay.");
    }
  }

  return (
    <div className={room === "lyrics" || room === "market" ? "grid w-full gap-4" : "mx-auto grid w-full max-w-3xl gap-6"}>
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Xưởng">
        <button type="button" role="tab" aria-selected={room === "duprompt"} className={room === "duprompt" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("duprompt")}>
          Duprompt
        </button>
        <button type="button" role="tab" aria-selected={room === "studio"} className={room === "studio" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("studio")}>
          Script & Video
        </button>
        <button type="button" role="tab" aria-selected={room === "lyrics"} className={room === "lyrics" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("lyrics")}>
          Chuyển Video - lời
        </button>
        <button type="button" role="tab" aria-selected={room === "market"} className={room === "market" ? "h-11 shrink-0 rounded-lg bg-fg px-3 text-sm font-medium text-bg" : "h-11 shrink-0 rounded-lg px-3 text-sm text-muted"} onClick={() => setRoom("market")}>
          dunamarket
        </button>
      </div>
      {room === "duprompt" ? <DupromptDesk /> : room === "lyrics" ? (
        <iframe title="Chuyển Video - lời" src="https://arch-lark-summit-quiet.grok.me" className="h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
      ) : room === "market" ? (
        <iframe title="dunamarket" src="https://dutamarket-v2.duynt78.workers.dev" className="h-[calc(100dvh-12rem)] w-full rounded-xl border border-border bg-bg" />
      ) : (
      <PassGate title="Script & Video">
      <>
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1" role="tablist" aria-label="Bàn làm việc">
        <button type="button" role="tab" aria-selected={desk === "script"} className={desk === "script" ? "h-11 rounded-lg bg-fg text-sm font-medium text-bg" : "h-11 rounded-lg text-sm text-muted"} onClick={() => setDesk("script")}>
          Kịch bản
        </button>
        <button type="button" role="tab" aria-selected={desk === "video"} className={desk === "video" ? "h-11 rounded-lg bg-fg text-sm font-medium text-bg" : "h-11 rounded-lg text-sm text-muted"} onClick={() => setDesk("video")}>
          Video
        </button>
      </div>
      {desk === "script" ? (<>
      {script ? (
        <article id="script-sheet" className="grid gap-4 rounded-xl border border-border bg-surface p-4">
          <p className="text-sm text-muted">
            {nicheLabel(script)} · {script.platform} · {script.lengthSec}s
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={saveScript}>
              Lưu kịch bản
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copyScript()}>
              Chép kịch bản
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => void copyLines()}>
              Chép lời thoại
            </button>
            <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" disabled={busy !== null} onClick={() => void onSpeak()}>
              {busy === "speak" ? "Đang đọc" : "Nghe lời thoại"}
            </button>
            <button
              type="button"
              className="h-11 rounded-lg border border-border px-3 text-sm text-down"
              onClick={() => {
                setScripts((items) => items.filter((item) => item.id !== script.id));
                setActiveId((id) => (id === script.id ? null : id));
              }}
            >
              Xóa kịch bản
            </button>
          </div>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Giọng đọc</legend>
            <div className="flex flex-wrap gap-2">
              {VOICES.map((item) => (
                <Chip key={item.id} on={voiceId === item.id} onClick={() => setVoiceId(item.id)}>
                  {item.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          {audio ? <audio controls src={`data:audio/mpeg;base64,${audio}`} className="w-full" /> : null}
          <label className="grid gap-2">
            <span className="text-sm font-medium">Tên kịch bản</span>
            <input value={script.title} onChange={(event) => patchScript({ title: event.target.value })} className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Mở</span>
            <textarea value={script.hook} onChange={(event) => patchScript({ hook: event.target.value })} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
          </label>
          {script.beats.map((beat, index) => (
            <div key={`${script.id}-${index}`} className="grid gap-2 rounded-lg border border-border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{beat.time}</span>
                <button
                  type="button"
                  className="h-11 text-sm font-medium underline"
                  onClick={() => {
                    setBeatIndex(index);
                    setDesk("video");
                  }}
                >
                  Dựng cảnh này
                </button>
              </div>
              <textarea value={beat.visual} aria-label="Cảnh" onChange={(event) => patchScript({ beats: script.beats.map((item, i) => (i === index ? { ...item, visual: event.target.value } : item)) })} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
              <textarea value={beat.voiceover} aria-label="Lời" onChange={(event) => patchScript({ beats: script.beats.map((item, i) => (i === index ? { ...item, voiceover: event.target.value } : item)) })} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
            </div>
          ))}
          <label className="grid gap-2">
            <span className="text-sm font-medium">Kêu gọi</span>
            <textarea value={script.cta} onChange={(event) => patchScript({ cta: event.target.value })} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Caption</span>
            <textarea value={script.caption} onChange={(event) => patchScript({ caption: event.target.value })} rows={2} className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
          </label>
        </article>
      ) : null}
        <form
          className="grid gap-5 rounded-xl border border-border bg-surface p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void onWrite();
          }}
        >
          <label className="grid gap-2">
            <span className="text-sm font-medium">Chủ đề</span>
            <textarea value={brief.topic} onChange={(event) => patchBrief({ topic: event.target.value })} rows={3} placeholder={nicheHint(brief.nicheId)} className="min-h-24 w-full resize-y rounded-lg border border-border bg-bg px-3 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Lĩnh vực</legend>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {NICHES.map((item) => (
                <Chip key={item.id} on={brief.nicheId === item.id} onClick={() => patchBrief({ nicheId: item.id })}>
                  {item.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          {brief.nicheId === "other" ? (
            <label className="grid gap-2">
              <span className="text-sm font-medium">Tên lĩnh vực</span>
              <input value={brief.customNiche} onChange={(event) => patchBrief({ customNiche: event.target.value })} placeholder="Ẩm thực, bất động sản, nuôi dạy con…" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
            </label>
          ) : null}
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Độ dài kịch bản</legend>
            <div className="flex flex-wrap gap-2">
              {LENGTHS.map((item) => (
                <Chip key={item} on={brief.lengthSec === item} onClick={() => patchBrief({ lengthSec: item })}>
                  {`${item}s`}
                </Chip>
              ))}
            </div>
          </fieldset>
          <p className="text-sm text-muted">Sáu nhịp giữ người xem: móc, giữ, căng, lật, chứng, chốt. Mỗi nhịp một hình khác.</p>
          <details className="rounded-lg border border-border p-3">
            <summary className="min-h-11 cursor-pointer text-sm font-medium">Nền tảng, giọng, sản phẩm</summary>
            <div className="grid gap-4 pt-3">
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Nền tảng</legend>
                <div className="flex flex-wrap gap-2">
                  {PLATFORMS.map((item) => (
                    <Chip key={item} on={brief.platform === item} onClick={() => patchBrief({ platform: item })}>
                      {item}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Giọng</legend>
                <div className="flex flex-wrap gap-2">
                  {TONES.map((item) => (
                    <Chip key={item} on={brief.tone === item} onClick={() => patchBrief({ tone: item })}>
                      {item}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Ngôn ngữ</legend>
                <div className="flex flex-wrap gap-2">
                  {LANGS.map((item) => (
                    <Chip key={item.id} on={brief.language === item.id} onClick={() => patchBrief({ language: item.id })}>
                      {item.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <label className="grid gap-2">
                <span className="text-sm font-medium">Sản phẩm hoặc thông điệp</span>
                <input value={brief.product} onChange={(event) => patchBrief({ product: event.target.value })} placeholder="Để trống nếu chỉ làm nội dung kênh" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-medium">Người xem</span>
                <input value={brief.audience} onChange={(event) => patchBrief({ audience: event.target.value })} placeholder="Nhân viên 25–35, đang lo tiền cuối tháng" className="h-11 rounded-lg border border-border bg-bg px-3 text-sm outline-none" />
              </label>
            </div>
          </details>
          <button type="submit" disabled={busy !== null} className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg disabled:opacity-60">
            {busy === "write" ? "Đang viết" : "Viết kịch bản"}
          </button>
        </form>
        </>
      ) : (
        <section className="grid gap-4 rounded-xl border border-border bg-surface p-4">
          {!script ? <p className="text-sm text-muted">Chưa có kịch bản vẫn chỉnh được clip. Có cảnh thì prompt tự điền từ cảnh đó.</p> : null}
          {script ? (
            <>
              <p className="text-sm text-muted">
                {script.title} · {script.nicheLabel}
              </p>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Cảnh</legend>
                <div className="flex flex-wrap gap-2">
                  {script.beats.map((beat, index) => (
                    <Chip key={`${beat.time}-${index}`} on={beatIndex === index} onClick={() => { setBeatIndex(index); setPromptDirty(false); }}>
                      {beat.time}
                    </Chip>
                  ))}
                </div>
              </fieldset>
              {script.beats[beatIndex] ? <p className="text-sm leading-relaxed">{script.beats[beatIndex].visual}</p> : null}
            </>
          ) : null}
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Thời lượng clip</legend>
            <div className="flex flex-wrap gap-2">
              {CLIP_SECONDS.map((item) => (
                <Chip key={item} on={seconds === item} onClick={() => { setSeconds(item); setPromptDirty(false); }}>
                  {`${item} giây`}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Khung hình</legend>
            <div className="flex flex-wrap gap-2">
              {FRAMES.map((item) => (
                <Chip key={item.id} on={frame === item.id} onClick={() => { setFrame(item.id); setPromptDirty(false); }}>
                  {item.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Độ nét</legend>
            <div className="flex flex-wrap gap-2">
              {RESOLUTIONS.map((item) => (
                <Chip key={item.id} on={resolution === item.id} onClick={() => setResolution(item.id)}>
                  {item.label}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Âm thanh</legend>
            <div className="flex flex-wrap gap-2">
              <Chip on={sound} onClick={() => { setSound(true); setPromptDirty(false); }}>Bật</Chip>
              <Chip on={!sound} onClick={() => { setSound(false); setPromptDirty(false); }}>Tắt</Chip>
            </div>
          </fieldset>
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Điện ảnh</legend>
            <div className="flex flex-wrap gap-2">
              <Chip on={grade} onClick={() => { setGrade((value) => !value); setPromptDirty(false); }}>Màu điện ảnh</Chip>
              <Chip on={fade} onClick={() => { setFade((value) => !value); setPromptDirty(false); }}>Chuyển cảnh</Chip>
              <Chip on={zoom} onClick={() => { setZoom((value) => !value); setPromptDirty(false); }}>Zoom chậm</Chip>
            </div>
          </fieldset>
          <div className="grid gap-2">
            <span className="text-sm font-medium">Hình gốc</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => fileRef.current?.click()}>
                Chèn hình ảnh
              </button>
              {image ? (
                <button type="button" className="h-11 rounded-lg border border-border px-3 text-sm" onClick={() => { setImage(""); setImageSize(null); }}>
                  Bỏ hình
                </button>
              ) : null}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(event) => { void onPickImage(event.target.files?.[0]); event.target.value = ""; }} />
            {image ? <img src={image} alt="Hình gốc sẽ thành khung đầu" className="max-h-48 rounded-lg border border-border object-contain" /> : null}
            {imageSize && imageSize.h > imageSize.w && aspect === "16:9" ? <p className="text-xs text-subtle">Ảnh dọc, khung YouTube đang ngang. Clip có thể cắt hai bên.</p> : null}
            {imageSize && imageSize.w > imageSize.h && aspect === "9:16" ? <p className="text-xs text-subtle">Ảnh ngang, khung TikTok và Facebook đang dọc. Clip có thể cắt trên dưới.</p> : null}
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Prompt cho Grok</span>
            <textarea value={prompt} onChange={(event) => { setPrompt(event.target.value); setPromptDirty(true); }} rows={5} placeholder="Mô tả cảnh. Không chữ, không logo." className="w-full resize-y rounded-lg border border-border bg-bg px-3 py-2 text-sm outline-none" />
            <button type="button" className="h-11 justify-self-start text-sm underline" onClick={() => setPromptDirty(false)}>
              Lấy lại prompt từ cảnh
            </button>
          </label>
          <p className="text-xs text-subtle">
            {resolution === "1080p" ? "1080p nét tốn hạn mức hơn. " : ""}
            Tính vào hạn mức video Grok của bạn. Trang không tự tạo clip. Không chữ, không logo trong clip.
          </p>
          <button type="button" disabled={busy !== null} className="h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg disabled:opacity-60" onClick={() => void onClip()}>
            {busy === "clip" ? "Đang dựng" : "Tạo video"}
          </button>
          {clips.length > 0 ? (
            <ul className="grid gap-3">
              {clips.map((clip) => (
                <li key={clip.id} className="grid gap-2">
                  <p className="text-sm">
                    {clip.label} · {clip.duration}s · {clip.aspect}
                  </p>
                  <video src={clip.url} controls playsInline className="max-h-[70vh] w-full rounded-lg bg-black" />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      )}
      {note ? <p className="text-sm text-muted">{note}</p> : null}
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Đã lưu trên máy này</h2>
        {scripts.length === 0 ? <p className="text-sm text-muted">Chưa có vở nào. Bản viết xong nằm lại sau khi tải lại trang.</p> : null}
        <ul className="grid gap-2">
          {scripts.map((item) => (
            <li key={item.id}>
              <button type="button" className="flex min-h-11 w-full items-center rounded-lg border border-border bg-surface px-3 text-left text-sm" onClick={() => { setActiveId(item.id); setDesk("script"); }}>
                <span className="font-medium">{item.title}</span>
                <span className="ml-2 text-muted">{item.nicheLabel}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      </>
      </PassGate>
      )}
    </div>
  );
}
