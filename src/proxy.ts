import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

// Next.js 16 "proxy" convention (ex middleware). Protegge le rotte applicative.
export default auth;

export const config = {
  // Tutto tranne le pagine auth, le API e gli asset statici.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|login|register).*)"],
};
