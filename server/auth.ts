import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/* Kata sandi staf disimpan sebagai hash scrypt di tabel terpisah (tidak pernah ikut data rumah makan
   yang dikirim ke browser). Sesi masuk = token acak; yang disimpan di server hanya hash-nya. */

export const DEMO_PASSWORD = "demo1234";
export const SESSION_DAYS = 30;

export function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const h = scryptSync(pw, salt, 32, { N: 16384, r: 8, p: 1 });
  return `s1$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string) {
  const [v, saltHex, hashHex] = stored.split("$");
  if (v !== "s1" || !saltHex || !hashHex) return false;
  const want = Buffer.from(hashHex, "hex");
  const got = scryptSync(pw, Buffer.from(saltHex, "hex"), want.length, { N: 16384, r: 8, p: 1 });
  return got.length === want.length && timingSafeEqual(got, want);
}

export const newToken = () => randomBytes(32).toString("base64url");
export const tokenKey = (t: string) => createHash("sha256").update(t).digest("hex");

export function passwordProblem(pw: unknown): string | null {
  if (typeof pw !== "string" || pw.length < 8) return "Kata sandi minimal 8 karakter.";
  if (pw.length > 72) return "Kata sandi maksimal 72 karakter.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Kata sandi harus berisi huruf dan angka.";
  return null;
}
