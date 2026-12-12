/**
 * Google sign-in + Drive backup for the browser (Google Identity Services token model).
 *
 * Needs VITE_GOOGLE_CLIENT_ID (an OAuth "Web application" client whose Authorized
 * JavaScript origins include this site). Scope `drive.file` only lets the app see the
 * files it created itself — not the rest of the user's Drive.
 */

export const GOOGLE_CLIENT_ID = ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "").trim();
export const BACKUP_FOLDER_NAME = "Trúc Bút - Sao lưu sách";

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const SCOPES = `openid email profile ${DRIVE_SCOPE}`;
const GIS_SRC = "https://accounts.google.com/gsi/client";
const TOKEN_KEY = "honamduy-google-token";
const PROFILE_KEY = "honamduy-google-profile";
const MULTIPART_LIMIT = 5 * 1024 * 1024;

export type GoogleProfile = { email: string; name: string; picture?: string };
export type Session = { token: string; expiresAt: number; profile: GoogleProfile };
export type DriveFile = { id: string; name: string; size?: string; createdTime: string; webViewLink?: string };

type TokenResponse = { access_token?: string; expires_in?: number; error?: string; error_description?: string };
type TokenClient = { requestAccessToken(options?: { prompt?: string; hint?: string }): void };
type GoogleOAuth2 = {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    hint?: string;
    callback: (response: TokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }): TokenClient;
  hasGrantedAllScopes(response: TokenResponse, ...scopes: string[]): boolean;
  revoke(token: string, done?: () => void): void;
};
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } };
  }
}

function storage(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

let gisPromise: Promise<GoogleOAuth2> | null = null;
/** Load the Google Identity Services script once. */
export function loadGis(): Promise<GoogleOAuth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GIS_SRC;
      script.async = true;
      script.onload = () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error("Không tải được Google Sign-In.")));
      script.onerror = () => {
        gisPromise = null;
        reject(new Error("Không tải được Google Sign-In. Kiểm tra mạng rồi thử lại."));
      };
      document.head.appendChild(script);
    });
  }
  return gisPromise;
}

/** Profile remembered from the last sign-in (for "Đăng nhập lại" with the same account). */
export function rememberedProfile(): GoogleProfile | null {
  try {
    const raw = storage("local")?.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as GoogleProfile) : null;
  } catch {
    return null;
  }
}

/** Current session if its access token is still valid (tokens last about an hour). */
export function currentSession(): Session | null {
  try {
    const raw = storage("session")?.getItem(TOKEN_KEY);
    const profile = rememberedProfile();
    if (!raw || !profile) return null;
    const { token, expiresAt } = JSON.parse(raw) as { token: string; expiresAt: number };
    return Date.now() < expiresAt - 60_000 ? { token, expiresAt, profile } : null;
  } catch {
    return null;
  }
}

/**
 * Open Google's sign-in popup. Call it straight from a click handler, before any
 * `await`, or the browser may block the popup.
 */
export function signIn(gis: GoogleOAuth2, hint?: string): Promise<Session> {
  return new Promise((resolve, reject) => {
    const client = gis.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPES,
      hint,
      callback: async (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || "Đăng nhập Google không thành công."));
          return;
        }
        if (!gis.hasGrantedAllScopes(response, DRIVE_SCOPE)) {
          reject(new Error("Bạn chưa cho phép quyền Google Drive. Đăng nhập lại và tick ô cho phép Drive."));
          return;
        }
        try {
          const profile = await fetchProfile(response.access_token);
          const session: Session = {
            token: response.access_token,
            expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
            profile,
          };
          storage("session")?.setItem(TOKEN_KEY, JSON.stringify({ token: session.token, expiresAt: session.expiresAt }));
          storage("local")?.setItem(PROFILE_KEY, JSON.stringify(profile));
          resolve(session);
        } catch (error) {
          reject(error instanceof Error ? error : new Error(String(error)));
        }
      },
      error_callback: (error) => {
        reject(new Error(error.type === "popup_closed" ? "Bạn đã đóng cửa sổ đăng nhập." : error.message || "Không mở được cửa sổ đăng nhập Google."));
      },
    });
    client.requestAccessToken({ prompt: hint ? "" : "select_account", hint });
  });
}

