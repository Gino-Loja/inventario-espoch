import 'server-only'
import { cache } from 'react'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { UnauthorizedError, ForbiddenError } from '@/lib/errors'
import type { Role } from '@/lib/access-control'

export type SafeUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  role: Role | null
  image: string | null
}

export type SafeSession = {
  user: SafeUser
  session: {
    id: string
    expiresAt: Date
  }
}

export const getCurrentUser = cache(async (): Promise<SafeSession | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) return null

  return {
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      emailVerified: session.user.emailVerified,
      role: session.user.role as Role | null,
      image: session.user.image ?? null,
    },
    session: {
      id: session.session.id,
      expiresAt: session.session.expiresAt,
    },
  }
})

export const requireAuth = cache(async (): Promise<SafeSession> => {
  const session = await getCurrentUser()
  if (!session) {
    throw new UnauthorizedError()
  }
  return session
})

export const requireRole = cache(async (requiredRole: Role): Promise<SafeSession> => {
  const session = await requireAuth()

  if (session.user.role !== requiredRole && session.user.role !== 'admin') {
    throw new ForbiddenError(`Se requiere el rol ${requiredRole} para realizar esta accion.`)
  }

  return session
})

export const requireAdmin = cache(async (): Promise<SafeSession> => {
  return requireRole('admin')
})

export const requirePermission = cache(
  async (resource: 'item' | 'settings', actions: string[]): Promise<SafeSession> => {
    const session = await requireAuth()

    const result = await auth.api.userHasPermission({
      body: {
        userId: session.user.id,
        permissions: {
          [resource]: actions,
        },
      },
    })

    if (!result?.success) {
      throw new ForbiddenError(`No tienes permisos para ${actions.join(',')} en ${resource}.`)
    }

    return session
  }
)
