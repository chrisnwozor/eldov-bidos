import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { AuthError } from "./auth/dal";

export type ActionState = { error?: string; ok?: string } | null;

/** Turns expected failures into a message for the form; re-throws the unexpected. */
export function toActionError(error: unknown): ActionState {
  unstable_rethrow(error); // let redirect()/notFound() through
  if (error instanceof ZodError) {
    return { error: error.issues.map((i) => i.message).join(" ") };
  }
  if (error instanceof AuthError || error instanceof UserFacingError) {
    return { error: error.message };
  }
  console.error(error);
  return { error: "Something went wrong. Please try again." };
}

export class UserFacingError extends Error {}
