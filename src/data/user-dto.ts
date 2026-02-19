import 'server-only'
import { db } from '@/db/db'
import { user } from '@/db/schemas/auth-schema'
import { eq } from 'drizzle-orm'
import { requireAuth, requireAdmin } from './auth'
import type { UserDTO } from './types'

function canViewUserEmail(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function canViewUserRoles(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

export async function getUserById(userId: string): Promise<UserDTO | null> {
  const currentUser = await requireAuth()

  const [userData] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

  if (!userData) return null

  return {
    id: userData.id,
    name: userData.name,
    email: canViewUserEmail(currentUser.user) ? userData.email : '',
    emailVerified: userData.emailVerified,
    role: canViewUserRoles(currentUser.user) ? userData.role ?? null : null,
    image: userData.image ?? null,
    createdAt: userData.createdAt,
  }
}

export async function getCurrentUserProfile(): Promise<UserDTO> {
  const currentUser = await requireAuth()

  const [userData] = await db.select().from(user).where(eq(user.id, currentUser.user.id)).limit(1)

  if (!userData) {
    throw new Error('User not found')
  }

  return {
    id: userData.id,
    name: userData.name,
    email: userData.email,
    emailVerified: userData.emailVerified,
    role: userData.role ?? null,
    image: userData.image ?? null,
    createdAt: userData.createdAt,
  }
}

export async function listUsers(): Promise<UserDTO[]> {
  await requireAdmin()

  const users = await db.select().from(user)

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    role: u.role ?? null,
    image: u.image ?? null,
    createdAt: u.createdAt,
  }))
}
