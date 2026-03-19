import { AuditMediator } from "./AuditMediator"
import { AuditContextService } from "../services/AuditContextService"
import { AuditPersistenceService } from "../services/AuditPersistenceService"
import { AuditValidationService } from "../services/AuditValidationService"

export const auditMediator = new AuditMediator(
  new AuditContextService(),
  new AuditPersistenceService(),
  new AuditValidationService()
)
