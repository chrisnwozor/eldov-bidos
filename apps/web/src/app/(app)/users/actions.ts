"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { userRole } from "@/db/schema";
import { type ActionState, toActionError, UserFacingError } from "@/lib/action-state";
import { assertAdmin } from "@/lib/auth/dal";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/lib/auth/password";
import { recordAudit } from "@/lib/settings";

const createSchema = z.object({
  name: z.string().trim().min(2, "Enter the person's name.").max(100),
  email: z.email("Enter a valid email.").transform((v) => v.toLowerCase()),
  role: z.enum(userRole.enumValues),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Temporary password must be at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
});

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    const input = createSchema.parse(Object.fromEntries(formData));
    const db = getDb();
    const [exists] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, input.email)).limit(1);
    if (exists) throw new UserFacingError("A user with that email already exists.");
    const [user] = await db
      .insert(schema.users)
      .values({
        name: input.name,
        email: input.email,
        role: input.role,
        passwordHash: await hashPassword(input.password),
        mustChangePassword: true,
      })
      .returning({ id: schema.users.id });
    await recordAudit({ actorId: admin.id, action: "user_created", entityType: "user", entityId: user.id, summary: `${admin.name} added ${input.name} as ${input.role}` });
    revalidatePath("/users");
    return { ok: `${input.name} can now sign in with ${input.email} and the temporary password. They'll be asked to change it.` };
  } catch (error) {
    return toActionError(error);
  }
}

/** Prevents locking everyone out by removing the last active admin. */
async function assertNotLastAdmin(userId: string) {
  const [{ admins }] = await getDb()
    .select({ admins: count() })
    .from(schema.users)
    .where(and(eq(schema.users.role, "admin"), eq(schema.users.isActive, true), ne(schema.users.id, userId)));
  if (admins === 0) throw new UserFacingError("There must be at least one active administrator.");
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    const id = z.uuid().parse(formData.get("id"));
    const role = z.enum(userRole.enumValues).parse(formData.get("role"));
    const isActive = formData.get("isActive") === "on";
    const db = getDb();
    const [target] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    if (!target) throw new UserFacingError("User not found.");
    if (target.role === "admin" && (role !== "admin" || !isActive)) await assertNotLastAdmin(id);

    await db
      .update(schema.users)
      .set({
        role,
        isActive,
        // Deactivating ends their sessions immediately.
        sessionVersion: isActive === target.isActive ? target.sessionVersion : target.sessionVersion + 1,
      })
      .where(eq(schema.users.id, id));
    await recordAudit({
      actorId: admin.id,
      action: "user_updated",
      entityType: "user",
      entityId: id,
      summary: `${admin.name} set ${target.name} to ${role}${isActive ? "" : " (deactivated)"}`,
    });
    revalidatePath("/users");
    return { ok: "Saved." };
  } catch (error) {
    return toActionError(error);
  }
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const admin = await assertAdmin();
    const id = z.uuid().parse(formData.get("id"));
    const password = z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Temporary password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(200)
      .parse(formData.get("password"));
    const db = getDb();
    const [target] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    if (!target) throw new UserFacingError("User not found.");
    await db
      .update(schema.users)
      .set({ passwordHash: await hashPassword(password), mustChangePassword: true, sessionVersion: target.sessionVersion + 1 })
      .where(eq(schema.users.id, id));
    await recordAudit({ actorId: admin.id, action: "password_reset", entityType: "user", entityId: id, summary: `${admin.name} reset the password for ${target.name}` });
    return { ok: `Password reset. ${target.name} must change it at next sign-in.` };
  } catch (error) {
    return toActionError(error);
  }
}
