import { useEffect, useState } from "react";
import { addComment, deleteComment, listComments, type Comment } from "@/lib/comments-api";

const EMAIL_KEY = "honamduy-comment-email";

export function Comments({
  room = "portfolio",
  title = "Bình luận",
  hint = "Mọi người chat được sau khi thêm email. Chỉ admin xoá được.",
}: {
  room?: "portfolio" | "discuss";
  title?: string;
  hint?: string;
}) {
  const [email, setEmail] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [ready, setReady] = useState(false);
  const [body, setBody] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [canDelete, setCanDelete] = useState(false);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(EMAIL_KEY) ?? "";
    setEmail(saved);
    setDraftEmail(saved);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    let stop = false;
    const load = () => {
      void listComments({ data: { email, room } })
        .then((result) => {
          if (stop) return;
          setComments(result.comments);
          setCanDelete(result.canDelete);
        })
        .catch(() => {
          if (!stop) setNote("Không tải được bình luận.");
        });
    };
    load();
    const timer = window.setInterval(load, 8_000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [email, ready, room]);

  function saveEmail() {
    const next = draftEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) {
      setNote("Email chưa đúng.");
      return;
    }
    window.localStorage.setItem(EMAIL_KEY, next);
    setEmail(next);
    setNote("");
  }

  async function send() {
    setSending(true);
    setNote("");
    try {
      await addComment({ data: { email, body, room } });
      setBody("");
      const result = await listComments({ data: { email, room } });
      setComments(result.comments);
      setCanDelete(result.canDelete);
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không gửi được.");
    } finally {
      setSending(false);
    }
  }

  async function remove(id: string) {
    setNote("");
    try {
      await deleteComment({ data: { email, id } });
      setComments((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không xoá được.");
    }
  }

  return (
    <section className={title ? "mt-8" : "mt-4"}>
      {title ? <h2 className="text-sm font-medium">{title}</h2> : null}
      {hint ? <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p> : null}
      {!email ? (
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            saveEmail();
          }}
        >
          <input
            type="email"
            required
            value={draftEmail}
            onChange={(event) => setDraftEmail(event.target.value)}
            placeholder="email@example.com"
            className="h-11 min-w-56 flex-1 rounded-sm border border-border bg-surface px-3 text-sm"
          />
          <button type="submit" className="h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg">
            Thêm email
          </button>
        </form>
      ) : (
        <div className="mt-3">
          <p className="text-xs text-subtle">
            Đang chat bằng {email}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                window.localStorage.removeItem(EMAIL_KEY);
                setEmail("");
              }}
            >
              Đổi email
            </button>
          </p>
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface">
            {comments.length === 0 ? <li className="px-3 py-3 text-sm text-muted">Chưa có bình luận.</li> : null}
            {comments.map((item) => (
              <li key={item.id} className="px-3 py-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-medium">{item.email}</span>
                    <span className="ml-2 text-xs text-subtle">{new Date(item.createdAt).toLocaleString("vi-VN")}</span>
                  </div>
                  {canDelete ? (
                    <button type="button" className="text-xs text-down" onClick={() => void remove(item.id)}>
                      Xoá
                    </button>
                  ) : null}
                </div>
                <p className="mt-1 whitespace-pre-wrap">{item.body}</p>
              </li>
            ))}
          </ul>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={1000}
            placeholder="Viết bình luận"
            className="mt-3 h-24 w-full rounded-xl border border-border bg-surface p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            disabled={sending || !body.trim()}
            className="mt-2 h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50"
            onClick={() => void send()}
          >
            {sending ? "Đang gửi…" : "Gửi"}
          </button>
        </div>
      )}
      {note ? <p className="mt-2 text-sm text-down">{note}</p> : null}
    </section>
  );
}
