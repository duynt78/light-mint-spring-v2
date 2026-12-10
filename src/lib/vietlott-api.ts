import { createServerFn } from "@tanstack/react-start";

export type Game = "power" | "mega" | "lotto";

export type PickRow = {
  rank: number;
  numbers: number[];
  special?: number;
  score: number;
  even: number;
  odd: number;
  high: number;
  low: number;
  sum: number;
  leading: number;
  hasSeed: boolean;
};

export type BandStat = { label: string; count: number; target: number };

type Draw = { main: number[]; special: number | null };

const GAMES = {
  power: { min: 1, max: 55, pick: 6, high: 28, bands: ["01-11", "12-22", "23-33", "34-44", "45-55"] },
  mega: { min: 1, max: 45, pick: 6, high: 22, bands: ["01-09", "10-19", "20-29", "30-39", "40-45"] },
  lotto: { min: 1, max: 35, pick: 5, high: 18, bands: [] as string[] },
} as const;

let memory = new Map<Game, { at: number; draws: Draw[] }>();

async function pull(url: string): Promise<string> {
  const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

function asNums(value: unknown, size: number, max: number): number[] | null {
  if (!Array.isArray(value) || value.length !== size) return null;
  const nums = value.map((n) => Number(n));
  if (nums.some((n) => !Number.isInteger(n) || n < 1 || n > max)) return null;
  return [...nums].sort((a, b) => a - b);
}

async function loadHistory(game: Game): Promise<Draw[]> {
  const hit = memory.get(game);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.draws;
  const draws: Draw[] = [];
  const seen = new Set<string>();
  const push = (main: number[] | null, special: number | null) => {
    if (!main) return;
    const key = main.join(",");
    if (seen.has(key)) return;
    seen.add(key);
    draws.push({ main, special });
  };
  try {
    if (game === "power") {
      const json = JSON.parse(await pull("https://raw.githubusercontent.com/leoodz/vn-vietlott/main/results/power6x55.json")) as {
        numbers?: unknown;
        result?: unknown;
      }[];
      for (const row of json) push(asNums(row.numbers ?? row.result, 6, 55), null);
    } else if (game === "mega") {
      const text = await pull("https://raw.githubusercontent.com/vietvudanh/vietlott-data/main/data/power645.jsonl");
      for (const line of text.split("\n")) {
        if (!line.trim()) continue;
        try {
          const row = JSON.parse(line) as { result?: unknown };
          push(asNums(row.result, 6, 45), null);
        } catch {
          /* bỏ dòng hỏng */
        }
      }
    } else {
      try {
        const json = JSON.parse(await pull("https://raw.githubusercontent.com/leoodz/vn-vietlott/main/results/lotto535.json")) as {
          numbers?: unknown;
          main?: unknown;
          special?: unknown;
        }[];
        for (const row of json) {
          const special = Number(row.special);
          push(asNums(row.numbers ?? row.main, 5, 35), Number.isInteger(special) ? special : null);
        }
      } catch {
        /* nguồn chính không có thì dùng nguồn dự phòng */
      }
      if (draws.length < 100) {
        const text = await pull("https://raw.githubusercontent.com/vietvudanh/vietlott-data/main/data/power535.jsonl");
        for (const line of text.split("\n")) {
          if (!line.trim()) continue;
          try {
            const row = JSON.parse(line) as { result?: unknown };
            if (!Array.isArray(row.result) || row.result.length < 6) continue;
            const special = Number(row.result[5]);
            push(asNums(row.result.slice(0, 5), 5, 35), Number.isInteger(special) ? special : null);
          } catch {
            /* bỏ dòng hỏng */
          }
        }
      }
    }
  } catch {
    if (hit) return hit.draws;
  }
  if (draws.length > 0) memory.set(game, { at: Date.now(), draws });
  return draws;
}

function entropy(nums: number[]): number {
  const gaps = nums.slice(1).map((n, i) => n - nums[i]);
  const sum = gaps.reduce((a, b) => a + b, 0);
  if (sum === 0) return 0;
  return -gaps.reduce((acc, gap) => {
    const p = gap / sum;
    return acc + p * Math.log(p + 1e-12);
  }, 0);
}

function freqScore(nums: number[], freq: Map<number, number>, total: number, max: number): number {
  const avg = total / max || 1;
  return nums.reduce((acc, n) => acc + (1 - Math.abs((freq.get(n) ?? 0) - avg) / (avg + 1)), 0);
}

function sample(pool: number[], size: number): number[] {
  const copy = [...pool];
  for (let i = 0; i < size; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, size).sort((a, b) => a - b);
}

function sixValid(nums: number[], relax: boolean): boolean {
  const set = new Set(nums);
  if (!relax && ((set.has(1) && set.has(2)) || (set.has(2) && set.has(3)))) return false;
  const even = nums.filter((n) => n % 2 === 0).length;
  return relax ? even >= 0 && even <= 6 : even >= 1 && even <= 5;
}

function pickSix(game: "power" | "mega", draws: Draw[], count: number, seeds: number[]) {
  const spec = GAMES[game];
  const freq = new Map<number, number>();
  for (const draw of draws) for (const n of draw.main) freq.set(n, (freq.get(n) ?? 0) + 1);
  const totalFreq = [...freq.values()].reduce((a, b) => a + b, 0) || 1;
  const history = new Set(draws.map((d) => d.main.join(",")));
  const recent = new Set(draws.slice(-30).map((d) => d.main.join(",")));
  const poolNums = Array.from({ length: spec.max }, (_, i) => i + 1);
  const rest = poolNums.filter((n) => !seeds.includes(n));
  const need = spec.pick - seeds.length;
  const want = count * 30;
  const pool: { nums: number[]; score: number }[] = [];
  const seen = new Set<string>();
  let tries = 0;
  while (pool.length < want && tries < want * 80) {
    tries += 1;
    const nums = seeds.length ? [...seeds, ...sample(rest, need)].sort((a, b) => a - b) : sample(poolNums, spec.pick);
    const key = nums.join(",");
    if (history.has(key) || recent.has(key) || seen.has(key)) continue;
    if (!sixValid(nums, seeds.length > 0 && tries > want * 40)) continue;
    const sum = nums.reduce((a, b) => a + b, 0);
    const even = nums.filter((n) => n % 2 === 0).length;
    const low = nums.filter((n) => n <= spec.high).length;
    const sumScore = game === "power" ? (sum >= 120 && sum <= 200 ? 1 : sum >= 100 && sum <= 220 ? 0.6 : 0.2) : sum >= 110 && sum <= 190 ? 1 : sum >= 90 && sum <= 210 ? 0.6 : 0.2;
    const score =
      0.22 * freqScore(nums, freq, totalFreq, spec.max) +
      0.2 * (entropy(nums) / 2) +
      0.18 * sumScore +
      0.16 * ((1 - Math.abs(even - 3) / 3) * 0.5 + (1 - Math.abs(low - 3) / 3) * 0.5) +
      0.14 * ((nums[5] - nums[0]) / (spec.max - 1)) +
      0.1 * Math.max(0, 1 - nums.slice(1).filter((n, i) => n - nums[i] === 1).length * 0.25);
    seen.add(key);
    pool.push({ nums, score });
  }
  pool.sort((a, b) => b.score - a.score);
  const chosen = pool.slice(0, count);
  const raw = chosen.map((row) => row.score);
  const hi = Math.max(...raw, 0);
  const lo = Math.min(...raw, 0);
  const rows: PickRow[] = chosen.map((row, index) => {
    const norm = hi > lo ? (row.score - lo) / (hi - lo) : 1;
    const even = row.nums.filter((n) => n % 2 === 0).length;
    return {
      rank: index + 1,
      numbers: row.nums,
      score: Math.round((50 + 40 * norm) * 100) / 100,
      even,
      odd: row.nums.length - even,
      high: row.nums.filter((n) => n > spec.high).length,
      low: row.nums.filter((n) => n <= spec.high).length,
      sum: row.nums.reduce((a, b) => a + b, 0),
      leading: row.nums[0],
      hasSeed: seeds.length > 0 && seeds.every((n) => row.nums.includes(n)),
    };
  });
  return { rows, bands: [] as BandStat[], historyCount: draws.length };
}

function lottoValid(nums: number[], seeds: number[]): boolean {
  const set = new Set(nums);
  const locked = (a: number, b: number) => seeds.includes(a) && seeds.includes(b);
  if (!locked(1, 2) && set.has(1) && set.has(2)) return false;
  if (!locked(2, 3) && set.has(2) && set.has(3)) return false;
  const even = nums.filter((n) => n % 2 === 0).length;
  return even >= 1 && even <= 4;
}

function pickLotto(draws: Draw[], count: number, seeds: number[]) {
  const freq = new Map<number, number>();
  const freqSp = new Map<number, number>();
  for (const draw of draws) {
    for (const n of draw.main) freq.set(n, (freq.get(n) ?? 0) + 1);
    if (draw.special != null) freqSp.set(draw.special, (freqSp.get(draw.special) ?? 0) + 1);
  }
  const totalFreq = [...freq.values()].reduce((a, b) => a + b, 0) || 1;
  const history = new Set(draws.map((d) => d.main.join(",")));
  const poolNums = Array.from({ length: 35 }, (_, i) => i + 1);
  const rest = poolNums.filter((n) => !seeds.includes(n));
  const need = 5 - seeds.length;
  const want = count * 8;
  const pool: { nums: number[]; special: number; score: number }[] = [];
  const seen = new Set<string>();
  let usedOne = false;
  let tries = 0;
  while (pool.length < want && tries < want * 800) {
    tries += 1;
    const nums = seeds.length ? [...seeds, ...sample(rest, need)].sort((a, b) => a - b) : sample(poolNums, 5);
    const special = 1 + Math.floor(Math.random() * 12);
    const key = nums.join(",");
    if (history.has(key) || seen.has(key) || !lottoValid(nums, seeds)) continue;
    if (nums.includes(1) && !seeds.includes(1)) {
      if (usedOne) continue;
      usedOne = true;
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    const even = nums.filter((n) => n % 2 === 0).length;
    const low = nums.filter((n) => n <= 18).length;
    const sumScore = sum >= 60 && sum <= 140 ? 1 : sum >= 50 && sum <= 150 ? 0.6 : 0.2;
    const avgSp = [...freqSp.values()].reduce((a, b) => a + b, 0) / 12 || 1;
    const base =
      0.25 * freqScore(nums, freq, totalFreq, 35) +
      0.2 * (entropy(nums) / 2) +
      0.18 * sumScore +
      0.15 * ((1 - Math.abs(even - 2.5) / 2.5) * 0.5 + (1 - Math.abs(low - 2.5) / 2.5) * 0.5) +
      0.12 * ((nums[4] - nums[0]) / 34) +
      0.1 * Math.max(0, 1 - nums.slice(1).filter((n, i) => n - nums[i] === 1).length * 0.3);
    const spScore = 1 - Math.abs((freqSp.get(special) ?? 0) - avgSp) / (avgSp + 1);
    seen.add(key);
    pool.push({ nums, special, score: base * 0.9 + 0.1 * spScore });
  }
  pool.sort((a, b) => b.score - a.score);
  const rows: PickRow[] = pool.slice(0, count).map((row, index) => {
    const even = row.nums.filter((n) => n % 2 === 0).length;
    return {
      rank: index + 1,
      numbers: row.nums,
      special: row.special,
      score: Math.round(row.score * 10000) / 10000,
      even,
      odd: row.nums.length - even,
      high: row.nums.filter((n) => n > 18).length,
      low: row.nums.filter((n) => n <= 18).length,
      sum: row.nums.reduce((a, b) => a + b, 0),
      leading: row.nums[0],
      hasSeed: seeds.length > 0 && seeds.every((n) => row.nums.includes(n)),
    };
  });
  return { rows, bands: [] as BandStat[], historyCount: draws.length };
}

export const findNumbers = createServerFn({ method: "POST" })
  .validator((input: unknown) => {
    const raw = input && typeof input === "object" ? (input as { game?: unknown; count?: unknown; seeds?: unknown }) : {};
    const game: Game = raw.game === "mega" || raw.game === "lotto" ? raw.game : "power";
    const count = Math.max(5, Math.min(20, Math.floor(Number(raw.count) || 10)));
    const spec = GAMES[game];
    const seeds = Array.isArray(raw.seeds)
      ? [...new Set(raw.seeds.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= spec.min && n <= spec.max))].sort((a, b) => a - b).slice(0, 3)
      : [];
    return { game, count, seeds };
  })
  .handler(async ({ data }) => {
    const draws = await loadHistory(data.game);
    const found = data.game === "lotto" ? pickLotto(draws, data.count, data.seeds) : pickSix(data.game, draws, data.count, data.seeds);
    return { game: data.game, ...found, seeds: data.seeds };
  });
