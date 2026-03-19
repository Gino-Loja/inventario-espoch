import { headers } from "next/headers"
import { getCurrentUserInfo } from "../utils/user-context"

export type AuditRequestContext = {
  userId?: string
  userName?: string
  userEmail?: string
  ipAddress?: string
  userAgent?: string
}

export class AuditContextService {
  async getContext(): Promise<AuditRequestContext> {
    const headersList = await headers()
    const user = await getCurrentUserInfo()

    return {
      userId: user?.id,
      userName: user?.name,
      userEmail: user?.email,
      ipAddress: headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown",
      userAgent: headersList.get("user-agent") || undefined,
    }
  }
}
