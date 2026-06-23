import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db/db";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { ac, admin as adminRole, standard } from "./access-control";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
} from "./email";

export const auth = betterAuth({
  rateLimit: {
    enabled: true,
    window: 60,
    max: 10,
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false, // TODO: set to true after verifying existing users have emailVerified=true in DB
    minPasswordLength: 8,
    maxPasswordLength: 128,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
  },

  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
    sendOnSignUp: true,
  },

  session: {
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

  database: drizzleAdapter(db, {
    provider: "pg",
  }),

  plugins: [
    nextCookies(),
    admin({
      ac,
      roles: {
        admin: adminRole,
        standard,
      },
    }),
  ],


});

export type Session = typeof auth.$Infer.Session;
