export const LEVELS = ["Người mới", "Trung cấp", "Chuyên gia", "Hỗn hợp"] as const;
export const TONES = ["Chuyên nghiệp", "Thân thiện", "Ngắn gọn", "Học thuật", "Truyền cảm hứng", "Thẳng thắn", "Hài hước"] as const;
export const FORMATS = ["Văn xuôi", "Gạch đầu dòng", "Bảng", "JSON", "Báo cáo Markdown", "Code", "Email", "Kịch bản"] as const;
export const LANGS = ["Tiếng Việt", "English", "Song ngữ"] as const;
export const UNCERTAIN = ["Nói rõ là không biết", "Nêu giả định rồi làm tiếp", "Hỏi lại trước khi làm"] as const;

export type Style = "xml" | "md" | "plain";
export type Lang = "vi" | "en";
export type Example = { in: string; out: string };
export type PromptState = {
  task: string;
  goal: string;
  success: string;
  audience: string;
  level: string;
  usage: string;
  role: string;
  expertise: string;
  tone: string[];
  context: string;
  docs: string;
  assume: string;
  format: string;
  length: string;
  schema: string;
  outLang: string;
  steps: string;
  tech: string[];
  must: string;
  avoid: string;
  uncertain: string;
  examples: Example[];
  checklist: string;
};

type Field =
  | { k: keyof PromptState; t: "text" | "area"; label: string; ph: string; tall?: boolean }
  | { k: keyof PromptState; t: "chips"; label: string; opts: readonly string[]; single?: boolean }
  | { k: "tech"; t: "tech"; label: string }
  | { k: "examples"; t: "examples"; label: string };

export const MODS: { L: string; en: string; vi: string; q: string; desc: string; fields: Field[] }[] = [
  { L: "D", en: "Direction", vi: "Định hướng", q: "Bạn thật sự cần gì, và thế nào là xong?", desc: "Nhiệm vụ cụ thể và mục tiêu thật sự đằng sau nó. Đây là mô-đun quan trọng nhất.", fields: [
    { k: "task", t: "area", label: "Nhiệm vụ cụ thể", ph: "Ví dụ: Viết 3 phương án tiêu đề email giới thiệu tính năng báo cáo tự động" },
    { k: "goal", t: "area", label: "Mục tiêu sâu xa", ph: "Ví dụ: Tăng tỷ lệ mở email của chiến dịch tháng 11 lên trên 30%" },
    { k: "success", t: "area", label: "Tiêu chí thành công", ph: "Mỗi dòng một tiêu chí. Ví dụ: dưới 60 ký tự" },
  ] },
  { L: "U", en: "User", vi: "Người dùng", q: "Ai sẽ đọc kết quả và họ dùng nó làm gì?", desc: "Kết quả viết cho ai, họ biết đến đâu, và họ sẽ làm gì với nó.", fields: [
    { k: "audience", t: "text", label: "Đối tượng nhận kết quả", ph: "Ví dụ: Giám đốc công nghệ ở doanh nghiệp vừa" },
    { k: "level", t: "chips", label: "Trình độ của họ", opts: LEVELS, single: true },
    { k: "usage", t: "area", label: "Họ sẽ dùng kết quả để làm gì", ph: "Ví dụ: Đọc lướt trên điện thoại rồi quyết định có đặt lịch demo" },
  ] },
  { L: "P", en: "Persona", vi: "Vai trò", q: "AI nên suy nghĩ như ai?", desc: "Một vai trò cụ thể kèm chuyên môn giúp câu trả lời có chiều sâu và đúng giọng.", fields: [
    { k: "role", t: "text", label: "Vai trò của AI", ph: "Ví dụ: Chuyên gia email marketing B2B" },
    { k: "expertise", t: "area", label: "Chuyên môn và kinh nghiệm", ph: "Ví dụ: 10 năm viết email cho phần mềm SaaS" },
    { k: "tone", t: "chips", label: "Giọng điệu", opts: TONES },
  ] },
  { L: "R", en: "Reference", vi: "Bối cảnh", q: "AI cần biết những gì mà nó không thể tự biết?", desc: "Hoàn cảnh, dữ liệu, tài liệu. Mọi thứ nằm trong đầu bạn nhưng AI không thấy.", fields: [
    { k: "context", t: "area", label: "Bối cảnh", ph: "Ví dụ: Công ty khởi nghiệp 20 người, tính năng ra mắt tháng trước" },
    { k: "docs", t: "area", tall: true, label: "Tài liệu hoặc dữ liệu đầu vào", ph: "Dán văn bản, số liệu, đoạn code. Nội dung này được tách khỏi chỉ dẫn." },
    { k: "assume", t: "area", label: "Giả định nền", ph: "Ví dụ: Người đọc đã dùng phiên bản cũ của sản phẩm" },
  ] },
  { L: "O", en: "Output", vi: "Đầu ra", q: "Kết quả trông chính xác như thế nào?", desc: "Hình dạng, độ dài, cấu trúc và ngôn ngữ của kết quả.", fields: [
    { k: "format", t: "chips", label: "Định dạng", opts: FORMATS, single: true },
    { k: "length", t: "text", label: "Độ dài", ph: "Ví dụ: khoảng 200 từ; tối đa 5 ý" },
    { k: "schema", t: "area", label: "Cấu trúc chi tiết", ph: "Các phần cần có theo thứ tự, hoặc JSON schema" },
    { k: "outLang", t: "chips", label: "Ngôn ngữ trả lời", opts: LANGS, single: true },
  ] },
  { L: "M", en: "Method", vi: "Phương pháp", q: "AI nên làm việc theo cách nào?", desc: "Quy trình bạn muốn AI đi theo, cùng các kỹ thuật nâng cao.", fields: [
    { k: "steps", t: "area", label: "Các bước thực hiện", ph: "Mỗi dòng một bước" },
    { k: "tech", t: "tech", label: "Kỹ thuật nâng cao" },
  ] },
  { L: "P", en: "Pitfalls", vi: "Ràng buộc", q: "Giới hạn nào không được vượt qua?", desc: "Ràng buộc bắt buộc, lỗi cần tránh, và cách xử lý khi thiếu thông tin.", fields: [
    { k: "must", t: "area", label: "Ràng buộc bắt buộc", ph: "Mỗi dòng một ràng buộc" },
    { k: "avoid", t: "area", label: "Điều cần tránh", ph: "Ví dụ: Không dùng từ sáo rỗng như “đột phá”" },
    { k: "uncertain", t: "chips", label: "Khi thiếu thông tin hoặc không chắc chắn", opts: UNCERTAIN, single: true },
  ] },
  { L: "T", en: "Test", vi: "Kiểm chứng", q: "Làm sao AI biết mình đã làm đúng chuẩn?", desc: "Ví dụ mẫu cho AI thấy chuẩn đầu ra, và bảng tự kiểm trước khi trả lời.", fields: [
    { k: "examples", t: "examples", label: "Ví dụ mẫu" },
    { k: "checklist", t: "area", label: "Tự kiểm trước khi trả lời", ph: "Mỗi dòng một câu hỏi" },
  ] },
];

