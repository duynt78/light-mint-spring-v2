import { ripemd160 } from "@noble/hashes/legacy.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { getPublicKey, utils } from "@noble/secp256k1";

export type AddressType = "legacy" | "p2sh" | "segwit";

const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function base58Encode(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (const byte of bytes) {
    let carry = byte;
    for (let j = 0; j < digits.length; j++) {
      carry += (digits[j] ?? 0) << 8;
      digits[j] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((d) => ALPHABET[d] ?? "").join("");
}

function hash160(data: Uint8Array): Uint8Array {
  return ripemd160(sha256(data));
}

function checksummed(payload: Uint8Array): Uint8Array {
  const check = sha256(sha256(payload)).slice(0, 4);
  const full = new Uint8Array(payload.length + 4);
  full.set(payload);
  full.set(check, payload.length);
  return full;
}

function polymod(values: number[]): number {
  const GENERATOR = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const value of values) {
    const top = chk >> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ value;
    for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= GENERATOR[i] ?? 0;
  }
  return chk;
}

function hrpExpand(hrp: string): number[] {
  const ret: number[] = [];
  for (let p = 0; p < hrp.length; p++) ret.push(hrp.charCodeAt(p) >> 5);
  ret.push(0);
  for (let p = 0; p < hrp.length; p++) ret.push(hrp.charCodeAt(p) & 31);
  return ret;
}

function convertBits(data: number[], fromBits: number, toBits: number, pad: boolean): number[] | null {
  let acc = 0;
  let bits = 0;
  const ret: number[] = [];
  const maxv = (1 << toBits) - 1;
  for (const value of data) {
    if (value < 0 || value >> fromBits) return null;
    acc = (acc << fromBits) | value;
    bits += fromBits;
    while (bits >= toBits) {
      bits -= toBits;
      ret.push((acc >> bits) & maxv);
    }
  }
  if (pad) {
    if (bits) ret.push((acc << (toBits - bits)) & maxv);
  } else if (bits >= fromBits || (acc << (toBits - bits)) & maxv) return null;
  return ret;
}

function bech32Encode(hrp: string, data: number[]): string {
  const values = hrpExpand(hrp).concat(data).concat([0, 0, 0, 0, 0, 0]);
  const mod = polymod(values) ^ 1;
  const checksum: number[] = [];
  for (let p = 0; p < 6; p++) checksum.push((mod >> (5 * (5 - p))) & 31);
  return hrp + "1" + data.concat(checksum).map((d) => CHARSET[d] ?? "").join("");
}

export function addressFromPrivate(privateKey: Uint8Array, type: AddressType): string | null {
  if (!utils.isValidSecretKey(privateKey)) return null;
  const pub = getPublicKey(privateKey, true);
  const h160 = hash160(pub);
  if (type === "legacy" || type === "p2sh") {
    const payload = new Uint8Array(21);
    if (type === "legacy") {
      payload[0] = 0x00;
      payload.set(h160, 1);
    } else {
      const redeem = new Uint8Array(22);
      redeem[0] = 0x00;
      redeem[1] = 0x14;
      redeem.set(h160, 2);
      payload[0] = 0x05;
      payload.set(hash160(redeem), 1);
    }
    return base58Encode(checksummed(payload));
  }
  const words = convertBits(Array.from(h160), 8, 5, true);
  if (!words) return null;
  return bech32Encode("bc", [0].concat(words));
}

export function toWif(privateKey: Uint8Array, compressed: boolean): string {
  const payload = new Uint8Array(compressed ? 34 : 33);
  payload[0] = 0x80;
  payload.set(privateKey, 1);
  if (compressed) payload[33] = 0x01;
  return base58Encode(checksummed(payload));
}

export function normalizePattern(pattern: string): string {
  return pattern.replace(/'(\([^)]*\))/g, (_, group: string) => group.slice(1, -1)).replace(/[()'"]/g, "");
}

export function matchesPattern(address: string, pattern: string): boolean {
  const pat = normalizePattern(pattern);
  if (!pat.includes("*")) return address.startsWith(pat);
  const parts = pat.split("*");
  if (parts.length === 2) return address.startsWith(parts[0] ?? "") && address.endsWith(parts[1] ?? "");
  let idx = 0;
  for (const part of parts) {
    if (!part) continue;
    const found = address.indexOf(part, idx);
    if (found === -1) return false;
    idx = found + part.length;
  }
  return true;
}

export function patternIssue(pattern: string, type: AddressType): string | null {
  const pat = type === "segwit" ? normalizePattern(pattern).toLowerCase() : normalizePattern(pattern);
  if (!pat) return "Nhập ít nhất một pattern.";
  const fixed = pat.replace(/\*/g, "");
  const base = type === "segwit" ? "bc1q" : type === "p2sh" ? "3" : "1";
  const extra = fixed.toLowerCase().startsWith(base) ? fixed.length - base.length : fixed.length;
  if (extra < 1) return "Pattern quá ngắn — thêm ít nhất một ký tự sau tiền tố, nếu không gần như địa chỉ nào cũng khớp.";
  if (extra > 4) return "Pattern dài quá 4 ký tự riêng. Máy học sẽ tìm rất lâu; hãy rút ngắn.";
  return null;
}
