import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Le résultat d'analyse est signé par le serveur : le navigateur le conserve mais ne peut pas
// le modifier pour faire baisser un prix. Tous les prix sont recalculés côté serveur.
function secret(): string {
  const s = process.env.ANALYSIS_SIGNING_SECRET;
  if (s) return s;
  if (process.env.APP_ENV === "production") throw new Error("ANALYSIS_SIGNING_SECRET manquant");
  return "milimatiere-test-only-secret";
}

export function sign(payload: unknown): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verify<T>(token: string): T | null {
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", secret()).update(body).digest();
  const got = Buffer.from(mac, "base64url");
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  } catch {
    return null;
  }
}

export const newId = () => randomBytes(12).toString("base64url");
