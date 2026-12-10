import { useEffect, useState } from "react";
import { addComment, deleteComment, listComments, type Comment } from "@/lib/comments-api";

const EMAIL_KEY = "honamduy-comment-email";

export function GroupChat() {
  const [email, setEmail] = useState("");
  const [draftEmail, setDraftEmail] = useState("");
  const [ready, setReady] = useState(false);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState("");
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
      void listComments({ data: { email, room: "discuss" } })
        .then((result) => {
          if (stop) return;
          setComments(result.comments);
          setCanDelete(result.canDelete);
        })
        .catch(() => {
          if (!stop) setNote("Không tải được thảo luận.");
        });
    };
    load();
    const timer = window.setInterval(load, 8_000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [email, ready]);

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

  async function refresh() {
    const result = await listComments({ data: { email, room: "discuss" } });
    setComments(result.comments);
    setCanDelete(result.canDelete);
  }

  async function send(text: string, parentId: string | null) {
    setSending(true);
    setNote("");
    try {
      await addComment({ data: { email, body: text, room: "discuss", parentId } });
      if (parentId) {
        setReply("");
        setReplyTo(null);
      } else {
        setBody("");
      }
      await refresh();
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
      setComments((prev) => prev.filter((item) => item.id !== id && item.parentId !== id));
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Không xoá được.");
    }
  }

  const roots = comments.filter((item) => !item.parentId);
  const repliesOf = (id: string) => comments.filter((item) => item.parentId === id);

  return (
    <div>
      <p className="text-xs text-subtle">Chat nhóm</p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight">Thảo luận</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Mọi người hỏi, admin trả lời, và ai cũng có thể trả lời chung bất kỳ nội dung nào. Cần email để gửi. Chỉ admin xoá được.
      </p>
      {!email ? (
        <form
          className="mt-4 flex flex-wrap gap-2"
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
        <div className="mt-4">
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
            {roots.length === 0 ? <li className="px-3 py-3 text-sm text-muted">Chưa có câu hỏi.</li> : null}
            {roots.map((item) => (
              <li key={item.id} className="px-3 py-3 text-sm">
                <Message item={item} canDelete={canDelete} onDelete={() => void remove(item.id)} />
                <ul className="mt-2 space-y-2 border-l border-border pl-3">
                  {repliesOf(item.id).map((child) => (
                    <li key={child.id}>
                      <Message item={child} canDelete={canDelete} onDelete={() => void remove(child.id)} />
                    </li>
                  ))}
                </ul>
                {replyTo === item.id ? (
                  <div className="mt-2">
                    <textarea
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      maxLength={1000}
                      placeholder="Trả lời"
                      className="h-20 w-full rounded-xl border border-border bg-bg p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                    <button
                      type="button"
                      disabled={sending || !reply.trim()}
                      className="mt-2 h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50"
                      onClick={() => void send(reply, item.id)}
                    >
                      Gửi trả lời
                    </button>
                  </div>
                ) : (
                  <button type="button" className="mt-2 text-xs underline" onClick={() => setReplyTo(item.id)}>
                    Trả lời
                  </button>
                )}
              </li>
            ))}
          </ul>
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={1000}
            placeholder="Đặt câu hỏi hoặc viết nội dung mới"
            className="mt-3 h-24 w-full rounded-xl border border-border bg-surface p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            disabled={sending || !body.trim()}
            className="mt-2 h-11 rounded-sm bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50"
            onClick={() => void send(body, null)}
          >
            {sending ? "Đang gửi…" : "Gửi"}
          </button>
        </div>
      )}
      {note ? <p className="mt-2 text-sm text-down">{note}</p> : null}
    </div>
  );
}

function Message({ item, canDelete, onDelete }: { item: Comment; canDelete: boolean; onDelete: () => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-medium">{item.email}</span>
          {item.admin ? <span className="ml-2 text-xs font-medium text-accent">Admin</span> : null}
          <span className="ml-2 text-xs text-subtle">{new Date(item.createdAt).toLocaleString("vi-VN")}</span>
        </div>
        {canDelete ? (
          <button type="button" className="text-xs text-down" onClick={onDelete}>
            Xoá
          </button>
        ) : null}
      </div>
      <p className="mt-1 whitespace-pre-wrap">{item.body}</p>
    </div>
  );
}
