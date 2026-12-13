import { randomBytes, timingSafeEqual } from "node:crypto";

export function generateSecret(byteLength = 24): string {
  return randomBytes(byteLength).toString("base64url");
}

export function secretsEqual(a: string, b: string): boolean {
  try {
    const left = Buffer.from(a, "utf8");
    const right = Buffer.from(b, "utf8");
    if (left.length !== right.length) return false;
    return timingSafeEqual(left, right);
  } catch {
    return false;
  }
}