export function signOut(session: Session | null) {
  if (session && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(session.token);
  storage("session")?.removeItem(TOKEN_KEY);
  storage("local")?.removeItem(PROFILE_KEY);
}

async function fetchProfile(token: string): Promise<GoogleProfile> {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("Không đọc được thông tin tài khoản Google.");
  const data = (await res.json()) as { email?: string; name?: string; picture?: string };
  return { email: data.email ?? "", name: data.name ?? data.email ?? "Google", picture: data.picture };
}

async function driveJson<T>(token: string, url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  if (res.status === 401) throw new Error("Phiên Google đã hết hạn. Bấm “Đăng nhập lại”.");
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Google Drive báo lỗi ${res.status}. ${detail.slice(0, 160)}`);
  }
  return (await res.json()) as T;
}

/** Find (or create) the app's backup folder. With drive.file the app only sees folders it made. */
export async function ensureBackupFolder(token: string): Promise<string> {
  const q = encodeURIComponent(`name='${BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const found = await driveJson<{ files: { id: string }[] }>(token, `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1`);
  if (found.files[0]) return found.files[0].id;
  const created = await driveJson<{ id: string }>(token, "https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: BACKUP_FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  return created.id;
}

/** "Tên sách.json" -> "Tên sách (2026-12-12 10.30).json", so every backup is a new copy. */
export function stampedName(name: string, when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())} ${pad(when.getHours())}.${pad(when.getMinutes())}`;
  const dot = name.lastIndexOf(".");
  return dot > 0 ? `${name.slice(0, dot)} (${stamp})${name.slice(dot)}` : `${name} (${stamp})`;
}

const FILE_FIELDS = "id,name,size,createdTime,webViewLink";

/** Upload one file into the backup folder. */
export async function uploadBackup(token: string, folderId: string, file: File): Promise<DriveFile> {
  const metadata = { name: stampedName(file.name), parents: [folderId], description: "Sao lưu từ Honamduy · Viết tiểu thuyết" };
  const contentType = file.type || "application/octet-stream";
  if (file.size <= MULTIPART_LIMIT) {
    const boundary = `honamduy-${crypto.randomUUID()}`;
    const body = new Blob([
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`,
      `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`,
      file,
      `\r\n--${boundary}--`,
    ]);
    return driveJson<DriveFile>(token, `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${FILE_FIELDS}`, {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    });
  }
  // Larger files: resumable upload (start a session, then send the bytes).
  const start = await fetch(`https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=${FILE_FIELDS}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": contentType,
      "X-Upload-Content-Length": String(file.size),
    },
    body: JSON.stringify(metadata),
  });
  const location = start.headers.get("Location");
  if (!start.ok || !location) throw new Error(`Không bắt đầu được việc tải file lớn lên Drive (mã ${start.status}).`);
  return driveJson<DriveFile>(token, location, { method: "PUT", headers: { "Content-Type": contentType }, body: file });
}

export async function listBackups(token: string, folderId: string): Promise<DriveFile[]> {
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const data = await driveJson<{ files: DriveFile[] }>(
    token,
    `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=30&fields=files(${FILE_FIELDS})`,
  );
  return data.files;
}

/** Download a backup back to this device. */
export async function downloadBackup(token: string, file: DriveFile) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) throw new Error("Phiên Google đã hết hạn. Bấm “Đăng nhập lại”.");
  if (!res.ok) throw new Error(`Không tải được file (mã ${res.status}).`);
  const blob = await res.blob();
  const url = URL.createObjectURL(new File([blob], file.name, { type: blob.type || "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 10_000);
}

export function formatSize(size?: string): string {
  const n = Number(size ?? 0);
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
