import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "examforge_session";

function secret() {
  return process.env.AUTH_SECRET || "local-development-change-this-in-production-32chars";
}

export function createSession(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })).toString("base64url");
  const signature = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySession(token: string | undefined) {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.exp > Date.now() ? data.userId as string : null;
  } catch {
    return null;
  }
}

export async function currentUserId() {
  const store = await cookies();
  return verifySession(store.get(COOKIE)?.value);
}

export const sessionCookie = COOKIE;
