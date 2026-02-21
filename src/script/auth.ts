import "dotenv/config"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { admin } from "better-auth/plugins"
import { db } from "./db"
import { createAccessControl } from "better-auth/plugins/access"
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access"

const statement = {
  ...defaultStatements,
  item: ["create", "read", "update", "delete", "search", "move"],
  settings: ["read", "update"],
} as const

const ac = createAccessControl(statement)

const adminRole = ac.newRole({
  ...adminAc.statements,
  item: ["create", "read", "update", "delete", "search", "move"],
  settings: ["read", "update"],
})

const standard = ac.newRole({
  item: ["read", "search", "move"],
})

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_BASE_URL,
  secret: process.env.BETTER_AUTH_SECRET,

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },

  database: drizzleAdapter(db, {
    provider: "pg",
  }),

  plugins: [
    admin({
      ac,
      roles: {
        admin: adminRole,
        standard,
      },
    }),
  ],
})
