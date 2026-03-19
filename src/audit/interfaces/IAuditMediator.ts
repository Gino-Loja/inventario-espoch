import type { AuditInput } from "../audit.service"

export type AuditEvent = "AUDIT_LOG"

export interface IAuditMediator {
  notify(event: AuditEvent, data: AuditInput): Promise<void>
}
