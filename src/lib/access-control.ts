import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc } from "better-auth/plugins/admin/access";

export const statement = {
  ...defaultStatements,
  item: ["create", "read", "update", "delete", "search", "move"],
  settings: ["read", "update"],
} as const;

export const ac = createAccessControl(statement);

export const admin = ac.newRole({
  ...adminAc.statements,
  item: ["create", "read", "update", "delete", "search", "move"],
  settings: ["read", "update"],
});

export const standard = ac.newRole({
  item: ["read", "search", "move"],
});

export type Role = "admin" | "standard";

export const roles = {
  admin: "admin",
  standard: "standard",
} as const;

export const roleList = ac.newRole({
  ...adminAc.statements,
  item: ["read", "search", "move"],
});
