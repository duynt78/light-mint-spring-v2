export const DUABLE_REPO = "https://github.com/TencentCloudBase/OpenVibeCoding";

export const DUABLE_STEPS = [
  { id: "node", label: "Đã cài Node.js 18 trở lên và pnpm" },
  { id: "docker", label: "Đã cài Docker" },
  { id: "cloud", label: "Đã có tài khoản Tencent Cloud và một môi trường CloudBase" },
  { id: "buddy", label: "Đã có CodeBuddy API key hoặc cấu hình OAuth" },
  { id: "clone", label: "Đã clone repo và chạy init.sh hoặc scripts/init.mjs" },
  { id: "dev", label: "Đã mở web cổng 5174 và server cổng 3001" },
] as const;

export const DUABLE_INIT_SH = `#!/bin/sh
# Duable. Nguồn: ${DUABLE_REPO}
# Giấy phép Apache 2.0. Dẫn từ coding-agent-template của Vercel, cũng Apache 2.0.
# Cần git, Node.js >= 18, Docker, tài khoản CloudBase và CodeBuddy.
# Script này chỉ chạy trên máy bạn. Trang không cài nền tảng giúp bạn.
set -eu
command -v git >/dev/null 2>&1 || { echo "Thieu git."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Thieu Node.js 18+."; exit 1; }
git clone ${DUABLE_REPO}.git
cd OpenVibeCoding
chmod +x init.sh
./init.sh
echo "Xong. Trong thu muc OpenVibeCoding chay: pnpm dev"
echo "Web: http://localhost:5174"
echo "Server: http://localhost:3001"
`;

export const DUABLE_INIT_BAT = `@echo off
setlocal
cd /d "%~dp0"
where git >nul 2>&1 || (echo Thieu git. & pause & exit /b 1)
where node >nul 2>&1 || (echo Thieu Node.js 18+. Cai pnpm truoc khi chay init. & pause & exit /b 1)
git clone ${DUABLE_REPO}.git
if errorlevel 1 (echo Clone that bai. & pause & exit /b 1)
cd OpenVibeCoding
node scripts\\init.mjs
echo.
echo Xong. Trong thu muc OpenVibeCoding chay: pnpm dev
echo Web: http://localhost:5174
echo Server: http://localhost:3001
pause
`;

export type DuableEnv = {
  auth: "local" | "github" | "cloudbase";
  provision: "shared" | "isolated" | "task";
  secretId: string;
  secretKey: string;
  accountId: string;
  envId: string;
  tcrNamespace: string;
  tcrPassword: string;
  tcrImage: string;
  maxMessages: string;
  maxSandbox: string;
};

export const emptyDuableEnv = (): DuableEnv => ({
  auth: "local",
  provision: "shared",
  secretId: "",
  secretKey: "",
  accountId: "",
  envId: "",
  tcrNamespace: "",
  tcrPassword: "",
  tcrImage: "",
  maxMessages: "50",
  maxSandbox: "300",
});

export function duableEnvFile(env: DuableEnv): string {
  const line = (key: string, value: string) => `${key}=${value}`;
  return [
    "# .env.local cho OpenVibeCoding. init.sh tu sinh JWE_SECRET va ENCRYPTION_KEY.",
    "# Khong commit file nay. Trang Honamduy khong luu cac khoa nay.",
    "",
    "# Auth: local | github | cloudbase",
    line("NEXT_PUBLIC_AUTH_PROVIDERS", env.auth),
    "",
    "# CloudBase. Bo trong neu ban de init.sh hoi tung muc.",
    line("TCB_SECRET_ID", env.secretId.trim()),
    line("TCB_SECRET_KEY", env.secretKey.trim()),
    line("TENCENTCLOUD_ACCOUNT_ID", env.accountId.trim()),
    line("TCB_ENV_ID", env.envId.trim()),
    "# shared | isolated | task",
    line("TCB_PROVISION_MODE", env.provision),
    "",
    "# TCR, can cho sandbox anh",
    line("TCR_NAMESPACE", env.tcrNamespace.trim()),
    line("TCR_PASSWORD", env.tcrPassword.trim()),
    line("TCR_IMAGE", env.tcrImage.trim()),
    "",
    line("MAX_MESSAGES_PER_DAY", env.maxMessages.trim() || "50"),
    line("MAX_SANDBOX_DURATION", env.maxSandbox.trim() || "300"),
    "",
    "# Tuy chon, init co the hoi them",
    "ANTHROPIC_API_KEY=",
    "OPENAI_API_KEY=",
    "GEMINI_API_KEY=",
    "GIT_PERSONAL_AUTH=",
    "",
  ].join("\n");
}

export const DUABLE_COMMANDS = {
  dev: `pnpm dev          # web http://localhost:5174 va server http://localhost:3001
pnpm dev:web
pnpm dev:server`,
  agent: `pnpm codebuddy:setup
pnpm opencode:setup`,
  sandbox: `pnpm setup:tcr
pnpm setup:tcr --namespace my-app --local-image node:20`,
  deploy: `pnpm build
pnpm start
npm i -g @cloudbase/cli
pnpm deploy:cloud`,
  db: `pnpm db:generate
pnpm db:push
pnpm db:studio`,
};
