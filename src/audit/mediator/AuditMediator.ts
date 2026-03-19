import type { AuditInput } from "../audit.service"
import type { AuditEvent, IAuditMediator } from "../interfaces/IAuditMediator"
import { AuditContextService } from "../services/AuditContextService"
import { AuditPersistenceService } from "../services/AuditPersistenceService"
import { AuditValidationService } from "../services/AuditValidationService"

export class AuditMediator implements IAuditMediator {
  constructor(
    private contextService: AuditContextService,
    private persistenceService: AuditPersistenceService,
    private validationService: AuditValidationService
  ) {}

  async notify(event: AuditEvent, data: AuditInput): Promise<void> {
    if (event !== "AUDIT_LOG") return

    const context = await this.contextService.getContext()

    const payload: AuditInput = {
      ...data,
      userId: data.userId ?? context.userId,
      userName: data.userName ?? context.userName,
      userEmail: data.userEmail ?? context.userEmail,
      ipAddress: data.ipAddress ?? context.ipAddress,
      userAgent: data.userAgent ?? context.userAgent,
    }

    if (!this.validationService.validate(payload)) {
      console.error("Audit validation failed:", payload)
      return
    }

    await this.persistenceService.save(payload)
  }
}
