import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies, headers } from "next/headers";
import {
  dbGet,
  dbRun,
  isPostgresConfigured,
  isVercelRuntime,
  isVercelWithoutPersistentDb,
} from "./db";
import type { SessionUser } from "./types";

const SESSION_COOKIE = "al_irshad_session";
const SECRET_FILE = path.join(process.cwd(), "data", ".session-secret");

declare global {
  var __alIrshadRuntimeSecret: string | undefined;
}

async function getSessionSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET || process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (global.__alIrshadRuntimeSecret) {
    return global.__alIrshadRuntimeSecret;
  }

  if (!isVercelRuntime()) {
    try {
      const dir = path.dirname(SECRET_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (fs.existsSync(SECRET_FILE)) {
        const saved = fs.readFileSync(SECRET_FILE, "utf8").trim();
        if (saved.length >= 32) {
          global.__alIrshadRuntimeSecret = saved;
          return saved;
        }
      }
      const generated = crypto.randomBytes(48).toString("hex");
      fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
      global.__alIrshadRuntimeSecret = generated;
      return generated;
    } catch {
      // fall through cleanly
    }
  }

  if (isPostgresConfigured()) {
    try {
      const row = await dbGet<{ value: string }>(
        "SELECT value FROM app_settings WHERE key = 'session_secret' LIMIT 1"
      );
      if (row?.value && row.value.length >= 32) {
        global.__alIrshadRuntimeSecret = row.value;
        return row.value;
      }
      const generated = crypto.randomBytes(48).toString("hex");
      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ('session_secret', ?, ?)
         ON CONFLICT(key) DO NOTHING`,
        [generated, new Date().toISOString()]
      );
      const reread = await dbGet<{ value: string }>(
        "SELECT value FROM app_settings WHERE key = 'session_secret' LIMIT 1"
      );
      const finalSecret = reread?.value || generated;
      global.__alIrshadRuntimeSecret = finalSecret;
      return finalSecret;
    } catch {
      // fall through cleanly
    }
  }

  const ephemeral = crypto.randomBytes(48).toString("hex");
  global.__alIrshadRuntimeSecret = ephemeral;
  return ephemeral;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHash] = stored.split(":");
  if (!salt || !originalHash) return false;
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const originalBuffer = Buffer.from(originalHash, "hex");
  if (hashBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, originalBuffer);
}

interface TokenPayload extends SessionUser {
  exp: number;
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  const payload: TokenPayload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const secret = await getSessionSecret();
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionUser | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const secret = await getSessionSecret();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    if (!decoded.userId || !decoded.email || decoded.role !== "admin") {
      return null;
    }
    return {
      userId: Number(decoded.userId),
      email: String(decoded.email),
      name: String(decoded.name),
      role: String(decoded.role),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const store = await cookies();
  const hdrs = await headers();
  const proto = hdrs.get("x-forwarded-proto") || "";
  const host = (hdrs.get("host") || "").toLowerCase();
  const isLoopback =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");
  const useSecure =
    proto === "https" ||
    process.env.FORCE_SECURE_COOKIE === "true" ||
    (process.env.NODE_ENV === "production" && !isLoopback);
  const token = await signSessionToken(user);
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecure,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return null;

  if (!isVercelWithoutPersistentDb()) {
    try {
      const dbUser = await dbGet<{
        id: number;
        email: string;
        name: string;
        role: string;
      }>("SELECT id, email, name, role FROM users WHERE id = ? LIMIT 1", [
        user.userId,
      ]);
      if (!dbUser || dbUser.role !== "admin") {
        return null;
      }
      return {
        userId: Number(dbUser.id),
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role,
      };
    } catch {
      return null;
    }
  }

  return user;
}
