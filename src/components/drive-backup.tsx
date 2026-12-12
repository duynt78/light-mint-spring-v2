import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  BACKUP_FOLDER_NAME,
  GOOGLE_CLIENT_ID,
  currentSession,
  downloadBackup,
  ensureBackupFolder,
  formatSize,
  listBackups,
  loadGis,
  rememberedProfile,
  signIn,
  signOut,
  uploadBackup,
  type DriveFile,
  type GoogleProfile,
  type Session,
} from "@/lib/google-drive";

type Gis = Awaited<ReturnType<typeof loadGis>>;

/** Google sign-in + "back up downloaded book files to Google Drive" bar for the novel tab. */
export function DriveBackup() {
  const [gis, setGis] = useState<Gis | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [remembered, setRemembered] = useState<GoogleProfile | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [dragging, setDragging] = useState(false);
  const folderRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSession(currentSession());
    setRemembered(rememberedProfile());
    if (GOOGLE_CLIENT_ID) loadGis().then(setGis).catch((e: Error) => setMessage({ kind: "err", text: e.message }));
  }, []);

  async function refresh(s: Session) {
    folderRef.current ??= await ensureBackupFolder(s.token);
    setFiles(await listBackups(s.token, folderRef.current));
  }

  useEffect(() => {
    if (open && session) refresh(session).catch((e: Error) => setMessage({ kind: "err", text: e.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, session]);

  function login() {
    if (!gis) return;
    setMessage(null);
    // signIn opens the popup synchronously, inside this click.
    signIn(gis, session?.profile.email ?? remembered?.email)
      .then((s) => {
        setSession(s);
        setRemembered(s.profile);
        setOpen(true);
      })
      .catch((e: Error) => setMessage({ kind: "err", text: e.message }));
  }

  function logout() {
    signOut(session);
    folderRef.current = null;
    setSession(null);
    setRemembered(null);
    setFiles(null);
    setMessage(null);
  }

  async function upload(list: FileList | File[]) {
    const picked = Array.from(list);
    if (!picked.length) return;
    const s = currentSession();
    if (!s) {
      setSession(null);
      setMessage({ kind: "err", text: "Phiên Google đã hết hạn. Bấm “Đăng nhập lại” rồi chọn file lần nữa." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      folderRef.current ??= await ensureBackupFolder(s.token);
      for (const [i, file] of picked.entries()) {
        setMessage({ kind: "ok", text: `Đang sao lưu ${i + 1}/${picked.length}: ${file.name}…` });
        await uploadBackup(s.token, folderRef.current, file);
      }
      setMessage({ kind: "ok", text: `Đã sao lưu ${picked.length} file vào Google Drive › ${BACKUP_FOLDER_NAME}.` });
      setFiles(await listBackups(s.token, folderRef.current));
    } catch (e) {
      setMessage({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function download(file: DriveFile) {
    const s = currentSession();
    if (!s) {
      setSession(null);
      setMessage({ kind: "err", text: "Phiên Google đã hết hạn. Bấm “Đăng nhập lại”." });
      return;
    }
    try {
      await downloadBackup(s.token, file);
    } catch (e) {
      setMessage({ kind: "err", text: e instanceof Error ? e.message : String(e) });
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (!busy && e.dataTransfer.files.length) void upload(e.dataTransfer.files);
  }

  const profile = session?.profile ?? null;
  const button = "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-xs disabled:opacity-50";

  return (
    <div className="mb-2 rounded-xl border border-border bg-surface p-2">
      <div className="flex flex-wrap items-center gap-2">
        {profile ? (
          <span className="flex min-w-0 items-center gap-2 text-xs">
            {profile.picture ? <img src={profile.picture} alt="" referrerPolicy="no-referrer" className="size-6 rounded-full" /> : null}
            <span className="truncate">{profile.email}</span>
          </span>
        ) : (
          <button type="button" onClick={login} disabled={!gis} className={`${button} bg-fg font-medium text-bg`}>
            <GoogleMark />
            {remembered ? "Đăng nhập lại" : "Đăng nhập bằng Google"}
          </button>
        )}
        <button type="button" onClick={() => setOpen((v) => !v)} className={button} aria-expanded={open}>
          ☁ Sao lưu Google Drive {open ? "▴" : "▾"}
        </button>
        {profile ? (
          <button type="button" onClick={logout} className={`${button} ml-auto text-muted`}>
            Đăng xuất
          </button>
        ) : null}
      </div>

      {!GOOGLE_CLIENT_ID ? (
        <p className="mt-2 text-xs text-subtle">Đăng nhập Google chưa bật: chủ trang cần đặt VITE_GOOGLE_CLIENT_ID trên Vercel.</p>
      ) : null}

      {message && !open ? <Note message={message} /> : null}

      {open ? (
        <div className="mt-3 grid gap-3">
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
            <li>Trong Trúc Bút bên dưới, tải sách về máy (nút tải về / xuất file của app).</li>
            <li>
              Chọn hoặc kéo file vừa tải vào ô dưới đây. File được lưu vào Google Drive, thư mục “{BACKUP_FOLDER_NAME}”. Mỗi lần
              sao lưu tạo một bản mới có ghi ngày giờ, không ghi đè bản cũ.
            </li>
          </ol>

          {profile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`rounded-lg border-2 border-dashed p-4 text-center text-sm ${dragging ? "border-mint bg-surface-2" : "border-border"}`}
            >
              <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => e.target.files && void upload(e.target.files)} />
              <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="inline-flex h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-50">
                {busy ? "Đang sao lưu…" : "Chọn file sách để sao lưu"}
              </button>
              <p className="mt-2 text-xs text-subtle">hoặc kéo thả file vào đây</p>
            </div>
          ) : (
            <p className="text-sm text-muted">Đăng nhập bằng Google để sao lưu sách lên Drive của bạn.</p>
          )}

          {message ? <Note message={message} /> : null}

          {profile && files ? (
            <div>
              <h3 className="text-xs font-medium text-muted">Bản sao lưu gần đây</h3>
              {files.length === 0 ? (
                <p className="mt-1 text-xs text-subtle">Chưa có bản sao lưu nào.</p>
              ) : (
                <ul className="mt-1 divide-y divide-border">
                  {files.map((f) => (
                    <li key={f.id} className="flex items-center gap-2 py-2 text-xs">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{f.name}</span>
                        <span className="text-subtle">
                          {new Date(f.createdTime).toLocaleString("vi-VN")} {formatSize(f.size) ? `· ${formatSize(f.size)}` : ""}
                        </span>
                      </span>
                      <button type="button" onClick={() => void download(f)} className={button}>
                        Tải về
                      </button>
                      {f.webViewLink ? (
                        <a href={f.webViewLink} target="_blank" rel="noreferrer" className={button}>
                          Mở Drive
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Note({ message }: { message: { kind: "ok" | "err"; text: string } }) {
  return <p className={`mt-2 text-xs ${message.kind === "err" ? "text-down" : "text-muted"}`}>{message.text}</p>;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
