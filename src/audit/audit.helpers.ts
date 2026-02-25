import { headers } from "next/headers";
import { createAuditLog, type AuditInput } from "./audit.service";

interface UserInfo {
  id: string;
  name: string;
  email: string;
}

export async function getCurrentUserInfo(): Promise<UserInfo | null> {
  try {
    const { getCurrentUser } = await import("@/data/auth");
    const user = await getCurrentUser();
    if (!user) return null;
    return {
      id: user.user.id,
      name: user.user.name,
      email: user.user.email,
    };
  } catch {
    return null;
  }
}

export async function logAction(
  action: AuditInput["action"],
  entityType: AuditInput["entityType"],
  options: {
    entityId?: number;
    oldData?: Record<string, unknown>;
    newData?: Record<string, unknown>;
    description?: string;
    success?: boolean;
    errorMessage?: string;
    userId?: string;
    userName?: string;
    userEmail?: string;
  } = {}
) {
  try {
    const headersList = await headers();
    const user = await getCurrentUserInfo();

    const auditInput: AuditInput = {
      action,
      entityType,
      entityId: options.entityId,
      oldData: options.oldData,
      newData: options.newData,
      description: options.description,
      success: options.success ?? true,
      errorMessage: options.errorMessage,
      userId: user?.id,
      userName: user?.name,
      userEmail: user?.email,
      ipAddress: headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown",
      userAgent: headersList.get("user-agent") || undefined,
    };

    await createAuditLog(auditInput);
  } catch (error) {
    console.error("Failed to log audit action:", error);
  }
}

export async function logItemCreate(itemId: number, itemData: Record<string, unknown>) {
  await logAction("CREATE", "item", {
    entityId: itemId,
    newData: itemData,
    description: `Se creó un nuevo item: ${itemData.name || itemData.code}`,
  });
}

export async function logItemUpdate(itemId: number, oldData: Record<string, unknown>, newData: Record<string, unknown>) {
  await logAction("UPDATE", "item", {
    entityId: itemId,
    oldData,
    newData,
    description: `Se actualizó el item: ${newData.name || newData.code || oldData.name || oldData.code}`,
  });
}

export async function logItemDelete(itemId: number, itemData: Record<string, unknown>) {
  await logAction("DELETE", "item", {
    entityId: itemId,
    oldData: itemData,
    description: `Se eliminó el item: ${itemData.name || itemData.code}`,
  });
}

export async function logItemMove(itemId: number, fromLocation: string, toLocation: string) {
  await logAction("MOVE", "item", {
    entityId: itemId,
    description: `Se movió el item de "${fromLocation}" a "${toLocation}"`,
  });
}

export async function logCategoryCreate(categoryId: number, categoryData: Record<string, unknown>) {
  await logAction("CREATE", "category", {
    entityId: categoryId,
    newData: categoryData,
    description: `Se creó una nueva categoría: ${categoryData.name}`,
  });
}

export async function logCategoryUpdate(categoryId: number, oldData: Record<string, unknown>, newData: Record<string, unknown>) {
  await logAction("UPDATE", "category", {
    entityId: categoryId,
    oldData,
    newData,
    description: `Se actualizó la categoría: ${newData.name || oldData.name}`,
  });
}

export async function logCategoryDelete(categoryId: number, categoryData: Record<string, unknown>) {
  await logAction("DELETE", "category", {
    entityId: categoryId,
    oldData: categoryData,
    description: `Se eliminó la categoría: ${categoryData.name}`,
  });
}

export async function logLocationCreate(locationId: number, locationData: Record<string, unknown>) {
  await logAction("CREATE", "location", {
    entityId: locationId,
    newData: locationData,
    description: `Se creó una nueva ubicación: ${locationData.name}`,
  });
}

export async function logLocationUpdate(locationId: number, oldData: Record<string, unknown>, newData: Record<string, unknown>) {
  await logAction("UPDATE", "location", {
    entityId: locationId,
    oldData,
    newData,
    description: `Se actualizó la ubicación: ${newData.name || oldData.name}`,
  });
}

export async function logLocationDelete(locationId: number, locationData: Record<string, unknown>) {
  await logAction("DELETE", "location", {
    entityId: locationId,
    oldData: locationData,
    description: `Se eliminó la ubicación: ${locationData.name}`,
  });
}

export async function logLoginAction(success: boolean = true, errorMessage?: string) {
  const user = await getCurrentUserInfo();
  
  await logAction("LOGIN", "session", {
    description: success 
      ? (user ? `Usuario ${user.name} inició sesión` : "Sesión iniciada")
      : `Falló intento de inicio de sesión`,
    success,
    errorMessage,
    userId: user?.id,
    userName: user?.name,
    userEmail: user?.email,
  });
}

export async function logLogoutAction() {
  const user = await getCurrentUserInfo();
  
  await logAction("LOGOUT", "session", {
    description: user ? `Usuario ${user.name} cerró sesión` : "Sesión cerrada",
    userId: user?.id,
    userName: user?.name,
    userEmail: user?.email,
  });
}

export async function logAccess(path: string, description?: string) {
  await logAction("ACCESS", "session", {
    description: description || `Accedió a ${path}`,
  });
}

export async function logExport(entityType: AuditInput["entityType"], count: number, filters?: string) {
  await logAction("EXPORT", entityType, {
    description: `Se exportaron ${count} ${entityType}(s)${filters ? ` con filtros: ${filters}` : ""}`,
  });
}

export async function logImport(entityType: AuditInput["entityType"], count: number, success: boolean = true) {
  await logAction("IMPORT", entityType, {
    description: `Se importaron ${count} ${entityType}(s)`,
    success,
  });
}
