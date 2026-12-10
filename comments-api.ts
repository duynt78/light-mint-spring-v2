import { createServerFn } from "@tanstack/react-start";

export type Comment = {
  id: string;
  email: string;
  body: string;
  createdAt: string;
  parentId: string | null;
  admin: boolean;
};

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAIL ?? "duythu78@gmail.com")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

function emailOf(value: unknown): string {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) throw new Error("Email chưa đúng.");
  return email;
}

const ROOMS = ["portfolio", "discuss"] as const;
type Room = (typeof ROOMS)[number];

function roomOf(value: unknown): Room {
  return value === "discuss" ? "discuss" : "portfolio";
}

function isAdmin(email: string): boolean {
  return ADMIN_EMAILS.has(email);
}

async function sql() {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

export const listComments = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { email?: unknown; room?: unknown }) : {};
    const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
    return { email, room: roomOf(raw.room) };
  })
  .handler(async ({ data }) => {
    const db = await sql();
    const rows = await db<{ id: string; email: string; body: string; created_at: string; parent_id: string | null }>`
      select id, email, body, created_at::text as created_at, parent_id
      from (
        select id, email, body, created_at, parent_id
        from comments
        where room = ${data.room}
        order by created_at desc
        limit 300
      ) recent
      order by created_at asc
    `;
    return {
      comments: rows.map((row) => ({
        id: row.id,
        email: row.email,
        body: row.body,
        createdAt: row.created_at,
        parentId: row.parent_id,
        admin: isAdmin(row.email),
      })),
      canDelete: isAdmin(data.email),
    };
  });

export const addComment = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { email?: unknown; body?: unknown; room?: unknown; parentId?: unknown }) : {};
    const email = emailOf(raw.email);
    const body = typeof raw.body === "string" ? raw.body.trim() : "";
    if (!body) throw new Error("Chưa có nội dung.");
    if (body.length > 1000) throw new Error("Bình luận dài quá 1000 ký tự.");
    const parentId = typeof raw.parentId === "string" && /^[0-9a-f-]{36}$/i.test(raw.parentId) ? raw.parentId : null;
    return { email, body, room: roomOf(raw.room), parentId };
  })
  .handler(async ({ data }) => {
    const db = await sql();
    let parentId = data.parentId;
    if (parentId) {
      const parent = await db<{ id: string; parent_id: string | null; room: string }>`
        select id, parent_id, room from comments where id = ${parentId}
      `;
      const row = parent[0];
      if (!row || row.room !== data.room) throw new Error("Không thấy bài để trả lời.");
      parentId = row.parent_id ?? row.id;
    }
    const id = crypto.randomUUID();
    await db`insert into comments (id, email, body, room, parent_id) values (${id}, ${data.email}, ${data.body}, ${data.room}, ${parentId})`;
    return { id };
  });

export const deleteComment = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { email?: unknown; id?: unknown }) : {};
    const email = emailOf(raw.email);
    const id = typeof raw.id === "string" ? raw.id : "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Bình luận không hợp lệ.");
    return { email, id };
  })
  .handler(async ({ data }) => {
    if (!isAdmin(data.email)) throw new Error("Chỉ admin mới xoá được.");
    const db = await sql();
    await db`delete from comments where id = ${data.id} or parent_id = ${data.id}`;
    return { ok: true };
  });
