import 'server-only'
import { db } from '@/db/db'
import { category } from '@/db/schemas/category-schema'
import { eq, ilike, or, count } from 'drizzle-orm'
import { requireAuth } from './auth'
import { NotFoundError, ValidationError, DuplicateError, DatabaseError } from '@/lib/errors'
import { Result, Ok, Err } from '@/lib/result'
import { logCategoryCreate, logCategoryUpdate, logCategoryDelete } from '@/audit/audit.helpers'
import type { CategoryDTO, CategoryCreateInput, CategoryUpdateInput, PaginationParams, PaginatedResult, CategoryListFilters } from './types'

function toCategoryDTO(row: typeof category.$inferSelect): CategoryDTO {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function validateCategoryInput(input: CategoryCreateInput): void {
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

export async function listCategories(
  params?: PaginationParams,
  filters?: CategoryListFilters
): Promise<Result<PaginatedResult<CategoryDTO>>> {
  try {
    await requireAuth()

    const page = params?.page ?? 1
    const pageSize = params?.pageSize ?? 20
    const offset = (page - 1) * pageSize

    let query = db.select().from(category)
    let countQuery = db.select({ count: count() }).from(category)

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      const searchCondition = or(
        ilike(category.name, searchTerm),
        ilike(category.code, searchTerm)
      )
      query = query.where(searchCondition) as typeof query
      countQuery = countQuery.where(searchCondition) as typeof countQuery
    }

    const [rows, [{ count: total }]] = await Promise.all([
      query.orderBy(category.name).limit(pageSize).offset(offset),
      countQuery
    ])

    return Ok({
      items: rows.map(toCategoryDTO),
      total: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener las categorias', error))
  }
}

export async function getCategoryById(id: number): Promise<Result<CategoryDTO>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de categoria invalido', { id })
    }

    const [row] = await db.select().from(category).where(eq(category.id, id)).limit(1)

    if (!row) {
      throw new NotFoundError('Categoria', id)
    }

    return Ok(toCategoryDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener la categoria', error))
  }
}

export async function createCategory(input: CategoryCreateInput): Promise<Result<CategoryDTO>> {
  try {
    await requireAuth()

    validateCategoryInput(input)

    if (input.code) {
      const [existing] = await db
        .select()
        .from(category)
        .where(eq(category.code, input.code))
        .limit(1)

      if (existing) {
        throw new DuplicateError('categoria', 'codigo', input.code)
      }
    }

    const [row] = await db.insert(category).values(input).returning()

    await logCategoryCreate(row.id, {
      name: row.name,
      code: row.code,
      description: row.description,
    })

    return Ok(toCategoryDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al crear la categoria', error))
  }
}

export async function updateCategory(id: number, input: CategoryUpdateInput): Promise<Result<CategoryDTO>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de categoria invalido', { id })
    }

    if (input.name !== undefined) {
      validateCategoryInput({ name: input.name, ...input })
    }

    if (input.code) {
      const [existing] = await db
        .select()
        .from(category)
        .where(eq(category.code, input.code))
        .limit(1)

      if (existing && existing.id !== id) {
        throw new DuplicateError('categoria', 'codigo', input.code)
      }
    }

    const [existing] = await db.select().from(category).where(eq(category.id, id)).limit(1)

    if (!existing) {
      throw new NotFoundError('Categoria', id)
    }

    const [row] = await db
      .update(category)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(category.id, id))
      .returning()

    if (!row) {
      throw new NotFoundError('Categoria', id)
    }

    await logCategoryUpdate(id, existing as Record<string, unknown>, row as Record<string, unknown>)

    return Ok(toCategoryDTO(row))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al actualizar la categoria', error))
  }
}

export async function deleteCategory(id: number): Promise<Result<boolean>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de categoria invalido', { id })
    }

    const [row] = await db.delete(category).where(eq(category.id, id)).returning()

    if (!row) {
      throw new NotFoundError('Categoria', id)
    }

    await logCategoryDelete(id, row as Record<string, unknown>)

    return Ok(true)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al eliminar la categoria', error))
  }
}