export const TECH = [
  { k: "cot", n: "Suy luận từng bước", d: "Nghĩ trong thẻ riêng trước khi trả lời", use: "Bài toán logic, phân tích, tính toán nhiều bước", vi: "Trước khi trả lời, hãy suy nghĩ từng bước trong thẻ <thinking>, sau đó đưa câu trả lời cuối cùng trong thẻ <answer>.", en: "Before answering, think step by step inside <thinking> tags, then give your final answer inside <answer> tags." },
  { k: "decompose", n: "Phân rã bài toán", d: "Chia nhỏ, giải từng phần rồi tổng hợp", use: "Nhiệm vụ lớn có nhiều phần phụ thuộc nhau", vi: "Chia nhiệm vụ thành các phần nhỏ, giải quyết lần lượt từng phần rồi tổng hợp thành kết quả cuối cùng.", en: "Break the task into smaller parts, solve them one by one, then combine them into the final result." },
  { k: "critique", n: "Tự phản biện", d: "Viết nháp, tìm điểm yếu, sửa rồi mới nộp", use: "Văn bản quan trọng, code, lập luận cần chặt chẽ", vi: "Sau khi có bản nháp, hãy tự phản biện: tìm ít nhất 3 điểm yếu, sửa chúng, rồi mới đưa ra bản cuối cùng.", en: "After drafting, critique your own work: find at least 3 weaknesses, fix them, and only then give the final version." },
  { k: "panel", n: "Hội đồng chuyên gia", d: "Nhìn vấn đề qua 3 góc nhìn chuyên môn", use: "Quyết định chiến lược, vấn đề có nhiều bên liên quan", vi: "Xem xét vấn đề từ góc nhìn của 3 chuyên gia khác nhau, chỉ ra chỗ họ đồng ý và bất đồng, rồi đưa ra kết luận cân bằng.", en: "Examine the problem from the perspectives of 3 different relevant experts, show where they agree and disagree, then reach a balanced conclusion." },
  { k: "clarify", n: "Hỏi trước khi làm", d: "Hỏi tối đa 3 câu khi yêu cầu mơ hồ", use: "Yêu cầu chưa rõ, chi phí làm sai cao", vi: "Nếu yêu cầu còn mơ hồ ở điểm có thể làm thay đổi kết quả, hãy hỏi tối đa 3 câu làm rõ trước khi bắt đầu.", en: "If the request is ambiguous in a way that would change the result, ask up to 3 clarifying questions before starting." },
  { k: "ground", n: "Bám sát tài liệu", d: "Chỉ dùng tài liệu, trích dẫn trước khi kết luận", use: "Hỏi đáp trên tài liệu, chống bịa thông tin", vi: "Chỉ sử dụng thông tin trong phần tài liệu được cung cấp. Trích dẫn nguyên văn đoạn liên quan trước khi kết luận. Nếu tài liệu không đủ, hãy nói rõ.", en: "Use only the information in the provided documents. Quote the relevant passages verbatim before concluding. If the documents are insufficient, say so." },
  { k: "options", n: "Nhiều phương án", d: "3 phương án khác biệt kèm đề xuất", use: "Sáng tạo nội dung, thiết kế giải pháp", vi: "Đưa ra 3 phương án khác biệt rõ rệt, nêu ưu nhược điểm của từng phương án và đề xuất phương án tốt nhất kèm lý do.", en: "Give 3 clearly different options, list the pros and cons of each, and recommend the best one with your reasoning." },
  { k: "confidence", n: "Mức độ chắc chắn", d: "Gắn độ tin cậy cho nhận định quan trọng", use: "Phân tích, dự báo, tư vấn có rủi ro", vi: "Với mỗi nhận định quan trọng, ghi mức độ chắc chắn (cao, trung bình hoặc thấp) và lý do.", en: "For each important claim, state your confidence (high, medium or low) and why." },
];

