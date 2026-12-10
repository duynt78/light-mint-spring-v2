import { Link } from "@tanstack/react-router";

const LESSONS = [
  {
    title: "Vốn giấy",
    body: "Bạn bắt đầu với 100.000 USDT ảo, phí 0.10% mỗi lệnh. Phí tồn tại để bài học giống sổ thật: vào lệnh quá dày sẽ chảy máu vốn.",
  },
  {
    title: "Giá thị trường",
    body: "Bảng giá lấy từ API công khai. Nến lấy từ OKX. Nếu nguồn gián đoạn, lệnh giấy tạm dừng chứ không bịa giá.",
  },
  {
    title: "Nến và xu hướng",
    body: "Mỗi nến là một khoảng thời gian: mở, cao, thấp, đóng. Đóng cửa cao hơn mở là nến tăng. Đỉnh cao hơn và đáy cao hơn là uptrend. Không có thứ tự đó thì giá đang đi ngang.",
  },
  {
    title: "Chỉ báo không tự quyết",
    body: "RSI, đường trung bình và Bollinger chỉ tóm tắt giá đã xảy ra. Dùng chúng để đặt quy tắc nếu-thì, rồi để bot giấy thực thi đúng quy tắc đó.",
  },
  {
    title: "Rủi ro trước lợi nhuận",
    body: "Quyết định mất bao nhiêu trước khi quyết định kiếm bao nhiêu. Một lệnh không nên đốt phần lớn vốn. Tỷ lệ lời/lỗ 2:1 nghĩa là một lệnh đúng bù được hai lệnh sai — vẫn có thể lỗ nếu sai liên tục.",
  },
  {
    title: "Spread giữa hai sàn",
    body: "Cùng một đồng có thể có giá mua và giá bán khác nhau trên OKX và KuCoin. 100 bps bằng 1%. Bot spread chỉ vào khi khoảng hở vượt 70 bps, giữ từ 0,2 đến 3 giây rồi đóng. Nếu khoảng hở không khép, phí hai chân làm lệnh lỗ. Sau lệnh lỗ, bot nghỉ 10 giây và khóa size: không được tăng khối lượng. Size trên 2,0x bị từ chối. Đòn bẩy trên 25x bị từ chối.",
  },
  {
    title: "Bot Honadu",
    body: "Bàn giấy theo tổ chức GrokDesk: 19 agent trên 6 desk và GROK CORE đứng ngoài lệnh. Vốn cố định 10.000 USD. Chỉ chạy các đồng người dùng chọn, ví dụ BTC, ETH, SOL. Giá vào và giá ra lấy từ nến 1 giờ, không tự đặt giá. RISK chặn lệnh quá 15% ví, quá 3 vị thế hoặc quá 6 lệnh mỗi giờ. Mỗi giờ GROK CORE tăng ngân sách ghế điểm cao và sa thải ghế dưới 0.40, không quá một lần mỗi 6 giờ.",
  },
  {
    title: "Dutuna bot",
    body: "Bản giấy theo hai chiến lược của Hummingbot: market making treo lệnh mua và bán quanh giá giữa, và cross-exchange mua sàn rẻ bán sàn đắt khi còn lãi sau phí. Hummingbot thật dùng API key. Gateway thật ký lệnh trên Uniswap, Jupiter, Raydium hoặc Orca bằng private key. Dutuna không nhận khóa và không gửi lệnh. Vốn 10.000 USD. Giá bid và ask lấy từ OKX và KuCoin.",
  },
];

const BOTS = [
  { title: "DCA — Mua định kỳ", risk: "Xu hướng giảm dài vẫn mua tài sản đang rơi. DCA không phải lá chắn lỗ." },
  { title: "RSI — Quá bán / quá mua", risk: "Trong downtrend, RSI có thể nằm vùng quá bán rất lâu." },
  { title: "MA Cross", risk: "Thị trường đi ngang tạo whipsaw, phí ăn mòn vốn." },
  { title: "Grid", risk: "Breakout một chiều sẽ chất vị thế cùng hướng." },
  { title: "Bollinger", risk: "Giá có thể đi trên dải khi biến động nở ra." },
  { title: "Spread — khoảng hở giữa hai sàn", risk: "Phí và độ trễ có thể lớn hơn khoảng hở. Lệch giá bất thường giữa hai nguồn không được vào lệnh.", hash: "spread" },
  { title: "Honadu — 19 agent, 6 desk", risk: "GROK CORE sa thải ghế yếu. Giá lấy từ nến thật, không phải lời khuyên.", hash: "honadu" },
  { title: "Dutuna — market making", risk: "Lệch hàng làm một phía đầy. Bản này không dùng private key và không nối Gateway.", hash: "dutuna" },
];

export function StudyLessons() {
  return (
    <div>
      <h2 className="text-xl font-semibold tracking-tight">Học bot, không học cờ bạc</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Honamduy là bàn giấy. Mọi lệnh dùng USDT ảo. Chiến lược dưới đây là công cụ đọc tín hiệu — chúng không dự báo tương lai và không phải lời khuyên đầu tư.
      </p>
      <div className="mt-5 grid gap-3">
        {LESSONS.map((lesson) => (
          <article key={lesson.title} className="rounded-xl border border-border bg-surface p-4">
            <h3 className="text-base font-semibold">{lesson.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{lesson.body}</p>
          </article>
        ))}
      </div>
      <h3 className="mt-8 text-sm font-medium">Bot tương ứng</h3>
      <ul className="mt-3 grid gap-3">
        {BOTS.map((bot) => (
          <li key={bot.title} className="rounded-xl border border-border bg-surface p-4">
            <h3 className="font-medium">{bot.title}</h3>
            <p className="mt-1 text-sm text-muted">{bot.risk}</p>
            <Link to="/bot" hash={"hash" in bot ? bot.hash : undefined} className="mt-2 inline-flex h-11 items-center text-sm underline">
              Tạo bot
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
