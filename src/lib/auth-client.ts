import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";
import type { auth } from "./auth";
import { ac, admin, standard } from "./access-control";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
  },
  plugins: [
    adminClient({
      ac,
      roles: {
        admin,
        standard,
      },
    }),
  ],
});

export type Session = typeof auth.$Infer.Session;
