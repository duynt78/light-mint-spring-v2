import { createServerFn } from "@tanstack/react-start";

const MAX_FILES = 12;

export const publishDrop = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { files?: unknown }).files : null;
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_FILES) throw new Error("Chọn một file HTML, hoặc một thư mục nhỏ.");
    return {
      files: raw.map((item) => {
        const row = item && typeof item === "object" ? (item as { path?: unknown; base64?: unknown }) : {};
        return {
          path: typeof row.path === "string" ? row.path.slice(0, 180) : "",
          base64: typeof row.base64 === "string" ? row.base64.slice(0, 800_000) : "",
        };
      }),
    };
  })
  .handler(async ({ data }) => {
    const { saveDrop } = await import("@/lib/drops.server");
    return saveDrop(data.files);
  });