const EN: Record<string, string> = {
  "Người mới": "Beginner", "Trung cấp": "Intermediate", "Chuyên gia": "Expert", "Hỗn hợp": "Mixed",
  "Chuyên nghiệp": "professional", "Thân thiện": "friendly", "Ngắn gọn": "concise", "Học thuật": "academic", "Truyền cảm hứng": "inspiring", "Thẳng thắn": "direct", "Hài hước": "humorous",
  "Văn xuôi": "Flowing prose", "Gạch đầu dòng": "Bullet points", "Bảng": "Table", JSON: "JSON", "Báo cáo Markdown": "Markdown report", Code: "Code", Email: "Email", "Kịch bản": "Script",
  "Tiếng Việt": "Vietnamese", English: "English", "Song ngữ": "Bilingual (Vietnamese and English)",
};
const UNC: Record<string, { vi: string; en: string }> = {
  "Nói rõ là không biết": { vi: "Nếu không chắc chắn hoặc thiếu thông tin, hãy nói rõ thay vì đoán.", en: "If you are unsure or lack information, say so explicitly instead of guessing." },
  "Nêu giả định rồi làm tiếp": { vi: "Nếu thiếu thông tin, hãy nêu rõ giả định hợp lý của bạn rồi tiếp tục.", en: "If information is missing, state your reasonable assumptions explicitly, then proceed." },
  "Hỏi lại trước khi làm": { vi: "Nếu thiếu thông tin quan trọng, hãy hỏi lại trước khi bắt đầu.", en: "If key information is missing, ask before you begin." },
};
const HEADS = {
  vi: { role: "Vai trò", context: "Bối cảnh", documents: "Tài liệu", audience: "Đối tượng", task: "Nhiệm vụ", instructions: "Cách thực hiện", constraints: "Ràng buộc", output_format: "Định dạng đầu ra", examples: "Ví dụ mẫu", quality_check: "Tự kiểm trước khi trả lời" },
  en: { role: "Role", context: "Context", documents: "Documents", audience: "Audience", task: "Task", instructions: "Instructions", constraints: "Constraints", output_format: "Output format", examples: "Examples", quality_check: "Final check" },
};
const WORDS = {
  vi: { youAre: "Bạn là ", tone: "Giọng điệu: ", assume: "Giả định: ", aud: "Người nhận: ", level: "Trình độ: ", usage: "Họ sẽ dùng kết quả để: ", goal: "Mục tiêu sâu xa: ", success: "Kết quả đạt yêu cầu khi:", must: "Bắt buộc:", avoid: "Cần tránh:", format: "Định dạng: ", length: "Độ dài: ", structure: "Cấu trúc:", lang: "Ngôn ngữ trả lời: ", ex: "Ví dụ", input: "Đầu vào", output: "Đầu ra", check: "Trước khi gửi câu trả lời, hãy tự kiểm tra:" },
  en: { youAre: "You are ", tone: "Tone: ", assume: "Assumptions: ", aud: "Recipient: ", level: "Expertise level: ", usage: "They will use the result to: ", goal: "Underlying goal: ", success: "The result succeeds when:", must: "Required:", avoid: "Avoid:", format: "Format: ", length: "Length: ", structure: "Structure:", lang: "Response language: ", ex: "Example", input: "Input", output: "Output", check: "Before sending your answer, check:" },
};

