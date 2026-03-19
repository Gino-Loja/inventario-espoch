import type { AuditInput } from "../audit.service"

export class AuditValidationService {
  validate(input: AuditInput): boolean {
    if (!input.action) return false
    if (!input.entityType) return false
    return true
  }
}
