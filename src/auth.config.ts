import type { NextAuthConfig } from "next-auth";

/**
 * Config condivisa ed edge-safe (nessun import di Prisma/bcrypt).
 * Usata dal middleware e fusa con i provider in `auth.ts`.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    authorized({ auth }) {
      // Il matcher del middleware già esclude /login, /register e gli asset:
      // qui basta richiedere una sessione valida per tutto il resto.
      return !!auth?.user;
    },
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  providers: [],
} satisfies NextAuthConfig;
