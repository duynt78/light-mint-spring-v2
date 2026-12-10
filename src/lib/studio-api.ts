import { createServerFn } from "@tanstack/react-start";
import { CLIP_SECONDS, FRAMES, LANGS, LENGTHS, NICHES, PLATFORMS, RESOLUTIONS, TONES, VOICES, type Beat, type Brief } from "@/lib/studio";

type ScriptDraft = {
  title: string;
  hook: string;
  beats: Beat[];
  cta: string;
  caption: string;
  hashtags: string[];
  thumbnail: string;
};

function key(): string {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) throw new Error("Grok chưa bật trên môi trường này.");
  return apiKey;
}

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

function briefOf(input: unknown): Brief {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const nicheId = oneOf(raw.nicheId, NICHES.map((item) => item.id), "finance");
  const length = Number(raw.lengthSec);
  return {
    nicheId,
    customNiche: text(raw.customNiche, 80),
    topic: text(raw.topic, 400),
    product: text(raw.product, 120),
    audience: text(raw.audience, 160),
    platform: oneOf(raw.platform, PLATFORMS, "TikTok"),
    lengthSec: (LENGTHS as readonly number[]).includes(length) ? (length as Brief["lengthSec"]) : 30,
    tone: oneOf(raw.tone, TONES, "Kể chuyện"),
    language: oneOf(raw.language, LANGS.map((item) => item.id), "vi"),
  };
}

function nicheName(brief: Brief): string {
  if (brief.nicheId === "other") return brief.customNiche || "Lĩnh vực khác";
  return NICHES.find((item) => item.id === brief.nicheId)?.label ?? "Lĩnh vực khác";
}

function parseScript(raw: string): ScriptDraft {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Grok không trả kịch bản. Thử lại.");
  const data = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  const beats = Array.isArray(data.beats) ? data.beats : [];
  const clean: Beat[] = [];
  for (const beat of beats.slice(0, 6)) {
    if (!beat || typeof beat !== "object") continue;
    const row = beat as Record<string, unknown>;
    clean.push({
      time: text(row.time, 24) || `${clean.length + 1}`,
      visual: text(row.visual, 280),
      voiceover: text(row.voiceover, 280),
    });
  }
  if (clean.length < 4) throw new Error("Kịch bản thiếu cảnh. Thử lại.");
  const tags = Array.isArray(data.hashtags) ? data.hashtags.map((tag) => text(tag, 32)).filter(Boolean).slice(0, 8) : [];
  return {
    title: text(data.title, 80) || "Kịch bản",
    hook: text(data.hook, 280),
    beats: clean,
    cta: text(data.cta, 180),
    caption: text(data.caption, 280),
    hashtags: tags,
    thumbnail: text(data.thumbnail, 180),
  };
}

export const writeScript = createServerFn({ method: "POST" })
  .validator((input: unknown) => briefOf(input))
  .handler(async ({ data }): Promise<ScriptDraft & { nicheLabel: string }> => {
    if (!data.topic) throw new Error("Chưa có chủ đề.");
    const apiKey = key();
    const language = data.language === "en" ? "English" : "tiếng Việt";
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "grok-4.5",
        max_tokens: 1400,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Bạn viết kịch bản video ngắn. Sáu nhịp đúng thứ tự: móc, giữ, căng, lật, chứng, chốt. Mỗi nhịp một hình khác, không chữ trên hình. Không khuyên mua bán, không kêu gọi gửi tiền. Chỉ trả JSON.",
          },
          {
            role: "user",
            content: [
              `Ngôn ngữ lời thoại: ${language}.`,
              `Lĩnh vực: ${nicheName(data)}.`,
              `Chủ đề: ${data.topic}.`,
              `Nền tảng: ${data.platform}. Độ dài: ${data.lengthSec} giây. Giọng: ${data.tone}.`,
              data.product ? `Sản phẩm hoặc thông điệp: ${data.product}.` : "Không gắn sản phẩm.",
              data.audience ? `Người xem: ${data.audience}.` : "",
              'JSON: {"title","hook","beats":[{"time","visual","voiceover"}],"cta","caption","hashtags":[],"thumbnail"}. Đủ 6 beats. time là khoảng giây. visual mô tả cảnh, không chữ. voiceover là lời nói.',
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      }),
    });
    if (!res.ok) throw new Error("Có lỗi khi gọi Grok. Thử lại.");
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const draft = parseScript(body.choices?.[0]?.message?.content ?? "");
    return { ...draft, nicheLabel: nicheName(data) };
  });

