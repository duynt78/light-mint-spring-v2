import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const ITEMS = [
  { to: "/", label: "Tổng quan", hue: 332 },
  { to: "/market", label: "Thị trường", hue: 198 },
  { to: "/news", label: "Tin tức", hue: 28 },
  { to: "/stocks", label: "Chứng khoán", hue: 48 },
  { to: "/estate", label: "Bất động sản", hue: 24 },
  { to: "/learn", label: "Nghiên cứu", hue: 262 },
  { to: "/lab", label: "Phòng lab", hue: 152 },
  { to: "/create", label: "Sáng tạo", hue: 312 },
  { to: "/platform", label: "Nền tảng", hue: 176 },
  { to: "/links", label: "Affiliate Marketing", hue: 12 },
  { to: "/connect", label: "Kết nối ví", hue: 214 },
  { to: "/san-airdrop", label: "Săn airdrop", hue: 58 },
  { to: "/airdrops", label: "Airdrops", hue: 78 },
  { to: "/games", label: "Game", hue: 128 },
  { to: "/archive", label: "archive", hue: 42 },
  { to: "/satosi", label: "Satosi", hue: 200 },
  { to: "/nation", label: "Nation", hue: 18 },
  { to: "/novel", label: "Viết tiểu thuyết", hue: 330 },
  { to: "/cong-ty", label: "Quản lí công ty", hue: 222 },
  { to: "/tong-hop", label: "Tổng hợp", hue: 300 },
  { to: "/tuvi", label: "Tử vi", hue: 286 },
  { to: "/ketnoi", label: "Trồng cây nhớ người", hue: 190 },
  { to: "/chua", label: "Đi Chùa", hue: 92 },
  { to: "/pick", label: "Chọn số", hue: 236 },
  { to: "/nha-tro", label: "Quản lí nhà trọ", hue: 106 },
  { to: "/convert", label: "Chuyển đổi file", hue: 168 },
  { to: "/toolai", label: "Tool AI", hue: 268 },
  { to: "/dunatu", label: "Dunatu", hue: 140 },
  { to: "/not-nhac", label: "Nốt nhạc", hue: 18 },
  { to: "/video-to-mp3", label: "Video to mp3", hue: 350 },
  { to: "/chat", label: "Chat AI", hue: 348 },
] as const;

type Dot = {
  ang: number;
  rad: number;
  spd: number;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  hue: number;
  size: number;
};

const PER = 72;
const MODE_MS = 5600;

function makeDots(hue: number): Dot[] {
  return Array.from({ length: PER }, () => {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.22 + Math.random() * 0.72;
    return {
      ang,
      rad,
      spd: 0.28 + Math.random() * 0.45,
      x: Math.cos(ang) * rad,
      y: Math.sin(ang) * rad,
      px: Math.cos(ang) * rad,
      py: Math.sin(ang) * rad,
      vx: 0,
      vy: 0,
      hue: hue + (Math.random() - 0.5) * 36,
      size: Math.random() < 0.12 ? 2.2 : 0.7 + Math.random() * 1.3,
    };
  });
}

function pull(dot: Dot, target: number, dt: number, spin: number) {
  dot.ang += spin * dot.spd * dt;
  dot.rad += (target - dot.rad) * Math.min(1, dt * 0.55);
  dot.x = Math.cos(dot.ang) * dot.rad;
  dot.y = Math.sin(dot.ang) * dot.rad;
}

