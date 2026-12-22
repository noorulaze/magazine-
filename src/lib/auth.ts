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
import { OFFICIAL_CONTACT_EMAIL } from "./constants";
import type { SessionUser } from "./types";

const SESSION_COOKIE = "al_irshad_session";
const SECRET_FILE = path.join(process.cwd(), "data", ".session-secret");

declare global {
  var __alIrshadRuntimeSecret: string | undefined;
  var __alIrshadRevokedTokens: Map<string, number> | undefined;
}

const WEAK_ADMIN_PASSWORDS = new Set([
  "admin",
  "admin123",
  "password",
  "123456",
  "12345678",
  "irshad@2026",
  "qwerty",
]);

function timingSafeCompareStrings(a: string, b: string): boolean {
  const da = crypto.createHash("sha256").update(a, "utf8").digest();
  const db = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(da, db);
}

function tokenDigest(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

function getRevokedTokenMap(): Map<string, number> {
  if (!global.__alIrshadRevokedTokens) {
    global.__alIrshadRevokedTokens = new Map();
  }
  const map = global.__alIrshadRevokedTokens;
  if (map.size > 500) {
    const now = Date.now();
    for (const [k, exp] of map.entries()) {
      if (exp <= now) map.delete(k);
    }
  }
  return map;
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

  if (isVercelWithoutPersistentDb()) {
    throw new Error(
      "SESSION_SECRET environment variable must be configured when persistent database storage is unavailable."
    );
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

    const digest = tokenDigest(token);
    const revokedMap = getRevokedTokenMap();
    if (revokedMap.has(digest)) {
      return null;
    }
    if (!isVercelWithoutPersistentDb()) {
      try {
        const revRow = await dbGet<{ value: string }>(
          "SELECT value FROM app_settings WHERE key = ? LIMIT 1",
          [`revoked_tok:${digest.slice(0, 40)}`]
        );
        if (revRow) {
          revokedMap.set(digest, decoded.exp);
          return null;
        }
      } catch {
        // Fail closed when persistent DB revocation state cannot be verified
        return null;
      }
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

  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: useSecure,
    path: "/",
    maxAge: 0,
  });
  store.delete(SESSION_COOKIE);
}

export async function revokeSessionToken(token: string | undefined): Promise<void> {
  if (!token) return;
  const digest = tokenDigest(token);
  const expFallback = Date.now() + 1000 * 60 * 60 * 24 * 7;
  getRevokedTokenMap().set(digest, expFallback);

  if (!isVercelWithoutPersistentDb()) {
    try {
      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [`revoked_tok:${digest.slice(0, 40)}`, String(expFallback), new Date().toISOString()]
      );
    } catch {
      // In-memory revocation still stays active cleanly
    }
  }
}

export async function getRawSessionCookieToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value;
}

export function getConfiguredAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || "admin123").trim().toLowerCase();
}

export function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || OFFICIAL_CONTACT_EMAIL)
    .trim()
    .toLowerCase();
}

export function getEnvAdminConfig(): {
  configured: boolean;
  username: string;
  primaryEmail: string;
  legacyEmail: string;
  passwordHash: string;
  plainPassword: string;
  fingerprint: string;
} {
  const username = getConfiguredAdminUsername();
  const primaryEmail = getConfiguredAdminEmail();
  const legacyEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const rawHash = (process.env.ADMIN_PASSWORD_HASH || "").trim();
  const rawPlain = process.env.ADMIN_PASSWORD || "";

  const validHash =
    rawHash.includes(":") && rawHash.split(":").every((part) => part.length > 0)
      ? rawHash
      : "";

  const plainOk =
    Boolean(rawPlain) &&
    rawPlain.trim().length >= 8 &&
    !WEAK_ADMIN_PASSWORDS.has(rawPlain.trim().toLowerCase());

  const configured = Boolean(validHash || plainOk);
  const fingerprint = configured
    ? crypto
        .createHash("sha256")
        .update(`${username}|${primaryEmail}|${validHash || rawPlain}`, "utf8")
        .digest("hex")
        .slice(0, 24)
    : "";

  return {
    configured,
    username,
    primaryEmail,
    legacyEmail,
    passwordHash: validHash,
    plainPassword: plainOk ? rawPlain : "",
    fingerprint,
  };
}

export function verifyEnvAdminCredentials(
  identifierInput: string,
  passwordInput: string
): { configured: boolean; valid: boolean } {
  const cfg = getEnvAdminConfig();
  if (!cfg.configured) {
    return { configured: false, valid: false };
  }
  const normalizedId = identifierInput.trim().toLowerCase();
  const idMatches =
    timingSafeCompareStrings(normalizedId, cfg.primaryEmail) ||
    timingSafeCompareStrings(normalizedId, cfg.username) ||
    (Boolean(cfg.legacyEmail) && timingSafeCompareStrings(normalizedId, cfg.legacyEmail));

  if (!idMatches || !passwordInput) {
    return { configured: true, valid: false };
  }

  let passMatches = false;
  if (cfg.passwordHash) {
    passMatches = verifyPassword(passwordInput, cfg.passwordHash);
  } else if (cfg.plainPassword) {
    passMatches = timingSafeCompareStrings(passwordInput, cfg.plainPassword);
  }

  return { configured: true, valid: passMatches };
}

export function resolveAdminDisplayEmail(
  storedEmail: string | undefined,
  envPrimaryEmail: string,
  envUsername: string
): string {
  const cleaned = String(storedEmail ?? "").trim().toLowerCase();
  if (
    cleaned &&
    cleaned.includes("@") &&
    !cleaned.endsWith("@alirshad.org") &&
    cleaned !== envUsername
  ) {
    return cleaned;
  }
  return envPrimaryEmail;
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
        email: resolveAdminDisplayEmail(
          dbUser.email,
          getConfiguredAdminEmail(),
          getConfiguredAdminUsername()
        ),
        name: dbUser.name,
        role: dbUser.role,
      };
    } catch {
      return null;
    }
  }

  return user;
}