export const speakLine = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    return {
      text: text(raw.text, 4000),
      voiceId: oneOf(raw.voiceId, VOICES.map((item) => item.id), "eve"),
      language: oneOf(raw.language, ["vi", "en"] as const, "vi"),
    };
  })
  .handler(async ({ data }) => {
    if (!data.text) throw new Error("Chưa có lời để đọc.");
    const apiKey = key();
    async function call(voiceId: string) {
      return fetch("https://api.x.ai/v1/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ text: data.text, voice_id: voiceId, language: data.language }),
      });
    }
    let res = await call(data.voiceId);
    if (res.status === 404 && data.voiceId !== "eve") res = await call("eve");
    if (!res.ok) {
      const detail = (await res.text()).replace(/\s+/g, " ").slice(0, 160);
      throw new Error(detail ? `Không đọc được lời thoại. ${detail}` : "Không đọc được lời thoại.");
    }
    const audio = Buffer.from(await res.arrayBuffer()).toString("base64");
    if (!audio) throw new Error("Không đọc được lời thoại.");
    return { audio };
  });

const NO_TYPE = "No logos, no watermark, no subtitles, no captions, no lower thirds, no scrolling text, no written words anywhere in frame.";

export const startClip = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const duration = Number(raw.duration);
    const image = text(raw.image, 1_800_000);
    if (image && !image.startsWith("data:image/jpeg;base64,")) throw new Error("Không đọc được ảnh. Chọn JPG hoặc PNG.");
    return {
      prompt: text(raw.prompt, 4000),
      duration: (CLIP_SECONDS as readonly number[]).includes(duration) ? duration : 6,
      aspect: oneOf(raw.aspect, FRAMES.map((item) => item.aspect), "9:16"),
      resolution: oneOf(raw.resolution, RESOLUTIONS.map((item) => item.id), "720p"),
      image,
      sound: raw.sound !== false,
    };
  })
  .handler(async ({ data }) => {
    if (data.prompt.length < 20) throw new Error("Chưa đủ cảnh để dựng.");
    const apiKey = key();
    const prompt = data.prompt.includes("No logos") ? data.prompt : `${data.prompt} ${NO_TYPE}`;
    const body: Record<string, unknown> = {
      model: "grok-imagine-video-1.5",
      prompt,
      duration: data.duration,
      aspect_ratio: data.aspect,
      resolution: data.resolution,
      generate_audio: data.sound,
    };
    if (data.image) body.image = { url: data.image };
    const res = await fetch("https://api.x.ai/v1/videos/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("Không tạo được clip.");
    const payload = (await res.json()) as { request_id?: string };
    if (!payload.request_id) throw new Error("Không tạo được clip.");
    return { requestId: payload.request_id };
  });

export const readClip = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { requestId?: unknown }) : {};
    const requestId = typeof raw.requestId === "string" ? raw.requestId : "";
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(requestId)) throw new Error("Không thấy clip.");
    return { requestId };
  })
  .handler(async ({ data }) => {
    const apiKey = key();
    const res = await fetch(`https://api.x.ai/v1/videos/${data.requestId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) throw new Error("Không đọc được tiến độ clip.");
    const body = (await res.json()) as { status?: string; video?: { url?: string }; url?: string; error?: string };
    const url = body.video?.url || body.url || "";
    return { status: body.status || "pending", url, error: body.error || "" };
  });
