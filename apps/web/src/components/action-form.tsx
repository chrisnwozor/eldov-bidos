"use client";

import { createContext, useActionState, useContext, useEffect, useRef, useTransition, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/action-state";
import { Button, Notice, type ButtonVariant } from "./ui";

// Lets submit buttons inside an ActionForm show a pending state.
const PendingContext = createContext(false);

/** A form bound to a server action that shows the action's error/success message. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state?.ok) formRef.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      action={formAction}
      // Submitting this way keeps what the user typed when the action returns an
      // error (React's default resets the whole form after every submission).
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className={className}
    >
      {state?.error ? <div className="mb-3"><Notice tone="error">{state.error}</Notice></div> : null}
      {state?.ok ? <div className="mb-3"><Notice tone="success">{state.ok}</Notice></div> : null}
      <PendingContext.Provider value={isPending}>{children}</PendingContext.Provider>
    </form>
  );
}

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  className,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const { pending: formPending } = useFormStatus();
  const pending = useContext(PendingContext) || formPending;
  return (
    <Button type="submit" variant={variant} disabled={pending} className={className}>
      {pending ? (pendingText ?? "Saving…") : children}
    </Button>
  );
}

/** Submit button that asks for confirmation first (for deletes). */
export function ConfirmSubmitButton({ children, message, variant = "danger" }: { children: ReactNode; message: string; variant?: ButtonVariant }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </Button>
  );
}
