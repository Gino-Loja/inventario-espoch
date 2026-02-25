import { db } from "@/db/db";
import { auditLog } from "@/db/schemas/audit-schema";
import { eq, desc, and, like, gte, lte, sql } from "drizzle-orm";

export type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT" | "MOVE" | "ACCESS" | "EXPORT" | "IMPORT" | "RESTORE";
export type AuditEntity = "item" | "category" | "location" | "user" | "session" | "file";

export interface AuditInput {
  action: AuditAction;
  entityType: AuditEntity;
  entityId?: number;
  oldData?: Record<string, unknown>;
  newData?: Record<string, unknown>;
  description?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  requestMethod?: string;
  requestPath?: string;
  requestId?: string;
  success?: boolean;
  errorMessage?: string;
}

export async function createAuditLog(input: AuditInput) {
  try {
    await db.insert(auditLog).values({
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      oldData: input.oldData ? input.oldData : undefined,
      newData: input.newData ? input.newData : undefined,
      description: input.description,
      userId: input.userId,
      userName: input.userName,
      userEmail: input.userEmail,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      sessionId: input.sessionId,
      requestMethod: input.requestMethod,
      requestPath: input.requestPath,
      requestId: input.requestId,
      success: input.success ?? true,
      errorMessage: input.errorMessage,
    });
  } catch (error) {
    console.error("Failed to create audit log:", error);
  }
}

export interface AuditLogFilter {
  action?: AuditAction;
  entityType?: AuditEntity;
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  success?: boolean;
}

export interface PaginatedAuditLogs {
  items: typeof auditLog.$inferSelect[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getAuditLogs(
  filter: AuditLogFilter = {},
  page: number = 1,
  pageSize: number = 20
): Promise<PaginatedAuditLogs> {
  const conditions = [];

  if (filter.action) {
    conditions.push(eq(auditLog.action, filter.action));
  }
  if (filter.entityType) {
    conditions.push(eq(auditLog.entityType, filter.entityType));
  }
  if (filter.userId) {
    conditions.push(eq(auditLog.userId, filter.userId));
  }
  if (filter.success !== undefined) {
    conditions.push(eq(auditLog.success, filter.success));
  }
  if (filter.startDate) {
    conditions.push(gte(auditLog.createdAt, filter.startDate));
  }
  if (filter.endDate) {
    conditions.push(lte(auditLog.createdAt, filter.endDate));
  }
  if (filter.search) {
    conditions.push(
      like(auditLog.description, `%${filter.search}%`)
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [items, countResult] = await Promise.all([
    db
      .select()
      .from(auditLog)
      .where(whereClause)
      .orderBy(desc(auditLog.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(auditLog)
      .where(whereClause),
  ]);

  const total = countResult[0]?.count ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}

export async function getAuditLogById(id: number) {
  const result = await db
    .select()
    .from(auditLog)
    .where(eq(auditLog.id, id))
    .limit(1);
  return result[0] ?? null;
}
