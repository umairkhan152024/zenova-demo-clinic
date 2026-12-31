// ============================================
// FILE: app/lib/auth.js
// ============================================
// NextAuth settings, shared by the auth route and the
// appointments API.
//
// The admin email and password are NOT in the code.
// They are read from environment variables, set in the
// Vercel dashboard (Settings > Environment Variables):
//   ADMIN_EMAIL, ADMIN_PASSWORD, NEXTAUTH_SECRET
// If they are missing, nobody can log in.
// ============================================

import CredentialsProvider from "next-auth/providers/credentials";
import { timingSafeEqual } from "crypto";

// compare two strings in constant time (stops timing attacks)
function safeEqual(a, b) {
  const x = Buffer.from(String(a ?? ""));
  const y = Buffer.from(String(b ?? ""));
  if (x.length !== y.length) return false;
  return timingSafeEqual(x, y);
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;

        // no admin configured: refuse every login
        if (!adminEmail || !adminPassword) return null;

        const emailOk = safeEqual(
          String(credentials?.email || "").trim().toLowerCase(),
          adminEmail.trim().toLowerCase(),
        );
        const passwordOk = safeEqual(credentials?.password, adminPassword);

        if (emailOk && passwordOk) {
          return { id: "1", name: "Clinic Admin", email: adminEmail, role: "admin" };
        }
        return null;
      },
    }),
  ],

  // keep the role inside the session token
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.role = token.role;
      return session;
    },
  },

  // jwt session, expires after 8 hours
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },

  pages: { signIn: "/login" },

  // used to sign the session token; set in Vercel, never in code
  secret: process.env.NEXTAUTH_SECRET,
};