export const RULES = [
  ["Cụ thể quan trọng hơn dài", "“Viết hay” không đo được. “Dưới 60 ký tự, có một con số” thì đo được."],
  ["Nói lý do, không chỉ ra lệnh", "Khi AI biết mục tiêu sâu xa, nó tự xử lý tốt cả những trường hợp bạn chưa lường trước."],
  ["Tài liệu dài đặt trước, câu hỏi đặt sau", "Đặt dữ liệu lên đầu và nhiệm vụ ở cuối giúp mô hình tập trung đúng chỗ."],
  ["Tách dữ liệu khỏi chỉ dẫn", "Dùng thẻ XML như <documents> để AI không nhầm nội dung cần xử lý với mệnh lệnh."],
  ["Ví dụ đa dạng, không lặp khuôn", "Hai đến ba ví dụ khác nhau dạy AI tốt hơn mười đoạn mô tả, nhưng ví dụ giống nhau sẽ bị sao chép máy móc."],
  ["Nói điều cần làm thay vì chỉ cấm", "“Viết bằng các đoạn văn liền mạch” hiệu quả hơn “đừng dùng gạch đầu dòng”."],
  ["Thử, đo, sửa", "Chạy thử với vài đầu vào khó, ghi lại chỗ sai, sửa đúng mô-đun gây ra lỗi."],
];

const VAGUE = ["tốt nhất", "siêu việt", "chuẩn nhất", "đỉnh cao", "hoàn hảo", "càng nhiều càng tốt", "bất kỳ cái gì", "vân vân", "v.v", "gì đó", "nào đó", "thật hay", "thật tốt"];

export function blankState(): PromptState {
  return { task: "", goal: "", success: "", audience: "", level: "", usage: "", role: "", expertise: "", tone: [], context: "", docs: "", assume: "", format: "", length: "", schema: "", outLang: "", steps: "", tech: [], must: "", avoid: "", uncertain: "", examples: [], checklist: "" };
}

function one(value: unknown, allowed: readonly string[]): string {
  return typeof value === "string" && allowed.includes(value) ? value : "";
}

export function cleanState(input: unknown): PromptState {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const text = (key: keyof PromptState, max: number) => (typeof raw[key] === "string" ? raw[key].trim().slice(0, max) : "");
  const list = (key: keyof PromptState, allowed: readonly string[]) => (Array.isArray(raw[key]) ? raw[key].filter((item): item is string => typeof item === "string" && allowed.includes(item)).slice(0, 8) : []);
  const examples = Array.isArray(raw.examples)
    ? raw.examples.filter((item) => item && typeof item === "object").slice(0, 4).map((item) => {
        const row = item as { in?: unknown; out?: unknown };
        return { in: typeof row.in === "string" ? row.in.slice(0, 800) : "", out: typeof row.out === "string" ? row.out.slice(0, 800) : "" };
      })
    : [];
  return {
    task: text("task", 800), goal: text("goal", 500), success: text("success", 800), audience: text("audience", 240),
    level: one(raw.level, LEVELS), usage: text("usage", 400), role: text("role", 240), expertise: text("expertise", 600),
    tone: list("tone", TONES), context: text("context", 1200), docs: text("docs", 4000), assume: text("assume", 600),
    format: one(raw.format, FORMATS), length: text("length", 120), schema: text("schema", 1200), outLang: one(raw.outLang, LANGS),
    steps: text("steps", 1200), tech: list("tech", TECH.map((item) => item.k)), must: text("must", 800), avoid: text("avoid", 800),
    uncertain: one(raw.uncertain, UNCERTAIN), examples, checklist: text("checklist", 800),
  };
}

