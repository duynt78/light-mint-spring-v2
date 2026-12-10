export const NICHES = [
  { id: "finance", label: "Tài chính cá nhân", hint: "Vì sao lương 20 triệu vẫn hết trước ngày 20" },
  { id: "ai", label: "AI & công nghệ", hint: "Một việc văn phòng AI làm xong trong 40 giây" },
  { id: "history", label: "Lịch sử bí ẩn", hint: "Vị vua bị xóa khỏi sử sách suốt 30 năm" },
  { id: "health", label: "Sức khỏe & fitness", hint: "3 phút đi bộ sau bữa tối đổi điều gì" },
  { id: "psychology", label: "Tâm lý học", hint: "Vì sao bạn nhớ lời chê hơn lời khen" },
  { id: "crypto", label: "Crypto", hint: "Ví lạnh khác gì với để coin trên sàn" },
  { id: "growth", label: "Phát triển bản thân", hint: "Thói quen 2 phút trước khi ngủ" },
  { id: "mystery", label: "Mystery / true crime", hint: "Vụ mất tích có camera nhưng không có người" },
  { id: "review", label: "Review sản phẩm", hint: "Tai nghe 400 nghìn dùng suốt 30 ngày" },
  { id: "science", label: "Kiến thức khoa học", hint: "Vì sao trời xanh mà hoàng hôn lại đỏ" },
  { id: "other", label: "Lĩnh vực khác", hint: "Một câu khiến người xem dừng ngón tay" },
] as const;

export const PLATFORMS = ["TikTok", "Reels", "Shorts", "YouTube"] as const;
export const LENGTHS = [15, 30, 45, 60] as const;
export const TONES = ["Kể chuyện", "Chuyên gia điềm", "Tò mò, hơi gai", "Thẳng", "Hài nhẹ", "Dạy nhanh"] as const;
export const LANGS = [
  { id: "vi", label: "Tiếng Việt" },
  { id: "en", label: "English" },
] as const;
export const VOICES = [
  { id: "eve", label: "Eve · sáng, nhanh" },
  { id: "leo", label: "Leo · trầm, chắc" },
  { id: "orion", label: "Orion · kể chuyện" },
  { id: "zagan", label: "Zagan · kịch" },
] as const;
export const CLIP_SECONDS = [6, 10, 15] as const;
export const RESOLUTIONS = [
  { id: "480p", label: "480p · tiết kiệm" },
  { id: "720p", label: "720p" },
  { id: "1080p", label: "1080p · nét" },
] as const;
export const FRAMES = [
  { id: "tiktok", label: "TikTok · 9:16", aspect: "9:16" },
  { id: "facebook", label: "Facebook · 9:16", aspect: "9:16" },
  { id: "youtube", label: "YouTube · 16:9", aspect: "16:9" },
] as const;

export type NicheId = (typeof NICHES)[number]["id"];
export type LangId = (typeof LANGS)[number]["id"];
export type VoiceId = (typeof VOICES)[number]["id"];
export type FrameId = (typeof FRAMES)[number]["id"];
export type ResolutionId = (typeof RESOLUTIONS)[number]["id"];

export type Cinema = { sound: boolean; grade: boolean; fade: boolean; zoom: boolean };

export type Beat = { time: string; visual: string; voiceover: string };

export type Brief = {
  nicheId: NicheId;
  customNiche: string;
  topic: string;
  product: string;
  audience: string;
  platform: (typeof PLATFORMS)[number];
  lengthSec: (typeof LENGTHS)[number];
  tone: (typeof TONES)[number];
  language: LangId;
};

export type Script = Brief & {
  id: string;
  nicheLabel: string;
  title: string;
  hook: string;
  beats: Beat[];
  cta: string;
  caption: string;
  hashtags: string[];
  thumbnail: string;
};

export type Clip = {
  id: string;
  scriptId: string;
  label: string;
  url: string;
  duration: number;
  aspect: string;
};

export function emptyBrief(): Brief {
  return {
    nicheId: "finance",
    customNiche: "",
    topic: "",
    product: "",
    audience: "",
    platform: "TikTok",
    lengthSec: 30,
    tone: "Kể chuyện",
    language: "vi",
  };
}

export function nicheLabel(brief: Pick<Brief, "nicheId" | "customNiche">): string {
  if (brief.nicheId === "other") return brief.customNiche.trim() || "Lĩnh vực khác";
  return NICHES.find((item) => item.id === brief.nicheId)?.label ?? "Lĩnh vực khác";
}

export function nicheHint(id: NicheId): string {
  return NICHES.find((item) => item.id === id)?.hint ?? "";
}

export function scriptText(script: Script): string {
  const lines = [script.title, `${script.nicheLabel} · ${script.platform} · ${script.lengthSec}s · ${script.tone}`, "", "Mở", script.hook, ""];
  for (const beat of script.beats) {
    lines.push(beat.time, `Cảnh: ${beat.visual}`, `Lời: ${beat.voiceover}`, "");
  }
  lines.push("Kêu gọi", script.cta, "", "Caption", script.caption, "", script.hashtags.join(" "));
  if (script.thumbnail) lines.push("", "Khung bìa", script.thumbnail);
  return lines.join("\n").trim();
}

export function spokenText(script: Script, beatIndex: number): string {
  const beats = beatIndex < 0 ? script.beats : script.beats.slice(beatIndex, beatIndex + 1);
  const lines = beats.map((beat) => beat.voiceover.trim()).filter(Boolean);
  const last = lines[lines.length - 1] ?? "";
  if (beatIndex < 0 && script.cta.trim() && !last.includes(script.cta.trim())) lines.push(script.cta.trim());
  return lines.join("\n");
}

export function clipPrompt(script: Script, beatIndex: number, duration: number, aspect: string, look: Cinema): string {
  const beats = beatIndex < 0 ? script.beats : script.beats.slice(beatIndex, beatIndex + 1);
  const shots = beats.map((beat) => `${beat.time}: ${beat.visual}`).join(" ");
  const speech = beats.map((beat) => beat.voiceover.trim()).filter(Boolean).join(" ");
  const language = script.language === "en" ? "English" : "Vietnamese";
  const lines = [
    `Photoreal social-ad footage, aspect ${aspect}, ${duration} seconds.`,
    "No logos, no watermark, no subtitles, no captions, no lower thirds, no scrolling text, no written words anywhere in frame.",
    `Shot: ${shots || script.hook}`,
    look.zoom ? "Slow gentle zoom. One camera move only." : "Locked camera. No zoom.",
    `Mood: ${script.tone}. Field: ${script.nicheLabel}.`,
  ];
  if (look.grade) lines.push("Cinematic color grade, filmic contrast, no blown highlights.");
  if (look.fade) lines.push("Soft fade in at the start and soft fade out at the end.");
  if (!look.sound) lines.push("Silent picture. No speech, no music, no sound effects.");
  else if (speech) lines.push(`An off-screen person speaks ${language} the way they would to one friend, not like an announcer, and says exactly: "${speech}"`);
  else lines.push("Ambient sound only. No speech.");
  lines.push("Do not add any other dialogue. Do not render any letters or logos.");
  return lines.join(" ");
}
