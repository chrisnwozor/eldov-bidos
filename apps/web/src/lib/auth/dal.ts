import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb, schema } from "@/db";
import type { User, UserRole } from "@/db/schema";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession, verifySession } from "./session-token";

export type CurrentUser = Pick<User, "id" | "email" | "name" | "role" | "mustChangePassword">;

/** The logged-in user, re-checked against the database on every request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;

  const [user] = await getDb()
    .select({
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
      mustChangePassword: schema.users.mustChangePassword,
      isActive: schema.users.isActive,
      sessionVersion: schema.users.sessionVersion,
    })
    .from(schema.users)
    .where(eq(schema.users.id, session.userId))
    .limit(1);

  // Deactivated users and sessions from before a password change are rejected.
  if (!user || !user.isActive || user.sessionVersion !== session.version) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
});

/** For pages: sends anonymous users to the login page. */
export async function requireUser(options: { allowPasswordChange?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword && !options.allowPasswordChange) redirect("/account?first=1");
  return user;
}

export async function requireRole(roles: readonly UserRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/?denied=1");
  return user;
}

/** Members and admins can change data; viewers are read-only. */
export function canEdit(user: CurrentUser): boolean {
  return user.role === "admin" || user.role === "member";
}

export class AuthError extends Error {}

/** For server actions: throws instead of redirecting. */
export async function assertCanEdit(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) throw new AuthError("You need to sign in again.");
  if (!canEdit(user)) throw new AuthError("Your account is read-only.");
  return user;
}

export async function assertAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) throw new AuthError("You need to sign in again.");
  if (user.role !== "admin") throw new AuthError("Only administrators can do this.");
  return user;
}

export async function startSession(userId: string, version: number): Promise<void> {
  const token = await signSession({ userId, version });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}
