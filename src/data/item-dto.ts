import 'server-only'
import { db } from '@/db/db'
import { item } from '@/db/schemas/item-schema'
import { location } from '@/db/schemas/location-schema'
import { category } from '@/db/schemas/category-schema'
import { eq, ilike, or, and, count, desc, inArray } from 'drizzle-orm'
import { requireAuth, requirePermission } from './auth'
import { NotFoundError, ValidationError, DuplicateError, DatabaseError } from '@/lib/errors'
import { Result, Ok, Err } from '@/lib/result'
import { logItemCreate, logItemUpdate, logItemDelete, logItemMove } from '@/audit/audit.helpers'
import type { ItemDTO, ItemCreateInput, ItemUpdateInput, PaginationParams, PaginatedResult, ItemListFilters, DashboardStatsDTO } from './types'

function canViewPrice(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function toItemDTO(
  row: typeof item.$inferSelect, 
  viewer: { role: string | null }, 
  locationName?: string | null,
  categoryName?: string | null
): ItemDTO {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    status: row.status,
    quantity: row.quantity,
    locationId: row.locationId,
    categoryId: row.categoryId,
    detailLocation: row.detailLocation,
    building: row.building,
    floor: row.floor,
    area: row.area,
    responsible: row.responsible,
    brand: row.brand,
    model: row.model,
    serialNumber: row.serialNumber,
    acquisitionDate: row.acquisitionDate,
    price: canViewPrice(viewer) ? row.price : null,
    acta: row.acta,
    photos: row.photos,
    locationName: locationName ?? null,
    categoryName: categoryName ?? null,
  }
}

function validateItemInput(input: ItemCreateInput): void {
  if (!input.code || input.code.trim().length === 0) {
    throw new ValidationError('El codigo es requerido', { field: 'code' })
  }
  if (input.code.length > 50) {
    throw new ValidationError('El codigo no puede exceder 50 caracteres', { field: 'code' })
  }
  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError('El nombre es requerido', { field: 'name' })
  }
  if (input.name.length > 255) {
    throw new ValidationError('El nombre no puede exceder 255 caracteres', { field: 'name' })
  }
  if (!input.status) {
    throw new ValidationError('El estado es requerido', { field: 'status' })
  }
}

