/** Apps listed in Khám phá → Tổng hợp, each shown in an iframe. Mostly the owner's own web apps, plus a few outside sites such as Kho mở. */
export type HubApp = { slug: string; title: string; url: string };

export const HUB_APPS: readonly HubApp[] = [
  { slug: "xuong-video", title: "Xưởng video", url: "https://xuong-video-ai.duynt78.workers.dev" },
  { slug: "giong-noi", title: "Tạo giọng nói âm thanh", url: "https://dunatu.duynt78.workers.dev/" },
  { slug: "ai-content", title: "AI Content", url: "https://dutuna-ai-content-vn.earlycoach8.chatgpt.site" },
  { slug: "dutuna-studio", title: "Dutuna Studio", url: "https://dutuna-app-launch-studio-v1.vercel.app" },
  { slug: "general-ai", title: "General AI", url: "https://open-general-ai.duynt78.workers.dev/" },
  { slug: "tao-tat-ca", title: "Tạo tất cả", url: "https://taotatca1.vercel.app" },
  { slug: "y-tuong-hinh-anh", title: "Ý tưởng thành hình ảnh", url: "https://dutamarket-ai-studio.vercel.app" },
  { slug: "dung-video", title: "Dựng video", url: "https://dutamarketaistudiov7.vercel.app" },
  { slug: "tro-ly-ai", title: "Trợ lý AI cá nhân", url: "https://hotuhu-troly.vercel.app" },
  { slug: "kho-noi-bo", title: "Kho nội bộ hỏi trợ lý", url: "https://cong-viec2.vercel.app" },
  { slug: "dutuna-cskh", title: "Dutuna CSKH", url: "https://dutuna-flow.vercel.app" },
  { slug: "quan-ly-7-phong", title: "Quản lý 7 phòng", url: "https://aquan-ly-7-phong-ban-office-3d.vercel.app" },
  { slug: "tram-deal", title: "Trạm Deal", url: "https://tram-deal1.vercel.app" },
  { slug: "skill-manager", title: "Skill Manager", url: "https://skills-manager-swart.vercel.app" },
  { slug: "search-cccd", title: "Search CCCD", url: "https://cccd2.vercel.app" },
  { slug: "nghien-cuu-nguon", title: "Nghiên cứu nguồn", url: "https://dutuna-multisearch-v1.vercel.app" },
  { slug: "marketing-tu-dong", title: "Marketing tự động", url: "https://dutamarket-marketing-v1.vercel.app" },
  { slug: "dung-video-thiet-bi", title: "Dựng video trên thiết bị", url: "https://dutamarketaistudiov7.vercel.app" },
  { slug: "dutuna-search24", title: "Dutuna Search24", url: "https://dutunadecimalv24random.vercel.app" },
  { slug: "thu-vien-osint", title: "Thư viện OSINT", url: "https://dutuna-v3-1-fixed.vercel.app" },
  { slug: "dutuna-scan11", title: "Dutuna Scan11", url: "https://scanner11radom.vercel.app" },
  { slug: "puzzle", title: "Puzzle", url: "https://bitcoin-puzzle-solver1.vercel.app" },
  { slug: "check-key", title: "Check key", url: "https://test-gilt-five-13.vercel.app" },
  { slug: "trade-vang", title: "Trade vàng", url: "https://duyhutrade.vercel.app" },
  { slug: "kho-mo", title: "Kho mở", url: "https://khomo.info.vn/" },
  { slug: "app-th", title: "App TH", url: "https://kit.camie.vn/" },
  { slug: "ai-tool", title: "AI tool", url: "https://dutuna-ai-tools.duynt78.workers.dev" },
  { slug: "xuong-karaoke", title: "Xưởng karaoke", url: "https://xuong-karaoke.vercel.app" },
  { slug: "search-viec", title: "Search việc", url: "https://searchviec.vercel.app/" },
];

export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
