import 'server-only'
import { db } from '@/db/db'
import { location } from '@/db/schemas/location-schema'
import { eq, ilike, or, count, sql } from 'drizzle-orm'
import { requireAuth } from './auth'
import { NotFoundError, ValidationError, DuplicateError, DatabaseError } from '@/lib/errors'
import { Result, Ok, Err } from '@/lib/result'
import { logLocationCreate, logLocationUpdate, logLocationDelete } from '@/audit/audit.helpers'
import type { LocationDTO, LocationCreateInput, LocationUpdateInput, PaginationParams, PaginatedResult, LocationListFilters } from './types'

function toLocationDTO(row: typeof location.$inferSelect): LocationDTO {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function validateLocationInput(input: LocationCreateInput): void {
  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError('El nombre es requerido', { field: 'name' })
  }
  if (input.name.length > 255) {
    throw new ValidationError('El nombre no puede exceder 255 caracteres', { field: 'name', maxLength: 255 })
  }
  if (input.code && input.code.length > 50) {
    throw new ValidationError('El codigo no puede exceder 50 caracteres', { field: 'code', maxLength: 50 })
  }
}

export async function listLocations(
  params?: PaginationParams,
  filters?: LocationListFilters
): Promise<Result<PaginatedResult<LocationDTO>>> {
  try {
    await requireAuth()

    const page = params?.page ?? 1
    const pageSize = params?.pageSize ?? 20
    const offset = (page - 1) * pageSize

    let query = db.select().from(location)
    let countQuery = db.select({ count: count() }).from(location)

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      const searchCondition = or(
        ilike(location.name, searchTerm),
        ilike(location.code, searchTerm)
      )
      query = query.where(searchCondition) as typeof query
      countQuery = countQuery.where(searchCondition) as typeof countQuery
    }

    const [rows, [{ count: total }]] = await Promise.all([
      query.orderBy(location.name).limit(pageSize).offset(offset),
      countQuery
    ])

    return Ok({
      items: rows.map(toLocationDTO),
      total: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener las ubicaciones', error))
  }
}

export async function getLocationById(id: number): Promise<Result<LocationDTO>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de ubicacion invalido', { id })
    }

    const [row] = await db.select().from(location).where(eq(location.id, id)).limit(1)

    if (!row) {
      throw new NotFoundError('Ubicacion', id)
    }

    return Ok(toLocationDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener la ubicacion', error))
  }
}

export async function createLocation(input: LocationCreateInput): Promise<Result<LocationDTO>> {
  try {
    await requireAuth()

    validateLocationInput(input)

    if (input.code) {
      const [existing] = await db
        .select()
        .from(location)
        .where(eq(location.code, input.code))
        .limit(1)

      if (existing) {
        throw new DuplicateError('ubicacion', 'codigo', input.code)
      }
    }

    const [row] = await db.insert(location).values(input).returning()

    await logLocationCreate(row.id, {
      name: row.name,
      code: row.code,
      description: row.description,
    })

    return Ok(toLocationDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al crear la ubicacion', error))
  }
}

export async function updateLocation(id: number, input: LocationUpdateInput): Promise<Result<LocationDTO>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de ubicacion invalido', { id })
    }

    if (input.name !== undefined) {
      validateLocationInput({ name: input.name, ...input })
    }

    if (input.code) {
      const [existing] = await db
        .select()
        .from(location)
        .where(eq(location.code, input.code))
        .limit(1)

      if (existing && existing.id !== id) {
        throw new DuplicateError('ubicacion', 'codigo', input.code)
      }
    }

    const [existing] = await db.select().from(location).where(eq(location.id, id)).limit(1)

    if (!existing) {
      throw new NotFoundError('Ubicacion', id)
    }

    const [row] = await db
      .update(location)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(location.id, id))
      .returning()

    if (!row) {
      throw new NotFoundError('Ubicacion', id)
    }

    await logLocationUpdate(id, existing as Record<string, unknown>, row as Record<string, unknown>)

    return Ok(toLocationDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al actualizar la ubicacion', error))
  }
}

export async function deleteLocation(id: number): Promise<Result<boolean>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de ubicacion invalido', { id })
    }

    const [row] = await db.delete(location).where(eq(location.id, id)).returning()

    if (!row) {
      throw new NotFoundError('Ubicacion', id)
    }

    await logLocationDelete(id, row as Record<string, unknown>)

    return Ok(true)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al eliminar la ubicacion', error))
  }
}
