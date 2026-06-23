import 'server-only'
import { db } from '@/db/db'
import { item } from '@/db/schemas/item-schema'
import { location } from '@/db/schemas/location-schema'
import { eq, ilike, or, and, count, desc, inArray, sql } from 'drizzle-orm'
import { requireAuth, requirePermission } from './auth'
import { NotFoundError, ValidationError, DuplicateError, DatabaseError } from '@/lib/errors'
import { Result, Ok, Err } from '@/lib/result'
import { logItemCreate, logItemUpdate, logItemDelete, logItemMove } from '@/audit/audit.helpers'
import type { ItemDTO, ItemCreateInput, ItemUpdateInput, PaginationParams, PaginatedResult, ItemListFilters, DashboardStatsDTO, ItemStatus, InventoryByLocationRow, DataQualityCounts, DataGapItemRow } from './types'

function toItemDTO(
  row: typeof item.$inferSelect,
  locationName?: string | null
): ItemDTO {
  return {
    id: row.id,
    code: row.code,
    oldCode: row.oldCode ?? null,
    name: row.name,
    status: row.status,
    locationId: row.locationId,
    detailLocation: row.detailLocation,
    building: row.building,
    floor: row.floor,
    area: row.area,
    responsible: row.responsible,
    brand: row.brand,
    model: row.model,
    serialNumber: row.serialNumber,
    assetType: row.assetType ?? null,
    acquisitionDate: row.acquisitionDate,
    insurancePolicy: row.insurancePolicy ?? null,
    acta: row.acta,
    photos: row.photos,
    locationName: locationName ?? null,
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
  if (!input.brand || input.brand.trim().length === 0) {
    throw new ValidationError('La marca es requerida', { field: 'brand' })
  }
  if (!input.model || input.model.trim().length === 0) {
    throw new ValidationError('El modelo es requerido', { field: 'model' })
  }
  if (!input.serialNumber || input.serialNumber.trim().length === 0) {
    throw new ValidationError('El numero de serie es requerido', { field: 'serialNumber' })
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
          ilike(item.serialNumber, searchTerm),
          ilike(item.responsible, searchTerm)
        )
      )
    }

    if (filters?.status) {
      conditions.push(eq(item.status, filters.status))
    }

    if (filters?.locationId) {
      conditions.push(eq(item.locationId, filters.locationId))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    const [rows, [{ count: total }]] = await Promise.all([
      db
        .select({
          item: item,
          location: location,
        })
        .from(item)
        .leftJoin(location, eq(item.locationId, location.id))
        .where(whereClause)
        .orderBy(desc(item.createdAt))
        .limit(pageSize)
        .offset(offset),
      db.select({ count: count() }).from(item).where(whereClause),
    ])

    await requireAuth()

    return Ok({
      items: rows.map((row) => toItemDTO(row.item, row.location?.name)),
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

export type ItemExportRow = {
  code: string
  name: string
  status: ItemStatus
  acquisitionDate: Date
  oldCode: string | null
  serialNumber: string | null
  model: string | null
  brand: string | null
  assetType: string | null
  locationCode: string | null
  detailLocation: string | null
  building: string | null
  floor: string | null
  area: string | null
  responsible: string | null
  insurancePolicy: string[] | null
}

export type ItemReportRow = {
  code: string
  name: string
  status: ItemStatus
  locationName: string | null
  responsible: string | null
  acquisitionDate: Date
}

export async function listItemsForExport(
  filters?: ItemListFilters
): Promise<Result<ItemExportRow[]>> {
  try {
    await requireAuth()

    const conditions = []

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      conditions.push(
        or(
          ilike(item.name, searchTerm),
          ilike(item.code, searchTerm),
          ilike(item.brand, searchTerm),
          ilike(item.model, searchTerm),
          ilike(item.serialNumber, searchTerm),
          ilike(item.responsible, searchTerm)
        )
      )
    }

    if (filters?.status) {
      conditions.push(eq(item.status, filters.status))
    }

    if (filters?.locationId) {
      conditions.push(eq(item.locationId, filters.locationId))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    const rows = await db
      .select({
        item: item,
        location: location,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .where(whereClause)
      .orderBy(desc(item.createdAt))

    return Ok(
      rows.map((row) => ({
        code: row.item.code,
        name: row.item.name,
        status: row.item.status,
        acquisitionDate: row.item.acquisitionDate,
        oldCode: row.item.oldCode ?? null,
        serialNumber: row.item.serialNumber ?? null,
        model: row.item.model ?? null,
        brand: row.item.brand ?? null,
        assetType: row.item.assetType ?? null,
        locationCode: row.location?.code ?? null,
        detailLocation: row.item.detailLocation ?? null,
        building: row.item.building ?? null,
        floor: row.item.floor ?? null,
        area: row.item.area ?? null,
        responsible: row.item.responsible ?? null,
        insurancePolicy: row.item.insurancePolicy ?? null,
      }))
    )
  } catch (error) {
    if (error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al exportar los items', error))
  }
}

export async function listItemsForReport(
  filters?: ItemListFilters
): Promise<Result<ItemReportRow[]>> {
  try {
    await requireAuth()

    const conditions = []

    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = `%${filters.search.trim()}%`
      conditions.push(
        or(
          ilike(item.name, searchTerm),
          ilike(item.code, searchTerm),
          ilike(item.brand, searchTerm),
          ilike(item.model, searchTerm),
          ilike(item.serialNumber, searchTerm),
          ilike(item.responsible, searchTerm)
        )
      )
    }

    if (filters?.status) {
      conditions.push(eq(item.status, filters.status))
    }

    if (filters?.locationId) {
      conditions.push(eq(item.locationId, filters.locationId))
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    const rows = await db
      .select({
        item: item,
        location: location,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .where(whereClause)
      .orderBy(desc(item.createdAt))

    return Ok(
      rows.map((row) => ({
        code: row.item.code,
        name: row.item.name,
        status: row.item.status,
        locationName: row.location?.name ?? null,
        responsible: row.item.responsible ?? null,
        acquisitionDate: row.item.acquisitionDate,
      }))
    )
  } catch (error) {
    if (error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el reporte de items', error))
  }
}

export async function getInventoryByLocationReport(): Promise<Result<InventoryByLocationRow[]>> {
  try {
    await requireAuth()

    const rows = await db
      .select({
        locationId: item.locationId,
        locationName: location.name,
        total: count(),
        bueno: sql<number>`sum(case when ${item.status} = 'Bueno' then 1 else 0 end)`,
        regular: sql<number>`sum(case when ${item.status} = 'Regular' then 1 else 0 end)`,
        malo: sql<number>`sum(case when ${item.status} = 'Malo' then 1 else 0 end)`,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .groupBy(item.locationId, location.name)
      .orderBy(desc(count()))

    return Ok(
      rows.map((row) => ({
        locationId: row.locationId ?? null,
        locationName: row.locationName ?? null,
        total: Number(row.total ?? 0),
        bueno: Number(row.bueno ?? 0),
        regular: Number(row.regular ?? 0),
        malo: Number(row.malo ?? 0),
      }))
    )
  } catch (error) {
    return Err(new DatabaseError('Error al obtener el reporte por ubicación', error))
  }
}

export async function getDataQualityCounts(): Promise<Result<DataQualityCounts>> {
  try {
    await requireAuth()

    const [row] = await db
      .select({
        total: count(),
        missingLocation: sql<number>`sum(case when ${item.locationId} is null then 1 else 0 end)`,
        missingResponsible: sql<number>`sum(case when ${item.responsible} is null or ${item.responsible} = '' then 1 else 0 end)`,
      })
      .from(item)

    return Ok({
      total: Number(row?.total ?? 0),
      missingLocation: Number(row?.missingLocation ?? 0),
      missingResponsible: Number(row?.missingResponsible ?? 0),
    })
  } catch (error) {
    return Err(new DatabaseError('Error al obtener métricas de calidad de datos', error))
  }
}

export async function listItemsWithDataGaps(limit: number = 50): Promise<Result<DataGapItemRow[]>> {
  try {
    await requireAuth()

    const rows = await db
      .select({
        id: item.id,
        code: item.code,
        name: item.name,
        locationName: location.name,
        responsible: item.responsible,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .where(
        or(
          sql`${item.locationId} is null`,
          sql`${item.responsible} is null or ${item.responsible} = ''`
        )
      )
      .orderBy(desc(item.createdAt))
      .limit(limit)

    return Ok(
      rows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        locationName: row.locationName ?? null,
        responsible: row.responsible ?? null,
      }))
    )
  } catch (error) {
    return Err(new DatabaseError('Error al obtener items con datos incompletos', error))
  }
}

export async function getItemById(id: number): Promise<Result<ItemDTO>> {
  try {
    await requireAuth()

    if (!id || id <= 0) {
      throw new ValidationError('ID de item invalido', { id })
    }

    const [row] = await db
      .select({
        item: item,
        location: location,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .where(eq(item.id, id))
      .limit(1)

    if (!row) {
      throw new NotFoundError('Item', id)
    }

    return Ok(toItemDTO(row.item, row.location?.name))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el item', error))
  }
}

export async function getItemByCode(code: string): Promise<Result<ItemDTO>> {
  try {
    await requireAuth()

    if (!code || code.trim().length === 0) {
      throw new ValidationError('Codigo de item invalido', { code })
    }

    const [row] = await db
      .select({
        item: item,
        location: location,
      })
      .from(item)
      .leftJoin(location, eq(item.locationId, location.id))
      .where(eq(item.code, code))
      .limit(1)

    if (!row) {
      throw new NotFoundError('Item con codigo', code)
    }

    return Ok(toItemDTO(row.item, row.location?.name))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al obtener el item', error))
  }
}

export async function createItem(input: ItemCreateInput): Promise<Result<ItemDTO>> {
  try {
    await requirePermission('item', ['create'])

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
        code: input.code.trim(),
        oldCode: input.oldCode ?? null,
        name: input.name.trim(),
        serialNumber: input.serialNumber.trim(),
        model: input.model.trim(),
        brand: input.brand.trim(),
        assetType: input.assetType ?? null,
        locationId: input.locationId ?? null,
        detailLocation: input.detailLocation ?? null,
        building: input.building ?? null,
        floor: input.floor ?? null,
        area: input.area ?? null,
        responsible: input.responsible ?? null,
        status: input.status,
        acquisitionDate: input.acquisitionDate,
        insurancePolicy: input.insurancePolicy ?? null,
        photos: input.photos ?? null,
        acta: input.acta ?? null,
      })
      .returning()

    await logItemCreate(newItem.id, {
      code: newItem.code,
      name: newItem.name,
      status: newItem.status,
      locationId: newItem.locationId,
    })

    return Ok(toItemDTO(newItem))
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof DuplicateError) {
      return Err(error)
    }
    return Err(new DatabaseError('Error al crear el item', error))
  }
}

export async function updateItem(id: number, input: ItemUpdateInput): Promise<Result<ItemDTO>> {
  try {
    await requirePermission('item', ['update'])

    if (!id || id <= 0) {
      throw new ValidationError('ID de item invalido', { id })
    }

  if (input.name !== undefined && input.name.trim().length === 0) {
    throw new ValidationError('El nombre es requerido', { field: 'name' })
  }
  if (input.brand !== undefined && input.brand.trim().length === 0) {
    throw new ValidationError('La marca es requerida', { field: 'brand' })
  }
  if (input.model !== undefined && input.model.trim().length === 0) {
    throw new ValidationError('El modelo es requerido', { field: 'model' })
  }
  if (input.serialNumber !== undefined && input.serialNumber.trim().length === 0) {
    throw new ValidationError('El numero de serie es requerido', { field: 'serialNumber' })
  }

  const [existingItem] = await db.select().from(item).where(eq(item.id, id)).limit(1)

  if (!existingItem) {
    throw new NotFoundError('Item', id)
  }

  if (input.code !== undefined) {
    if (input.code.trim().length === 0) {
      throw new ValidationError('El codigo es requerido', { field: 'code' })
    }
    if (input.code.length > 50) {
      throw new ValidationError('El codigo no puede exceder 50 caracteres', { field: 'code' })
    }
    if (input.code !== existingItem.code) {
      const [duplicateItem] = await db
        .select()
        .from(item)
        .where(and(eq(item.code, input.code), sql`${item.id} <> ${id}`))
        .limit(1)

      if (duplicateItem) {
        throw new DuplicateError('item', 'codigo', input.code)
      }
    }
  }

  const nextBrand = input.brand ?? existingItem.brand
  if (!nextBrand || nextBrand.trim().length === 0) {
    throw new ValidationError('La marca es requerida', { field: 'brand' })
  }

  const nextModel = input.model ?? existingItem.model
  if (!nextModel || nextModel.trim().length === 0) {
    throw new ValidationError('El modelo es requerido', { field: 'model' })
  }

  const nextSerialNumber = input.serialNumber ?? existingItem.serialNumber
  if (!nextSerialNumber || nextSerialNumber.trim().length === 0) {
    throw new ValidationError('El numero de serie es requerido', { field: 'serialNumber' })
  }

  const [updatedItem] = await db
    .update(item)
    .set({
        ...input,
        brand: input.brand?.trim(),
        model: input.model?.trim(),
        serialNumber: input.serialNumber?.trim(),
      updatedAt: new Date(),
      })
      .where(eq(item.id, id))
      .returning()

    await logItemUpdate(id, existingItem as Record<string, unknown>, updatedItem as Record<string, unknown>)

    if (!updatedItem) {
      throw new NotFoundError('Item', id)
    }

    return Ok(toItemDTO(updatedItem))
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
  await requireAuth()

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

  return {
    totalItems: totalResult.total ?? 0,
    itemsByStatus: {
      bueno: statusResults.find((r) => r.status === 'Bueno')?.count ?? 0,
      regular: statusResults.find((r) => r.status === 'Regular')?.count ?? 0,
      malo: statusResults.find((r) => r.status === 'Malo')?.count ?? 0,
    },
  }
}
