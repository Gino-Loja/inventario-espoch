export interface AuditUserInfo {
  id: string
  name: string
  email: string
}

export async function getCurrentUserInfo(): Promise<AuditUserInfo | null> {
  try {
    const { getCurrentUser } = await import("@/data/auth")
    const user = await getCurrentUser()
    if (!user) return null
    return {
      id: user.user.id,
      name: user.user.name,
      email: user.user.email,
    }
  } catch {
    return null
  }
}
