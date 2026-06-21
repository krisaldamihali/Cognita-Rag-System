/**
 * Cognita — authentication helpers
 *
 * Lightweight JWT session over SQLite. Production deployments can swap in
 * NextAuth/Clerk by reusing the same User/Session model.
 */
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SECRET = process.env.JWT_SECRET || process.env.SECRET_KEY || "dev-secret-change-me";
const COOKIE = process.env.SESSION_COOKIE_NAME || "cognita_session";
const ONE_WEEK = 60 * 60 * 24 * 7;

export type SessionPayload = {
  userId: string;
  email: string;
  accountType: "INDIVIDUAL" | "ORGANIZATION";
};

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export function signToken(payload: SessionPayload) {
  return jwt.sign(payload, SECRET, { expiresIn: ONE_WEEK });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_WEEK,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function requireUser() {
  const s = await getSession();
  if (!s) return null;
  return prisma.user.findUnique({ where: { id: s.userId } });
}
