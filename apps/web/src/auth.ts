import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

import {
  getAllowedEmails,
  isGoogleSignInAllowed,
} from "@/lib/auth/allow-list"

/**
 * Auth.js (NextAuth v5) configuration.
 *
 * Server-only environment variables:
 * - AUTH_SECRET: signs and encrypts the JWT session cookie. Auth.js reads it.
 * - AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET: Google OAuth client credentials.
 * - AUTH_TRUST_HOST=true: trust the host header set by the Azure Container
 *   Apps proxy. Auth.js reads it.
 * - ALLOWED_EMAILS: comma-separated, case-insensitive allow-list. Empty or
 *   missing means every sign-in is denied.
 *
 * Sessions use the JWT strategy, so the app needs no user, account or session
 * tables. Authorization is the email allow-list only; there are no roles yet.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/sign-in",
    error: "/access-denied",
  },
  callbacks: {
    signIn({ account, profile }) {
      return isGoogleSignInAllowed({
        provider: account?.provider,
        emailVerified: profile?.email_verified,
        email: profile?.email,
        allowedEmails: getAllowedEmails(),
      })
    },
  },
})