function step(dot: Dot, mode: number, dt: number) {
  dot.px = dot.x;
  dot.py = dot.y;
  if (mode === 0) {
    pull(dot, 0.06, dt, 0.6);
    return;
  }
  if (mode === 1) {
    pull(dot, 0.9, dt, 0.35);
    return;
  }
  if (mode === 2) {
    dot.ang += dot.spd * 0.85 * dt;
    dot.rad += dt * 0.11;
    if (dot.rad > 0.96) dot.rad = 0.06;
    dot.x = Math.cos(dot.ang) * dot.rad;
    dot.y = Math.sin(dot.ang) * dot.rad;
    return;
  }
  if (mode === 3) {
    dot.vy += 0.42 * dt;
    dot.y += dot.vy * dt;
    dot.x += Math.sin(dot.ang) * 0.06 * dt;
    if (dot.y > 0.84) {
      dot.y = 0.84;
      dot.vy = -(0.16 + (dot.spd % 0.2));
    }
    if (dot.x > 0.9) dot.x = 0.9;
    if (dot.x < -0.9) dot.x = -0.9;
    return;
  }
  if (mode === 4 || mode === 5) {
    pull(dot, dot.rad, dt, mode === 4 ? 1 : -1);
    return;
  }
  if (mode === 6) {
    dot.y += (0.22 + dot.spd * 0.18) * dt;
    dot.x += Math.sin(dot.ang + dot.y * 5) * 0.1 * dt;
    if (dot.y > 1.08) {
      dot.y = -1.15 - Math.random() * 0.4;
      dot.x = (Math.random() - 0.5) * 1.7;
      dot.py = dot.y;
      dot.px = dot.x;
    }
    return;
  }
  dot.vx += (Math.random() - 0.5) * 0.55 * dt;
  dot.vy += (Math.random() - 0.5) * 0.55 * dt;
  dot.vx *= Math.pow(0.45, dt);
  dot.vy *= Math.pow(0.45, dt);
  dot.x += dot.vx * dt;
  dot.y += dot.vy * dt;
  const reach = Math.hypot(dot.x, dot.y);
  if (reach > 0.96) {
    dot.x = (dot.x / reach) * 0.72;
    dot.y = (dot.y / reach) * 0.72;
  }
}

export function NavOrbs() {
  const box = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    const stage = box.current;
    const surface = canvas.current;
    if (!stage || !surface) return;
    const ctx = surface.getContext("2d");
    if (!ctx) return;
    const clouds = ITEMS.map((item) => makeDots(item.hue));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      if (surface.width !== Math.floor(width * ratio) || surface.height !== Math.floor(height * ratio)) {
        surface.width = Math.floor(width * ratio);
        surface.height = Math.floor(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#070b16";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(255,255,255,0.04)";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const origin = stage.getBoundingClientRect();
      ITEMS.forEach((item, index) => {
        const node = cells.current[index];
        if (!node) return;
        const rect = node.getBoundingClientRect();
        const cx = rect.left - origin.left + rect.width / 2;
        const cy = rect.top - origin.top + rect.height / 2;
        const radius = Math.min(rect.width, rect.height) * 0.46;
        const mode = reduce ? 2 : Math.floor((now + index * 1100) / MODE_MS) % 8;
        const dots = clouds[index];
        ctx.beginPath();
        ctx.strokeStyle = `hsla(${item.hue}, 90%, 62%, 0.35)`;
        ctx.lineWidth = 1.5;
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        for (const dot of dots) {
          if (!reduce) step(dot, mode, dt);
          const wave = Math.sin(now * 0.003 + dot.ang * 5 + index) * 0.09;
          const x = cx + (dot.x + Math.cos(now * 0.002 + dot.ang) * 0.04) * radius;
          const y = cy + (dot.y + wave) * radius;
          const px = cx + dot.px * radius;
          const py = cy + dot.py * radius;
          ctx.strokeStyle = `hsla(${dot.hue}, 95%, 68%, 0.45)`;
          ctx.lineWidth = dot.size * 0.7;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.fillStyle = `hsla(${dot.hue}, 100%, 74%, 0.95)`;
          ctx.beginPath();
          ctx.arc(x, y, dot.size, 0, Math.PI * 2);
          ctx.fill();
        }
        const hole = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius * 0.62);
        hole.addColorStop(0, "rgba(7,11,22,0.9)");
        hole.addColorStop(1, "rgba(7,11,22,0)");
        ctx.fillStyle = hole;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
      frame = window.requestAnimationFrame(draw);
    };
    frame = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <section ref={box} className="relative overflow-hidden rounded-2xl border border-border" aria-label="Mục trên thanh công cụ">
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div className="relative grid grid-cols-3 gap-1 p-2">
        {ITEMS.map((item, index) => (
          <Link
            key={item.to}
            ref={(node) => {
              cells.current[index] = node;
            }}
            to={item.to}
            search={item.to === "/market" ? { q: "", sort: "rank", side: "all" } : undefined}
            className="flex aspect-square items-center justify-center px-2 text-center"
          >
            <span className="max-w-[9rem] text-xl leading-none font-bold text-[#00FFFF] drop-shadow-[0_0_14px_#00FFFF] sm:text-3xl">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
