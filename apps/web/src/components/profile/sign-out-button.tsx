"use client";

import { LogOutIcon } from "lucide-react";
import { signOut } from "next-auth/react";

import { Button } from "@/components/ui/button";

export function SignOutButton() {
  return (
    <Button
      type="button"
      variant="outline"
      className="gap-2 rounded-lg bg-white"
      onClick={() => {
        void signOut({ redirectTo: "/sign-in" });
      }}
    >
      <LogOutIcon aria-hidden="true" />
      Sign out
    </Button>
  );
}
