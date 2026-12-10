import { BIP39_ENGLISH } from "./bip39-words";

const INDEX = new Map<string, number>(BIP39_ENGLISH.map((word, index) => [word, index]));

function bitsOf(bytes: Uint8Array): number[] {
  const bits: number[] = [];
  for (const byte of bytes) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  }
  return bits;
}

export async function mnemonicFromEntropy(entropy: Uint8Array): Promise<string> {
  if (entropy.length !== 16 && entropy.length !== 32) throw new Error("Entropy phải là 16 hoặc 32 byte.");
  const bytes = new Uint8Array(entropy);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const bits = bitsOf(entropy);
  const checksum = (entropy.length * 8) / 32;
  for (let i = 0; i < checksum; i++) bits.push((hash[i >> 3]! >> (7 - (i & 7))) & 1);
  const words: string[] = [];
  for (let i = 0; i < bits.length; i += 11) {
    let index = 0;
    for (let b = 0; b < 11; b++) index = (index << 1) | (bits[i + b] ?? 0);
    const word = BIP39_ENGLISH[index];
    if (!word) throw new Error("Chỉ số từ nằm ngoài bảng BIP39.");
    words.push(word);
  }
  return words.join(" ");
}

export async function createMnemonic(count: 12 | 24): Promise<string> {
  const entropy = crypto.getRandomValues(new Uint8Array(count === 12 ? 16 : 32));
  return mnemonicFromEntropy(entropy);
}

export function isStudyPhrase(phrase: string, count: 12 | 24): boolean {
  const words = phrase.trim().toLowerCase().split(/\s+/);
  if (words.length !== count) return false;
  return words.every((word) => INDEX.has(word));
}
