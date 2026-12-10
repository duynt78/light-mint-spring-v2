import { createServerFn } from "@tanstack/react-start";
import { FORMATS, LANGS, LEVELS, TECH, TONES, UNCERTAIN, cleanState } from "@/lib/duprompt";

type Mode = "frame" | "run" | "critique" | "upgrade";

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function key(): string {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) throw new Error("Grok chưa bật trên môi trường này. Soạn, chấm điểm, mẫu và thư viện vẫn dùng được.");
  return apiKey;
}

async function grok(system: string, user: string, json: boolean, tokens: number): Promise<string> {
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key()}` },
    body: JSON.stringify({
      model: "grok-4.5",
      max_tokens: tokens,
      temperature: 0.4,
      ...(json ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error("Grok không trả lời. Thử lại.");
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content?.trim() || "";
  if (!text) throw new Error("Grok trả về trống.");
  return text;
}

function jsonOf(text: string): Record<string, unknown> {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Grok không trả đúng JSON. Thử lại.");
  return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
}

export const askDuprompt = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const mode = raw.mode === "frame" || raw.mode === "run" || raw.mode === "critique" || raw.mode === "upgrade" ? raw.mode : "run";
    return { mode: mode as Mode, idea: clip(raw.idea, 800), prompt: clip(raw.prompt, 8000) };
  })
  .handler(async ({ data }) => {
    if (data.mode === "frame") {
      if (data.idea.length < 8) throw new Error("Hãy viết vài dòng mô tả ý tưởng trước.");
      const text = await grok(
        "Bạn là chuyên gia prompt engineering. Chỉ trả JSON tiếng Việt. Không bịa tên công ty hay số liệu. Chỗ cần dữ liệu riêng thì dùng biến {{ten_bien}}.",
        `Điền khung DUPROMPT từ ý tưởng. JSON khóa: task, goal, success, audience, level (một trong ${LEVELS.join(", ")}), usage, role, expertise, tone (mảng con của ${TONES.join(", ")}), context, docs, assume, format (một trong ${FORMATS.join(", ")}), length, schema, outLang (một trong ${LANGS.join(", ")}), steps, tech (mảng khóa trong ${TECH.map((item) => item.k).join(", ")}), must, avoid, uncertain (một trong ${UNCERTAIN.join(", ")}), examples (mảng tối đa 2 phần tử {in, out}), checklist.\n\nÝ tưởng:\n${data.idea}`,
        true,
        1600,
      );
      return { state: cleanState(jsonOf(text)) };
    }
    if (!data.prompt) throw new Error("Prompt đang trống.");
    if (data.mode === "run") {
      const text = await grok("Làm đúng prompt của người dùng. Không thêm lời dẫn.", data.prompt, false, 900);
      return { text };
    }
    if (data.mode === "critique") {
      const text = await grok(
        "Bạn chấm prompt nghiêm khắc. Chỉ trả JSON: score (0-100), verdict, strengths, weaknesses, fixes. Các mảng là chuỗi tiếng Việt.",
        data.prompt,
        true,
        800,
      );
      const body = jsonOf(text);
      return { score: Math.max(0, Math.min(100, Number(body.score) || 0)), verdict: clip(body.verdict, 400), strengths: strings(body.strengths), weaknesses: strings(body.weaknesses), fixes: strings(body.fixes) };
    }
    const text = await grok(
      "Bạn viết lại prompt mạnh hơn, giữ ý định gốc và mọi biến {{ten_bien}}. Không bịa dữ kiện. Chỉ trả JSON: prompt, changes (mảng tiếng Việt).",
      data.prompt,
      true,
      1600,
    );
    const body = jsonOf(text);
    return { prompt: clip(body.prompt, 8000), changes: strings(body.changes) };
  });
