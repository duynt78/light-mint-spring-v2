"""Bot Honadu — 10.000 USD giấy, chỉ các đồng bạn chỉ định.

Giá là giá đóng nến 1 giờ của OKX. Không bịa giá, không ví, không lệnh thật.

  python honadu.py --symbols BTC,ETH,SOL --hours 48 --seed 42
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.request

FIRE_BELOW = 0.40
COOLDOWN_H = 6
FEE = 0.001
MAX_FRAC = 0.15
MAX_OPEN = 3
MAX_PER_HOUR = 6
START_USD = 10_000.0
SYMBOLS: list[str] = []

DESKS = [
    ("RADAR", ["SCOUT", "FEED", "SIGNAL"]),
    ("RESEARCH", ["MEMORY", "MEMORY-2"]),
    ("EXECUTION", ["EXEC", "SNIPER", "ROUTER", "AGENT 01", "AGENT 02", "AGENT 03", "AGENT 04", "AGENT 05", "AGENT 06", "AGENT 07"]),
    ("RISK", ["RISK"]),
    ("AUDIT", ["HEDGE", "AUDIT-2"]),
    ("TREASURY", ["VAULT"]),
]


class Rng:
    def __init__(self, seed: int) -> None:
        self.state = seed & 0xFFFFFFFF

    def pull(self) -> float:
        t = (self.state + 0x6D2B79F5) & 0xFFFFFFFF
        t = (t ^ (t >> 15)) * (t | 1) & 0xFFFFFFFF
        t ^= (t + ((t ^ (t >> 7)) * (t | 61) & 0xFFFFFFFF)) & 0xFFFFFFFF
        self.state = t & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def closes(symbol: str) -> list[float]:
    url = f"https://www.okx.com/api/v5/market/candles?instId={symbol}-USDT&bar=1H&limit=100"
    req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": "honadu-paper"})
    with urllib.request.urlopen(req, timeout=12) as res:
        payload = json.load(res)
    if payload.get("code") != "0":
        raise RuntimeError(f"OKX từ chối {symbol}")
    rows = []
    for row in reversed(payload.get("data") or []):
        price = float(row[4])
        if price > 0:
            rows.append(price)
    if not rows:
        raise RuntimeError(f"Không có nến {symbol}")
    return rows


def build(seed: int) -> dict:
    agents = []
    for desk, names in DESKS:
        for name in names:
            agents.append(
                {
                    "name": name,
                    "desk": desk,
                    "score": 0.32 if name == "MEMORY-2" else 0.45 if name == "FEED" else 0.62,
                    "budget": 1.0,
                    "rev": 1,
                    "loose": name == "MEMORY-2",
                    "pnl": 0.0,
                }
            )
    return {
        "hour": 0,
        "rng": Rng(seed),
        "wallet": START_USD,
        "fees": 0.0,
        "agents": agents,
        "open": [],
        "trades": [],
        "log": [],
        "last_fire": -99,
        "fired": set(),
        "pass_at": 0.62,
        "blocks": 0,
        "frozen": False,
    }


def seat(state: dict, name: str) -> dict | None:
    return next((item for item in state["agents"] if item["name"] == name), None)


def step(state: dict, prices: dict[str, float], symbols: list[str]) -> None:
    book = [symbol for symbol in symbols if prices.get(symbol, 0) > 0]
    if not book:
        return
    state["hour"] += 1
    hour = state["hour"]
    entries = 0
    research = [item for item in state["agents"] if item["desk"] == "RESEARCH"]
    traders = [item for item in state["agents"] if item["desk"] == "EXECUTION"]
    for index in range(min(3, len(book))):
        symbol = book[(hour + index) % len(book)]
        price = prices[symbol]
        if any(pos["symbol"] == symbol for pos in state["open"]):
            continue
        reviewer = research[index % 2]
        if state["rng"].pull() <= (0.72 if reviewer["loose"] else state["pass_at"] - 0.2):
            continue
        trader = traders[int(state["rng"].pull() * len(traders))]
        usd = min(state["wallet"] * MAX_FRAC, 1000 * trader["budget"])
        fee = usd * FEE
        deny = ""
        if state["frozen"]:
            deny = "RISK đóng băng ví"
        elif len(state["open"]) >= MAX_OPEN:
            deny = "RISK chặn lệnh thứ 4"
        elif entries >= MAX_PER_HOUR:
            deny = "RISK chặn quá 6 lệnh/giờ"
        elif not (usd > 1) or usd + fee > state["wallet"]:
            deny = "RISK chặn size vượt 15% ví"
        if deny:
            state["blocks"] += 1
            state["log"].append(f"h{hour:02d}  {deny} · {symbol}")
            continue
        state["wallet"] -= usd + fee
        state["fees"] += fee
        entries += 1
        state["open"].append({"symbol": symbol, "usd": usd, "qty": usd / price, "entry": price, "agent": trader["name"], "hour": hour, "loose": reviewer["loose"]})

    still = []
    for pos in state["open"]:
        exit_px = prices.get(pos["symbol"], 0)
        if hour - pos["hour"] < 2 or not exit_px > 0:
            still.append(pos)
            continue
        proceeds = pos["qty"] * exit_px
        fee = proceeds * FEE
        pnl = round(proceeds - fee - (pos["usd"] + pos["usd"] * FEE), 2)
        state["wallet"] += proceeds - fee
        state["fees"] += fee
        owner = seat(state, pos["agent"])
        if owner:
            owner["pnl"] = round(owner["pnl"] + pnl, 2)
            owner["score"] = min(0.95, max(0.05, owner["score"] + (pnl / max(pos["usd"], 1)) * 0.8))
        if pnl / max(pos["usd"], 1) <= -0.02:
            state["pass_at"] = min(0.8, state["pass_at"] + 0.01)
            state["log"].append(f"h{hour:02d}  AUDIT siết ngưỡng sau lệnh lỗ {pos['symbol']}")
        state["trades"].append({"symbol": pos["symbol"], "agent": pos["agent"], "pnl": pnl, "hour": hour})
    state["open"] = still
    if state["wallet"] < START_USD * 0.5:
        state["frozen"] = True
    roster = [item for item in state["agents"] if item["desk"] != "TREASURY"]
    best = max(roster, key=lambda item: item["score"])
    best["budget"] = round(min(2.0, best["budget"] + 0.2), 2)
    if hour - state["last_fire"] >= COOLDOWN_H:
        pool = [item for item in roster if item["name"] not in state["fired"]]
        worst = min(pool, key=lambda item: item["score"])
        if worst["score"] < FIRE_BELOW:
            worst["rev"] += 1
            worst["loose"] = False
            worst["score"] = 0.6
            worst["budget"] = 1.0
            state["fired"].add(worst["name"])
            state["last_fire"] = hour
            state["log"].append(f"h{hour:02d}  fired {worst['name']}  điểm dưới 0.40 · AUDIT viết lại bản {worst['rev']}")


def report(state: dict) -> str:
    lines = [
        "HONADU  vốn gốc 10,000 USD  ·  chỉ đồng đã chọn",
        f"ví {state['wallet']:.2f} USD   phí {state['fees']:.2f}   chặn {state['blocks']}   đóng băng {state['frozen']}",
        "",
    ]
    lines.append("ĐÃ ĐÓNG")
    if not state["trades"]:
        lines.append("  (chưa có)")
    for trade in state["trades"][-12:]:
        lines.append(f"  {trade['symbol']:<8} {trade['agent']:<10} {trade['pnl']:+.2f}")
    lines.append("")
    lines.append("NHẬT KÝ")
    lines.extend(state["log"][-16:] or ["  (trống)"])
    return "\n".join(lines)


def parse_symbols(raw: str) -> list[str]:
    out = []
    for part in raw.split(","):
        symbol = "".join(ch for ch in part.upper() if ch.isalnum())
        if symbol and symbol not in out:
            out.append(symbol)
    return out[:8]


def main() -> int:
    parser = argparse.ArgumentParser(description="Mô phỏng Honadu trên nến thật")
    parser.add_argument("--symbols", default=",".join(SYMBOLS))
    parser.add_argument("--hours", type=int, default=48)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()
    symbols = parse_symbols(args.symbols)
    if not symbols:
        print("Chọn đồng. Ví dụ: python honadu.py --symbols BTC,ETH,SOL", file=sys.stderr)
        return 2
    paths: dict[str, list[float]] = {}
    for symbol in symbols:
        try:
            paths[symbol] = closes(symbol)
            print(f"{symbol}  {len(paths[symbol])} nến 1 giờ", flush=True)
        except Exception as error:
            print(f"Bỏ {symbol}: {error}", flush=True)
    if not paths:
        print("Không lấy được giá. Dừng, không bịa.", file=sys.stderr)
        return 1
    limit = min(max(1, args.hours), min(len(rows) for rows in paths.values()))
    state = build(args.seed & 0xFFFFFFFF)
    kept = [symbol for symbol in symbols if symbol in paths]
    for index in range(limit):
        prices = {symbol: paths[symbol][index] for symbol in kept}
        before = len(state["log"])
        step(state, prices, kept)
        for line in state["log"][before:]:
            print(line, flush=True)
    print("", flush=True)
    print(report(state), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
