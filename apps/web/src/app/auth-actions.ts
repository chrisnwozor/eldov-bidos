"use server";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { endSession, getCurrentUser, startSession } from "@/lib/auth/dal";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyAgainstDummy, verifyPassword } from "@/lib/auth/password";
import { recordAudit } from "@/lib/settings";

const passwordRule = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(200);

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const db = getDb();
  // Simple brute-force protection: 10 failed attempts per email per 15 minutes.
  const [{ failures }] = await db
    .select({ failures: count() })
    .from(schema.auditEvents)
    .where(
      and(
        eq(schema.auditEvents.action, "login_failed"),
        eq(schema.auditEvents.summary, `Failed sign-in for ${email}`),
        gt(schema.auditEvents.createdAt, new Date(Date.now() - 15 * 60 * 1000)),
      ),
    );
  if (failures >= 10) {
    return { error: "Too many failed attempts. Wait 15 minutes and try again." };
  }

  const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  const valid = user ? await verifyPassword(password, user.passwordHash) : await verifyAgainstDummy(password);
  if (!user || !valid || !user.isActive) {
    await recordAudit({ actorId: null, action: "login_failed", entityType: "user", entityId: user?.id ?? null, summary: `Failed sign-in for ${email}` });
    return { error: "Email or password is incorrect." };
  }

  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
  await startSession(user.id, user.sessionVersion);
  await recordAudit({ actorId: user.id, action: "login", entityType: "user", entityId: user.id, summary: `${user.name} signed in` });
  redirect(user.mustChangePassword ? "/account?first=1" : safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}

const setupSchema = z.object({
  orgName: z.string().trim().min(2, "Enter the organisation name.").max(80),
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.email("Enter a valid email.").transform((v) => v.toLowerCase()),
  password: passwordRule,
});

/** Creates the very first administrator. Only works while there are no users. */
export async function setupAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const input = setupSchema.parse(Object.fromEntries(formData));
    const db = getDb();
    const passwordHash = await hashPassword(input.password);
    const created = await db.transaction(async (tx) => {
      // Lock so two people can't both become the first admin.
      await tx.execute(sql`lock table users in exclusive mode`);
      const [{ total }] = await tx.select({ total: count() }).from(schema.users);
      if (total > 0) throw new UserFacingError("Setup has already been completed. Please sign in.");
      await tx
        .insert(schema.settings)
        .values({ id: 1, orgName: input.orgName })
        .onConflictDoUpdate({ target: schema.settings.id, set: { orgName: input.orgName } });
      const [user] = await tx
        .insert(schema.users)
        .values({ email: input.email, name: input.name, passwordHash, role: "admin" })
        .returning();
      return user;
    });
    await startSession(created.id, created.sessionVersion);
    await recordAudit({ actorId: created.id, action: "setup", entityType: "user", entityId: created.id, summary: `${created.name} set up ${input.orgName} BidOS` });
  } catch (error) {
    return toActionError(error);
  }
  redirect("/");
}

const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    password: passwordRule,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The new passwords don't match." })
  .refine((v) => v.password !== v.current, { message: "Choose a password different from the current one." });

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const current = await getCurrentUser();
    if (!current) redirect("/login");
    const input = changePasswordSchema.parse(Object.fromEntries(formData));
    const db = getDb();
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, current.id)).limit(1);
    if (!user || !(await verifyPassword(input.current, user.passwordHash))) {
      return { error: "Your current password is incorrect." };
    }
    const [updated] = await db
      .update(schema.users)
      .set({
        passwordHash: await hashPassword(input.password),
        mustChangePassword: false,
        sessionVersion: user.sessionVersion + 1, // signs out other devices
      })
      .where(eq(schema.users.id, user.id))
      .returning();
    await startSession(updated.id, updated.sessionVersion);
    await recordAudit({ actorId: user.id, action: "password_changed", entityType: "user", entityId: user.id, summary: `${user.name} changed their password` });
  } catch (error) {
    return toActionError(error);
  }
  redirect("/?password=changed");
}