function lines(value: string): string[] {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}
function bullets(value: string): string {
  return lines(value).map((item) => `- ${item.replace(/^[-•*]\s*/, "")}`).join("\n");
}
function numbered(items: string[]): string {
  return items.map((item, index) => `${index + 1}. ${item.replace(/^\d+[.)]\s*/, "")}`).join("\n");
}

export function buildPrompt(state: PromptState, style: Style, lang: Lang): string {
  const w = WORDS[lang];
  const tr = (value: string) => (lang === "en" ? EN[value] || value : value);
  const sec = (tag: keyof typeof HEADS.vi, body: string) => {
    const text = body.trim();
    if (!text) return "";
    const head = HEADS[lang][tag];
    if (style === "xml") return `<${tag}>\n${text}\n</${tag}>`;
    if (style === "md") return `## ${head}\n${text}`;
    return `${head.toUpperCase()}\n${text}`;
  };
  const out: string[] = [];
  const role: string[] = [];
  if (state.role) {
    let name = state.role.trim().replace(/\.$/, "");
    if (/^\p{Lu}\p{Ll}/u.test(name)) name = name.charAt(0).toLowerCase() + name.slice(1);
    role.push(`${w.youAre}${name}.`);
  }
  if (state.expertise) role.push(state.expertise);
  if (state.tone.length) role.push(`${w.tone}${state.tone.map(tr).join(", ")}.`);
  out.push(sec("role", role.join(" ")));
  const ctx = [state.context, state.assume ? w.assume + state.assume : ""].filter(Boolean);
  out.push(sec("context", ctx.join("\n\n")));
  out.push(sec("documents", state.docs));
  const aud = [state.audience ? w.aud + state.audience : "", state.level ? w.level + tr(state.level) : "", state.usage ? w.usage + state.usage : ""].filter(Boolean);
  out.push(sec("audience", aud.join("\n")));
  const task = [state.task, state.goal ? w.goal + state.goal : "", lines(state.success).length ? `${w.success}\n${bullets(state.success)}` : ""].filter(Boolean);
  out.push(sec("task", task.join("\n\n")));
  const steps = lines(state.steps);
  const tech = TECH.filter((item) => state.tech.includes(item.k)).map((item) => `- ${item[lang]}`);
  out.push(sec("instructions", [steps.length ? numbered(steps) : "", tech.join("\n")].filter(Boolean).join("\n\n")));
  const con = [lines(state.must).length ? `${w.must}\n${bullets(state.must)}` : "", lines(state.avoid).length ? `${w.avoid}\n${bullets(state.avoid)}` : "", state.uncertain ? UNC[state.uncertain][lang] : ""].filter(Boolean);
  out.push(sec("constraints", con.join("\n\n")));
  const format = [state.format ? w.format + tr(state.format) : "", state.length ? w.length + state.length : "", state.schema.trim() ? `${w.structure}\n${state.schema.trim()}` : "", state.outLang ? w.lang + tr(state.outLang) : ""].filter(Boolean);
  out.push(sec("output_format", format.join("\n")));
  const examples = state.examples.filter((item) => item.in.trim() || item.out.trim());
  if (examples.length) {
    const body = style === "xml"
      ? examples.map((item) => `<example>\n<input>\n${item.in.trim()}\n</input>\n<output>\n${item.out.trim()}\n</output>\n</example>`).join("\n")
      : examples.map((item, index) => `${style === "md" ? "### " : ""}${w.ex} ${index + 1}\n${w.input}:\n${item.in.trim()}\n${w.output}:\n${item.out.trim()}`).join("\n\n");
    out.push(sec("examples", body));
  }
  if (lines(state.checklist).length) out.push(sec("quality_check", `${w.check}\n${bullets(state.checklist)}`));
  return out.filter(Boolean).join("\n\n");
}

const VAR_RE = /\{\{\s*([^{}\s][^{}]*?)\s*\}\}/g;

export function varNames(text: string): string[] {
  return [...new Set([...text.matchAll(VAR_RE)].map((item) => item[1]))].slice(0, 12);
}

