"use client";

import { useSession } from "./session-context";
import { authClient } from "./auth-client";
import { roles, type Role } from "./access-control";

export function usePermissions() {
  const { session } = useSession();

  const role = session?.user?.role as Role | undefined;

  const hasPermission = (resource: string, actions: string[]): boolean => {
    if (!role) return false;
    return authClient.admin.checkRolePermission({
      role,
      permissions: {
        [resource]: actions,
      },
    });
  };

  const hasRole = (requiredRole: Role): boolean => {
    if (!role) return false;
    if (role === roles.admin) return true;
    return role === requiredRole;
  };

  const isAdmin = (): boolean => {
    return role === roles.admin;
  };

  const isStandard = (): boolean => {
    return role === roles.standard;
  };

  return {
    role,
    hasPermission,
    hasRole,
    isAdmin,
    isStandard,
    isAuthenticated: !!session,
  };
}
