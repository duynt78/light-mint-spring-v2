import { createServerFn } from "@tanstack/react-start";

type Row = { name: string; content: string; distance: number };

function clip(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function rowsOf(input: unknown): Row[] {
  if (!Array.isArray(input)) return [];
  const rows: Row[] = [];
  for (const item of input.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const content = clip(row.content, 1500);
    if (!content) continue;
    const distance = Number(row.distance);
    rows.push({
      name: clip(row.name, 120) || "Ngách",
      content,
      distance: Number.isFinite(distance) ? distance : 1,
    });
  }
  return rows;
}

export const askDubase = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    return { question: clip(raw.question, 500), rows: rowsOf(raw.rows) };
  })
  .handler(async ({ data }) => {
    if (!data.question) throw new Error("Chưa có câu hỏi.");
    if (data.rows.length === 0) throw new Error("Chưa có ngách trong bảng.");
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) throw new Error("Grok chưa bật trên môi trường này.");
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "grok-4.5",
        max_tokens: 700,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "Bạn trả lời tiếng Việt, chỉ dựa trên JSON được đưa. Không bịa lượng tìm kiếm, độ cạnh tranh, doanh số, xu hướng hay nguồn Google. Số nào không có thì nói chưa có trong bảng. Không khuyên đầu tư hay mua bán.",
          },
          {
            role: "user",
            content: `Câu hỏi: ${data.question}\nDữ liệu:\n${JSON.stringify(data.rows)}`,
          },
        ],
      }),
    });
    if (!res.ok) throw new Error("Có lỗi khi gọi Grok. Thử lại.");
    const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const answer = body.choices?.[0]?.message?.content?.trim() ?? "";
    if (!answer) throw new Error("Grok không trả lời. Thử lại.");
    return { answer };
  });
