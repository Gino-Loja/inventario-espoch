import { auth } from "./auth";
import { headers } from "next/headers";
import { ac, admin, standard, roles, type Role } from "./access-control";

export { ac, admin, standard, roles, type Role };

export const permissions = {
  item: {
    create: "item:create",
    read: "item:read",
    update: "item:update",
    delete: "item:delete",
    search: "item:search",
    move: "item:move",
  },
  user: {
    create: "user:create",
    read: "user:read",
    update: "user:update",
    delete: "user:delete",
    manage: "user:manage",
  },
  settings: {
    read: "settings:read",
    update: "settings:update",
  },
} as const;

type PermissionValues<T extends Record<string, Record<string, string>>> = {
  [K in keyof T]: T[K][keyof T[K]];
}[keyof T];

export type Permission = PermissionValues<typeof permissions>;

export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
}

export async function requireAuth() {
  const session = await getCurrentUser();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

export async function requirePermission(resource: keyof typeof permissions, actions: string[]) {
  const session = await requireAuth();
  const role = session.user.role as Role;

  const result = await auth.api.userHasPermission({
    body: {
      userId: session.user.id,
      permissions: {
        [resource]: actions,
      },
    },
  });

  if (!result?.success) {
    throw new Error(`Forbidden: Missing permission ${resource}:${actions.join(",")}`);
  }

  return session;
}

export async function requireRole(requiredRole: Role) {
  const session = await requireAuth();
  const role = session.user.role as Role;

  if (role !== requiredRole && role !== roles.admin) {
    throw new Error(`Forbidden: Requires role ${requiredRole}`);
  }

  return session;
}

export async function requireAdmin() {
  return requireRole(roles.admin);
}

export function checkPermission(session: { user: { role: string | null } } | null, permission: Permission): boolean {
  if (!session) return false;
  const role = session.user.role as Role;

  const [resource, action] = permission.split(":") as [keyof typeof permissions, string];
  const roleConfig = role === "admin" ? admin : standard;
  const resourcePermissions = roleConfig.statements[resource as keyof typeof roleConfig.statements];

  return resourcePermissions?.includes(action as never) ?? false;
}

export function isAdmin(session: { user: { role: string | null } } | null): boolean {
  if (!session) return false;
  return session.user.role === roles.admin;
}
