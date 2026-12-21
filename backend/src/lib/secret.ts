// PIN dan kode kedai disimpan sebagai "scrypt$<salt hex>$<hash hex>". Token acak cukup sha256.

import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { badRequest } from "./httpError";

const scrypt = promisify(scryptCb) as (secret: string, salt: Buffer, len: number) => Promise<Buffer>;
const KEY_LEN = 32;

export async function hashSecret(secret: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${(await scrypt(secret, salt, KEY_LEN)).toString("hex")}`;
}

export async function verifySecret(secret: string, stored: string) {
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || hash?.length !== KEY_LEN * 2) return false;
  return timingSafeEqual(await scrypt(secret, Buffer.from(salt, "hex"), KEY_LEN), Buffer.from(hash, "hex"));
}

export const newToken = () => randomBytes(32).toString("base64url");
export const tokenId = (token: string) => createHash("sha256").update(token).digest("hex");

export const PIN_LENGTH = 8;

/** Angka sama semua (11111111) atau berurutan (12345678, 87654321) terlalu mudah ditebak. */
export function isWeakPin(pin: string) {
  const step = Number(pin[1]) - Number(pin[0]);
  if (Math.abs(step) > 1) return false;
  for (let i = 1; i < pin.length; i++) if (Number(pin[i]) - Number(pin[i - 1]) !== step) return false;
  return true;
}

export function assertPin(pin: unknown): string {
  if (typeof pin !== "string" || !/^\d+$/.test(pin) || pin.length !== PIN_LENGTH) throw badRequest(`PIN harus tepat ${PIN_LENGTH} angka.`);
  if (isWeakPin(pin)) throw badRequest("PIN ini terlalu mudah ditebak. Hindari angka kembar atau berurutan.");
  return pin;
}

/** PIN awal acak, ditampilkan sekali ke admin. */
export function randomPin(): string {
  const pin = String(randomInt(0, 10 ** PIN_LENGTH)).padStart(PIN_LENGTH, "0");
  return isWeakPin(pin) ? randomPin() : pin;
}

export function assertShopCode(code: unknown): string {
  const c = typeof code === "string" ? code.trim() : "";
  if (c.length < 8 || c.length > 60) throw badRequest("Kode kedai harus 8 sampai 60 karakter.");
  return c;
}