export async function listItems(
  params?: PaginationParams,
  filters?: ItemListFilters
): Promise<Result<PaginatedResult<ItemDTO>>> {
  try {
    await requireAuth()

    const page = params?.page ?? 1
    const pageSize = params?.pageSize ?? 20
    const offset = (page - 1) * pageSize

    const conditions = []

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      conditions.push(
        or(
          ilike(item.name, searchTerm),
          ilike(item.code, searchTerm),
          ilike(item.brand, searchTerm),
          ilike(item.model, searchTerm),
          ilike(item.serialNumber, searchTerm)
        )
      )
    }

    if (filters?.status) {
      conditions.push(eq(item.status, filters.status))
    }

    if (filters?.locationId) {
      conditions.push(eq(item.locationId, filters.locationId))
    }

    if (filters?.categoryId) {
      conditions.push(eq(item.categoryId, filters.categoryId))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    const [rows, [{ count: total }]] = await Promise.all([
      db
        .select({
          item: item,
          location: location,
          category: category,
        })
        .from(item)
        .leftJoin(location, eq(item.locationId, location.id))
        .leftJoin(category, eq(item.categoryId, category.id))
        .where(whereClause)
        .orderBy(desc(item.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: count() }).from(item).where(whereClause),
    ])

    const currentUser = await requireAuth()

    return Ok({
      items: rows.map((row) => toItemDTO(row.item, currentUser.user, row.location?.name, row.category?.name)),
      total: total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener los items', error))
  }
}

export async function getItemById(id: number): Promise<Result<ItemDTO>> {
  try {
    const currentUser = await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de item invalido', { id })
    }

    const [row] = await db
      .select({
        item: item,
        location: location,
        category: category,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .leftJoin(category, eq(item.categoryId, category.id))
      .where(eq(item.id, id))
      .limit(1)

    if (!row) {
      throw new NotFoundError('Item', id)
    }

    return Ok(toItemDTO(row.item, currentUser.user, row.location?.name, row.category?.name))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el item', error))
  }
}

export async function getItemByCode(code: string): Promise<Result<ItemDTO>> {
  try {
    const currentUser = await requireAuth()

    if (!code || code.trim().length === 0) {
      throw new ValidationError('Codigo de item invalido', { code })
    }

    const [row] = await db
      .select({
        item: item,
        location: location,
        category: category,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .leftJoin(category, eq(item.categoryId, category.id))
      .where(eq(item.code, code))
      .limit(1)

    if (!row) {
      throw new NotFoundError('Item con codigo', code)
    }

    return Ok(toItemDTO(row.item, currentUser.user, row.location?.name, row.category?.name))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el item', error))
  }
}

export async function createItem(input: ItemCreateInput): Promise<Result<ItemDTO>> {
  try {
    const currentUser = await requirePermission('item', ['create'])

    validateItemInput(input)

    const [existingItem] = await db
      .select()
      .from(item)
      .where(eq(item.code, input.code))
      .limit(1)

    if (existingItem) {
      throw new DuplicateError('item', 'codigo', input.code)
    }

    const [newItem] = await db
      .insert(item)
      .values({
        code: input.code,
        oldCode: input.oldCode ?? null,
        name: input.name,
        serialNumber: input.serialNumber ?? null,
        model: input.model ?? null,
        brand: input.brand ?? null,
        assetType: input.assetType ?? null,
        locationId: input.locationId ?? null,
        categoryId: input.categoryId ?? null,
        detailLocation: input.detailLocation ?? null,
        building: input.building ?? null,
        floor: input.floor ?? null,
        area: input.area ?? null,
        responsible: input.responsible ?? null,
        status: input.status,
        quantity: input.quantity ?? 1,
        acquisitionDate: input.acquisitionDate,
        price: input.price ?? null,
        insurancePolicy: input.insurancePolicy ?? null,
        photos: input.photos ?? null,
        acta: input.acta ?? null,
      })
      .returning()

    await logItemCreate(newItem.id, {
      code: newItem.code,
      name: newItem.name,
      status: newItem.status,
      quantity: newItem.quantity,
      locationId: newItem.locationId,
    })

    return Ok(toItemDTO(newItem, currentUser.user))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al crear el item', error))
  }
}

export async function updateItem(id: number, input: ItemUpdateInput): Promise<Result<ItemDTO>> {
  try {
    const currentUser = await requirePermission('item', ['update'])

    if (!id || id <= 0) {
      throw new ValidationError('ID de item invalido', { id })
    }

    if (input.name !== undefined && input.name.trim().length === 0) {
      throw new ValidationError('El nombre es requerido', { field: 'name' })
    }

    const [existingItem] = await db.select().from(item).where(eq(item.id, id)).limit(1)

    if (!existingItem) {
      throw new NotFoundError('Item', id)
    }

    const [updatedItem] = await db
      .update(item)
      .set({
        ...input,
        updatedAt: new Date(),
      })
      .where(eq(item.id, id))
      .returning()

    await logItemUpdate(id, existingItem as Record<string, unknown>, updatedItem as Record<string, unknown>)

    if (!updatedItem) {
      throw new NotFoundError('Item', id)
    }

    return Ok(toItemDTO(updatedItem, currentUser.user))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al actualizar el item', error))
  }
}

export async function deleteItem(id: number): Promise<Result<boolean>> {
  try {
    await requirePermission('item', ['delete'])

    if (!id || id <= 0) {
      throw new ValidationError('ID de item invalido', { id })
    }

    const [deletedItem] = await db.delete(item).where(eq(item.id, id)).returning()

    if (!deletedItem) {
      throw new NotFoundError('Item', id)
    }

    await logItemDelete(id, deletedItem as Record<string, unknown>)

    return Ok(true)
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al eliminar el item', error))
  }
}

export async function moveItemsToLocation(
  itemIds: number[],
  targetLocationId: number | null
): Promise<Result<{ movedCount: number; notFoundIds: number[] }>> {
  try {
    await requirePermission('item', ['update'])

    if (!itemIds || itemIds.length === 0) {
      throw new ValidationError('Se requiere al menos un item para mover', { itemIds })
    }

    const existingItemsResult = await db
      .select({ id: item.id, locationId: item.locationId })
      .from(item)
      .where(inArray(item.id, itemIds))

    const existingIds = new Set(existingItemsResult.map((i) => i.id))
    const notFoundIds = itemIds.filter((id) => !existingIds.has(id))

    const sourceLocationIds = [...new Set(existingItemsResult.map((i) => i.locationId).filter(Boolean))]
    let sourceLocationName = null
    if (sourceLocationIds.length > 0) {
      const sourceLocations = await db.select({ id: location.id, name: location.name }).from(location).where(inArray(location.id, sourceLocationIds as number[]))
      sourceLocationName = sourceLocations.map(l => l.name).join(', ')
    }

    let targetLocationName = "Sin ubicación"
    if (targetLocationId !== null) {
      const [targetLocation] = await db
        .select()
        .from(location)
        .where(eq(location.id, targetLocationId))
        .limit(1)

      if (!targetLocation) {
        throw new NotFoundError('Ubicacion', targetLocationId)
      }
      targetLocationName = targetLocation.name
    }

    if (existingIds.size > 0) {
      await db
        .update(item)
        .set({
          locationId: targetLocationId,
          updatedAt: new Date(),
        })
        .where(inArray(item.id, Array.from(existingIds)))
    }

    for (const itemId of existingIds) {
      await logItemMove(itemId, sourceLocationName || "Sin ubicación", targetLocationName)
    }

    return Ok({
      movedCount: existingIds.size,
      notFoundIds,
    })
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al mover los items', error))
  }
}

export async function getDashboardStats(): Promise<DashboardStatsDTO> {
  const currentUser = await requireAuth()

  const [totalResult] = await db
    .select({ total: count() })
    .from(item)

  const statusResults = await db
    .select({
      status: item.status,
      count: count(),
    })
    .from(item)
    .groupBy(item.status)

  let totalValue = 0
  if (canViewPrice(currentUser.user)) {
    const priceResults = await db.select({ price: item.price, quantity: item.quantity }).from(item)
    totalValue = priceResults.reduce((acc, row) => acc + (parseFloat(row.price ?? '0') || 0) * (row.quantity || 1), 0)
  }

  return {
    totalItems: totalResult.total ?? 0,
    totalValue,
    itemsByStatus: {
      bueno: statusResults.find((r) => r.status === 'Bueno')?.count ?? 0,
      regular: statusResults.find((r) => r.status === 'Regular')?.count ?? 0,
      malo: statusResults.find((r) => r.status === 'Malo')?.count ?? 0,
    },
  }
}
