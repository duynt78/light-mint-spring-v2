/// <reference lib="webworker" />
/**
 * Vanity-address search worker for `src/components/study-vanity.tsx`.
 *
 * Protocol:
 *   in  -> { cmd: "start", type: AddressType, patterns: string[] } | { cmd: "stop" }
 *   out -> { attempts: number, found: { pattern, address, hex }[] }
 *
 * Generates fresh random private keys locally (crypto.getRandomValues), derives the
 * address and reports matches. Nothing leaves the browser.
 */
import { addressFromPrivate, bytesToHex, matchesPattern, type AddressType } from "@/lib/btc-address";

type Hit = { pattern: string; address: string; hex: string };
type StartMessage = { cmd: "start"; type: AddressType; patterns: string[] };
type StopMessage = { cmd: "stop" };

const REPORT_EVERY_MS = 250;
const BATCH = 64;

let running = false;

function search(type: AddressType, patterns: string[]) {
  const wanted = patterns.map((pattern) => ({
    original: pattern,
    test: type === "segwit" ? pattern.toLowerCase() : pattern,
  }));
  let attempts = 0;
  let found: Hit[] = [];
  let lastReport = Date.now();

  const tick = () => {
    if (!running) return;
    for (let i = 0; i < BATCH; i++) {
      const key = new Uint8Array(32);
      crypto.getRandomValues(key);
      const address = addressFromPrivate(key, type);
      attempts++;
      if (!address) continue;
      for (const item of wanted) {
        if (matchesPattern(address, item.test)) {
          found.push({ pattern: item.original, address, hex: bytesToHex(key) });
        }
      }
    }
    const now = Date.now();
    if (now - lastReport >= REPORT_EVERY_MS || found.length > 0) {
      postMessage({ attempts, found });
      attempts = 0;
      found = [];
      lastReport = now;
    }
    // Yield so a "stop" message (or terminate) is processed promptly.
    setTimeout(tick, 0);
  };
  tick();
}

self.onmessage = (event: MessageEvent<StartMessage | StopMessage>) => {
  const data = event.data;
  if (data.cmd === "stop") {
    running = false;
    return;
  }
  if (data.cmd === "start") {
    running = true;
    search(data.type, data.patterns);
  }
};
