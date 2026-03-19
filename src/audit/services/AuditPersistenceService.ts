import { createAuditLog, type AuditInput } from "../audit.service"

export class AuditPersistenceService {
  async save(input: AuditInput): Promise<void> {
    await createAuditLog(input)
  }
}
