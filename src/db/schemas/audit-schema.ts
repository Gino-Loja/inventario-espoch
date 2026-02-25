import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  bigint,
  pgEnum,
  varchar,
  jsonb,
} from "drizzle-orm/pg-core";

export const auditActionEnum = pgEnum("audit_action", [
  "CREATE",
  "UPDATE",
  "DELETE",
  "LOGIN",
  "LOGOUT",
  "MOVE",
  "ACCESS",
  "EXPORT",
  "IMPORT",
  "RESTORE",
]);

export const auditEntityEnum = pgEnum("audit_entity", [
  "item",
  "category",
  "location",
  "user",
  "session",
  "file",
]);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    action: auditActionEnum("action").notNull(),
    entityType: auditEntityEnum("entity_type").notNull(),
    entityId: bigint("entity_id", { mode: "number" }),

    oldData: jsonb("old_data"),
    newData: jsonb("new_data"),

    description: text("description"),

    userId: text("user_id"),
    userName: varchar("user_name", { length: 255 }),
    userEmail: varchar("user_email", { length: 255 }),

    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),
    sessionId: text("session_id"),

    requestMethod: varchar("request_method", { length: 10 }),
    requestPath: text("request_path"),
    requestId: varchar("request_id", { length: 100 }),

    success: boolean("success").default(true).notNull(),
    errorMessage: text("error_message"),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_entity_idx").on(table.entityType, table.entityId),
    index("audit_user_idx").on(table.userId),
    index("audit_action_idx").on(table.action),
    index("audit_created_at_idx").on(table.createdAt),
    index("audit_ip_idx").on(table.ipAddress),
    index("audit_success_idx").on(table.success),
  ]
);