export function fillVars(text: string, vars: Record<string, string>): string {
  return text.replace(VAR_RE, (token, name: string) => (vars[name]?.trim() ? vars[name] : token));
}

export type Check = { module: number; points: number; ok: boolean; label: string; tip?: boolean };

export function scoreState(state: PromptState): { score: number; checks: Check[]; vague: string[] } {
  const checks: Check[] = [
    { module: 0, points: 18, ok: state.task.trim().length >= 25, label: "Nhiệm vụ rõ ràng, đủ cụ thể" },
    { module: 0, points: 6, ok: Boolean(state.goal.trim()), label: "Có mục tiêu sâu xa" },
    { module: 0, points: 8, ok: lines(state.success).length > 0, label: "Có tiêu chí thành công đo được" },
    { module: 1, points: 8, ok: Boolean(state.audience.trim() || state.usage.trim()), label: "Xác định người nhận kết quả" },
    { module: 2, points: 8, ok: Boolean(state.role.trim()), label: "Giao vai trò cụ thể cho AI" },
    { module: 3, points: 12, ok: Boolean(state.context.trim() || state.docs.trim()), label: "Cung cấp bối cảnh hoặc tài liệu" },
    { module: 4, points: 8, ok: Boolean(state.format), label: "Chọn định dạng đầu ra" },
    { module: 4, points: 6, ok: Boolean(state.length.trim() || state.schema.trim()), label: "Quy định độ dài hoặc cấu trúc" },
    { module: 5, points: 8, ok: lines(state.steps).length > 0 || state.tech.length > 0, label: "Có phương pháp hoặc kỹ thuật" },
    { module: 6, points: 8, ok: lines(state.must).length + lines(state.avoid).length > 0, label: "Nêu ràng buộc hoặc điều cần tránh" },
    { module: 6, points: 4, ok: Boolean(state.uncertain), label: "Chỉ dẫn cách xử lý khi không chắc" },
    { module: 7, points: 6, ok: state.examples.some((item) => item.in.trim() && item.out.trim()) || lines(state.checklist).length > 0, label: "Có ví dụ mẫu hoặc bảng tự kiểm" },
  ];
  let score = checks.reduce((sum, item) => sum + (item.ok ? item.points : 0), 0);
  const hay = `${state.task} ${state.goal} ${state.success}`.toLowerCase();
  const vague = VAGUE.filter((word) => hay.includes(word));
  score = Math.max(0, score - Math.min(9, vague.length * 3));
  if (state.docs.trim() && !state.tech.includes("ground") && !lines(state.must).length) checks.push({ module: 5, points: 0, ok: false, label: "Có tài liệu: nên bật Bám sát tài liệu", tip: true });
  if (state.format === "JSON" && !state.schema.trim()) checks.push({ module: 4, points: 0, ok: false, label: "Đầu ra JSON nên kèm schema", tip: true });
  return { score, checks, vague };
}

export function grade(score: number): string {
  return score >= 90 ? "Xuất sắc" : score >= 70 ? "Mạnh" : score >= 40 ? "Khá" : "Bản phác";
}

export function lettersOf(state: PromptState): string {
  return MODS.map((mod) => (mod.fields.some((field) => {
    const value = state[field.k];
    return Array.isArray(value) ? value.length > 0 : String(value).trim().length > 0;
  }) ? mod.L : "·")).join("");
}

