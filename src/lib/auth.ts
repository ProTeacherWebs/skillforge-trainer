import crypto from "crypto";
import { cookies } from "next/headers";
import { eq, and, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { authSessions, users } from "@/db/schema";

const SESSION_COOKIE_NAME = "skillforge_session";
const SESSION_TTL_DAYS = 30;

export interface SafeUser {
  id: string;
  email: string | null;
  name: string;
  isGuest: boolean;
  telegramId: string | null;
  telegramUsername: string | null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function toSafeUser(row: typeof users.$inferSelect): SafeUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    isGuest: row.isGuest,
    telegramId: row.telegramId,
    telegramUsername: row.telegramUsername,
  };
}

export async function createAuthSession(userId: string): Promise<void> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await db.insert(authSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const db = getDb();
    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({ user: users })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(
        and(
          eq(authSessions.tokenHash, tokenHash),
          gt(authSessions.expiresAt, now)
        )
      )
      .limit(1);

    if (rows.length === 0) return null;
    return toSafeUser(rows[0].user);
  } catch {
    return null;
  }
}

export async function getOrCreateUser(): Promise<SafeUser> {
  const existing = await getCurrentUser();
  if (existing) return existing;

  const db = getDb();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  const [guest] = await db
    .insert(users)
    .values({
      name: `Гость #${suffix}`,
      isGuest: true,
    })
    .returning();

  await createAuthSession(guest.id);
  return toSafeUser(guest);
}

export async function clearAuthSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      const db = getDb();
      await db
        .delete(authSessions)
        .where(eq(authSessions.tokenHash, hashToken(rawToken)));
    }
    cookieStore.delete(SESSION_COOKIE_NAME);
  } catch {
    // ignore cleanup errors
  }
}
