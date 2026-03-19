import 'server-only'
import { db } from '@/db/db'
import { user } from '@/db/schemas/auth-schema'
import { eq, ilike, or, count } from 'drizzle-orm'
import { requireAuth, requireAdmin } from './auth'
import { auth } from '@/lib/auth'
import { NotFoundError, ValidationError, DuplicateError, DatabaseError } from '@/lib/errors'
import { Result, Ok, Err } from '@/lib/result'
import { logAction } from '@/audit/audit.helpers'
import type { Role } from '@/lib/access-control'
import type { UserDTO, PaginationParams, PaginatedResult, UserListFilters, UserCreateInput, UserUpdateInput } from './types'

function toUserDTO(row: typeof user.$inferSelect): UserDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified,
    role: row.role ?? null,
    image: row.image ?? null,
    createdAt: row.createdAt,
    banned: row.banned ?? undefined,
    banReason: row.banReason ?? null,
  }
}

function validateUserInput(input: UserCreateInput): void {
  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError('El nombre es requerido', { field: 'name' })
  }
  if (input.name.length > 255) {
    throw new ValidationError('El nombre no puede exceder 255 caracteres', { field: 'name', maxLength: 255 })
  }
  if (!input.email || input.email.trim().length === 0) {
    throw new ValidationError('El email es requerido', { field: 'email' })
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(input.email)) {
    throw new ValidationError('El email no es valido', { field: 'email' })
  }
  if (!input.password || input.password.length < 8) {
    throw new ValidationError('La contrasena debe tener al menos 8 caracteres', { field: 'password' })
  }
}