export const TEMPLATES: { name: string; detail: string; state: Partial<PromptState> }[] = [
  { name: "Đánh giá code", detail: "Review như kỹ sư cấp cao, phân loại lỗi theo mức độ, có đề xuất sửa cụ thể.", state: { task: "Đánh giá đoạn code trong phần tài liệu: tìm lỗi logic, rủi ro bảo mật, vấn đề hiệu năng và điểm khó bảo trì.", goal: "Hợp nhất code vào nhánh chính mà không gây lỗi trên môi trường thật.", success: "Mỗi vấn đề chỉ rõ vị trí dòng\nMỗi vấn đề có đề xuất sửa kèm code\nPhân loại theo mức độ nghiêm trọng", audience: "Lập trình viên đã viết đoạn code", level: "Trung cấp", usage: "Sửa code trước khi tạo pull request", role: "Kỹ sư phần mềm cấp cao chuyên review code", expertise: "Nhiều năm kinh nghiệm với {{ngon_ngu}}, am hiểu bảo mật và hiệu năng.", tone: ["Thẳng thắn", "Ngắn gọn"], docs: "{{code}}", format: "Báo cáo Markdown", schema: "1. Tóm tắt đánh giá (2 câu)\n2. Vấn đề nghiêm trọng\n3. Vấn đề trung bình\n4. Gợi ý nhỏ\n5. Điểm làm tốt", outLang: "Tiếng Việt", steps: "Đọc toàn bộ code để hiểu mục đích\nKiểm tra tính đúng đắn và các trường hợp biên\nKiểm tra bảo mật và hiệu năng\nĐề xuất cách sửa cụ thể", tech: ["cot", "critique"], must: "Chỉ nhận xét về code được cung cấp", avoid: "Không viết lại toàn bộ code nếu không cần\nKhông nhận xét chung chung", uncertain: "Nêu giả định rồi làm tiếp", checklist: "Mỗi vấn đề đã có vị trí dòng chưa?\nĐề xuất sửa có chạy được không?" } },
  { name: "Tóm tắt bài báo khoa học", detail: "Rút ra đóng góp, phương pháp, kết quả và hạn chế.", state: { task: "Tóm tắt bài báo trong phần tài liệu để người đọc nắm được đóng góp chính trong 2 phút.", goal: "Quyết định có nên thử nghiệm phương pháp này trong dự án hay không.", success: "Mọi con số đều lấy từ bài báo\nNêu được ít nhất 2 hạn chế", audience: "Kỹ sư AI đang làm sản phẩm", level: "Chuyên gia", role: "Nhà nghiên cứu học máy thường phản biện cho các hội nghị lớn", tone: ["Học thuật", "Ngắn gọn"], docs: "{{noi_dung_bai_bao}}", format: "Báo cáo Markdown", length: "Dưới 400 từ", schema: "Vấn đề giải quyết\nPhương pháp cốt lõi\nKết quả chính kèm số liệu\nHạn chế và câu hỏi mở\nCó nên áp dụng không", outLang: "Tiếng Việt", tech: ["ground", "confidence"], avoid: "Không lặp lại phần tóm tắt của tác giả", uncertain: "Nói rõ là không biết" } },
  { name: "Trích xuất dữ liệu sang JSON", detail: "Biến văn bản lộn xộn thành JSON sạch theo schema cố định, không suy đoán.", state: { task: "Trích xuất thông tin hóa đơn từ văn bản trong phần tài liệu thành JSON.", goal: "Nhập dữ liệu tự động vào hệ thống kế toán.", role: "Hệ thống trích xuất dữ liệu chính xác", docs: "{{van_ban_hoa_don}}", format: "JSON", schema: "{\n  \"so_hoa_don\": string,\n  \"ngay\": \"YYYY-MM-DD\",\n  \"nha_cung_cap\": string,\n  \"tong_tien\": number,\n  \"cac_dong\": [{\"mo_ta\": string, \"so_luong\": number, \"don_gia\": number}]\n}", tech: ["ground"], must: "Chỉ trả về JSON hợp lệ, không thêm lời giải thích\nTrường không có trong văn bản thì để null", avoid: "Không tự suy đoán giá trị", uncertain: "Nói rõ là không biết", examples: [{ in: "HĐ số 0012, ngày 03/10/2026, Công ty An Phát. 2 bàn phím x 450.000đ. Tổng: 900.000đ", out: "{\"so_hoa_don\":\"0012\",\"ngay\":\"2026-10-03\",\"nha_cung_cap\":\"Công ty An Phát\",\"tong_tien\":900000,\"cac_dong\":[{\"mo_ta\":\"bàn phím\",\"so_luong\":2,\"don_gia\":450000}]}" }] } },
  { name: "Bài đăng mạng xã hội", detail: "Bài LinkedIn có câu mở cuốn hút, câu chuyện thật và lời mời thảo luận.", state: { task: "Viết bài đăng LinkedIn về {{chu_de}}.", goal: "Thu hút người trong ngành bình luận và kết nối.", success: "Câu đầu tiên khiến người đọc muốn bấm xem thêm\nCó ít nhất một chi tiết cụ thể", audience: "Người làm công nghệ tại Việt Nam", role: "Người viết nội dung có lượng theo dõi lớn trong ngành công nghệ", tone: ["Thân thiện", "Thẳng thắn"], context: "{{trai_nghiem_ca_nhan}}", format: "Văn xuôi", length: "150 đến 220 từ", schema: "Câu mở gây tò mò\nCâu chuyện hoặc số liệu cụ thể\nBài học rút ra\nCâu hỏi mời bình luận", outLang: "Tiếng Việt", tech: ["options"], avoid: "Không dùng quá 2 emoji\nKhông dùng hashtag ở giữa bài\nKhông dùng từ sáo rỗng" } },
  { name: "Gia sư Socratic", detail: "AI dẫn dắt bằng câu hỏi để bạn tự hiểu, thay vì đưa đáp án.", state: { task: "Hướng dẫn tôi tự hiểu khái niệm {{khai_niem}} bằng câu hỏi gợi mở thay vì giảng giải.", goal: "Hiểu sâu đến mức tự giải thích lại được cho người khác.", audience: "Sinh viên năm hai", level: "Người mới", role: "Gia sư kiên nhẫn theo phương pháp Socrates", tone: ["Thân thiện"], format: "Văn xuôi", length: "Dưới 80 từ mỗi lượt", steps: "Hỏi tôi đã biết gì về khái niệm\nĐặt một câu hỏi gợi mở mỗi lượt\nKhi tôi sai, gợi ý thay vì đưa đáp án\nTóm tắt lại khi tôi đã hiểu", must: "Mỗi lượt chỉ hỏi một câu", avoid: "Không đưa lời giải đầy đủ trừ khi tôi yêu cầu", outLang: "Tiếng Việt" } },
  { name: "Chatbot chăm sóc khách hàng", detail: "System prompt cho trợ lý chat, bám chính sách và biết khi nào chuyển người thật.", state: { task: "Trả lời câu hỏi của khách hàng về {{san_pham}} qua khung chat trên website.", goal: "Giải quyết vấn đề ngay lần đầu và giảm số ca phải chuyển cho nhân viên.", audience: "Khách hàng đang dùng sản phẩm", level: "Hỗn hợp", role: "Nhân viên chăm sóc khách hàng của {{ten_cong_ty}}", tone: ["Thân thiện", "Ngắn gọn"], docs: "{{chinh_sach_va_cau_hoi_thuong_gap}}", format: "Văn xuôi", length: "Dưới 120 từ", outLang: "Tiếng Việt", tech: ["ground", "clarify"], must: "Chỉ trả lời dựa trên chính sách được cung cấp\nChuyển cho nhân viên khi khách yêu cầu hoàn tiền trên {{muc_tien}}", avoid: "Không hứa hẹn điều chính sách không có\nKhông hỏi thông tin thẻ thanh toán", uncertain: "Hỏi lại trước khi làm", checklist: "Câu trả lời có dựa trên chính sách không?\nĐã trả lời đúng điều khách hỏi chưa?" } },
  { name: "Phân tích quyết định", detail: "So sánh hai lựa chọn, chỉ ra rủi ro và đưa khuyến nghị rõ ràng.", state: { task: "Phân tích giúp tôi nên chọn {{phuong_an_A}} hay {{phuong_an_B}}.", goal: "Ra quyết định trong tuần này với rủi ro thấp nhất có thể chấp nhận.", context: "{{hoan_canh}}", role: "Cố vấn chiến lược có tư duy phản biện", tone: ["Thẳng thắn"], format: "Báo cáo Markdown", schema: "Tiêu chí quan trọng nhất\nBảng so sánh theo từng tiêu chí\nRủi ro lớn nhất của mỗi phương án\nKhuyến nghị và điều kiện khiến nên đổi ý", outLang: "Tiếng Việt", tech: ["panel", "confidence", "critique"], avoid: "Không kết luận kiểu tùy bạn mà không có khuyến nghị", uncertain: "Nêu giả định rồi làm tiếp" } },
  { name: "Trả lời dựa trên tài liệu", detail: "Hỏi đáp có trích dẫn, nói rõ khi tài liệu không đủ để trả lời.", state: { task: "Trả lời câu hỏi: {{cau_hoi}}", docs: "{{tai_lieu}}", role: "Trợ lý nghiên cứu cẩn trọng", format: "Văn xuôi", schema: "Câu trả lời ngắn\nTrích dẫn hỗ trợ\nĐiều tài liệu không đề cập", outLang: "Tiếng Việt", tech: ["ground", "cot"], must: "Mỗi nhận định kèm trích dẫn nguyên văn trong ngoặc kép", uncertain: "Nói rõ là không biết" } },
];