function toUserAuditData(row: typeof user.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role ?? null,
    banned: row.banned ?? false,
    banReason: row.banReason ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export async function listUsers(
  params?: PaginationParams,
  filters?: UserListFilters
): Promise<Result<PaginatedResult<UserDTO>>> {
  try {
    await requireAdmin()

    const page = params?.page ?? 1
    const pageSize = params?.pageSize ?? 20
    const offset = (page - 1) * pageSize

    let query = db.select().from(user)
    let countQuery = db.select({ count: count() }).from(user)

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      const searchCondition = or(
        ilike(user.name, searchTerm),
        ilike(user.email, searchTerm)
      )
      query = query.where(searchCondition) as typeof query
      countQuery = countQuery.where(searchCondition) as typeof countQuery
    }

    if (filters?.role && filters.role !== 'all') {
      query = query.where(eq(user.role, filters.role)) as typeof query
      countQuery = countQuery.where(eq(user.role, filters.role)) as typeof countQuery
    }

    const [rows, [{ count: total }]] = await Promise.all([
      query.orderBy(user.createdAt).limit(pageSize).offset(offset),
      countQuery
    ])

    return Ok({
      items: rows.map(toUserDTO),
      total: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener los usuarios', error))
  }
}

export async function getUserById(userId: string): Promise<Result<UserDTO>> {
  try {
    await requireAuth()

    if (!userId || userId.trim().length === 0) {
      throw new ValidationError('ID de usuario invalido', { userId })
    }

    const [row] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

    if (!row) {
      throw new NotFoundError('Usuario', userId)
    }

    return Ok(toUserDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el usuario', error))
  }
}

export async function createUser(input: UserCreateInput): Promise<Result<UserDTO>> {
  try {
    await requireAdmin()

    validateUserInput(input)

    const [existingUser] = await db
      .select()
      .from(user)
      .where(eq(user.email, input.email))
      .limit(1)

    if (existingUser) {
      throw new DuplicateError('usuario', 'email', input.email)
    }

    const defaultRole: Role = 'standard'
    const userRole: Role = (input.role as Role) ?? defaultRole

    const created = await auth.api.createUser({
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
        role: userRole,
      },
    })

    const [newUser] = await db
      .select()
      .from(user)
      .where(eq(user.id, created.user.id))
      .limit(1)

    if (!newUser) {
      throw new DatabaseError('Error al crear el usuario')
    }

    await logAction("CREATE", "user", {
      newData: toUserAuditData(newUser),
      description: `Se creó un usuario: ${newUser.email}`,
    })

    return Ok(toUserDTO(newUser))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al crear el usuario', error))
  }
}

export async function updateUser(userId: string, input: UserUpdateInput): Promise<Result<UserDTO>> {
  try {
    await requireAdmin()

    if (!userId || userId.trim().length === 0) {
      throw new ValidationError('ID de usuario invalido', { userId })
    }

    if (input.name !== undefined) {
      if (!input.name || input.name.trim().length === 0) {
        throw new ValidationError('El nombre es requerido', { field: 'name' })
      }
      if (input.name.length > 255) {
        throw new ValidationError('El nombre no puede exceder 255 caracteres', { field: 'name', maxLength: 255 })
      }
    }

    if (input.email !== undefined) {
      if (!input.email || input.email.trim().length === 0) {
        throw new ValidationError('El email es requerido', { field: 'email' })
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(input.email)) {
        throw new ValidationError('El email no es valido', { field: 'email' })
      }

      const [existingUser] = await db
        .select()
        .from(user)
        .where(eq(user.email, input.email))
        .limit(1)

      if (existingUser && existingUser.id !== userId) {
        throw new DuplicateError('usuario', 'email', input.email)
      }
    }

    const [existingUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

    if (!existingUser) {
      throw new NotFoundError('Usuario', userId)
    }

    const updateData: Record<string, unknown> = {}
    if (input.name !== undefined) updateData.name = input.name
    if (input.email !== undefined) updateData.email = input.email
    if (input.role !== undefined) updateData.role = input.role

    if (Object.keys(updateData).length > 0) {
      await db
        .update(user)
        .set(updateData)
        .where(eq(user.id, userId))
    }

    if (input.banned !== undefined) {
      await db
        .update(user)
        .set({
          banned: input.banned,
          banReason: input.banReason ?? null,
          banExpires: null,
        })
        .where(eq(user.id, userId))
    }

    const [updatedUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

    if (!updatedUser) {
      throw new NotFoundError('Usuario', userId)
    }

    await logAction("UPDATE", "user", {
      oldData: toUserAuditData(existingUser),
      newData: toUserAuditData(updatedUser),
      description: `Se actualizó el usuario: ${updatedUser.email}`,
    })

    return Ok(toUserDTO(updatedUser))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al actualizar el usuario', error))
  }
}

export async function deleteUser(userId: string): Promise<Result<boolean>> {
  try {
    await requireAdmin()

    if (!userId || userId.trim().length === 0) {
      throw new ValidationError('ID de usuario invalido', { userId })
    }

    const [deletedUser] = await db
      .delete(user)
      .where(eq(user.id, userId))
      .returning()

    if (!deletedUser) {
      throw new NotFoundError('Usuario', userId)
    }

    await logAction("DELETE", "user", {
      oldData: toUserAuditData(deletedUser),
      description: `Se eliminó el usuario: ${deletedUser.email}`,
    })

    return Ok(true)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al eliminar el usuario', error))
  }
}

export async function banUser(userId: string, banReason?: string): Promise<Result<UserDTO>> {
  try {
    await requireAdmin()

    if (!userId || userId.trim().length === 0) {
      throw new ValidationError('ID de usuario invalido', { userId })
    }

    const [existingUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

    if (!existingUser) {
      throw new NotFoundError('Usuario', userId)
    }

    const [updatedUser] = await db
      .update(user)
      .set({
        banned: true,
        banReason: banReason ?? null,
        banExpires: null,
      })
      .where(eq(user.id, userId))
      .returning()

    if (!updatedUser) {
      throw new NotFoundError('Usuario', userId)
    }

    await logAction("UPDATE", "user", {
      oldData: toUserAuditData(existingUser),
      newData: toUserAuditData(updatedUser),
      description: `Se baneó el usuario: ${updatedUser.email}`,
    })

    return Ok(toUserDTO(updatedUser))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al banear el usuario', error))
  }
}

export async function unbanUser(userId: string): Promise<Result<UserDTO>> {
  try {
    await requireAdmin()

    if (!userId || userId.trim().length === 0) {
      throw new ValidationError('ID de usuario invalido', { userId })
    }

    const [existingUser] = await db.select().from(user).where(eq(user.id, userId)).limit(1)

    if (!existingUser) {
      throw new NotFoundError('Usuario', userId)
    }

    const [updatedUser] = await db
      .update(user)
      .set({
        banned: false,
        banReason: null,
        banExpires: null,
      })
      .where(eq(user.id, userId))
      .returning()

    if (!updatedUser) {
      throw new NotFoundError('Usuario', userId)
    }

    await logAction("UPDATE", "user", {
      oldData: toUserAuditData(existingUser),
      newData: toUserAuditData(updatedUser),
      description: `Se desbaneó el usuario: ${updatedUser.email}`,
    })

    return Ok(toUserDTO(updatedUser))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al desbanear el usuario', error))
  }
}
