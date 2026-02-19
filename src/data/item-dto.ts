import 'server-only'
import { db } from '@/db/db'
import { item } from '@/db/schemas/item-schema'
import { eq, ilike, or, count, sql, and } from 'drizzle-orm'
import { requireAuth, requirePermission, getCurrentUser } from './auth'
import type { ItemDTO, ItemCreateInput, ItemUpdateInput, DashboardStatsDTO } from './types'

function canViewPrice(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function canCreateItem(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function canUpdateItem(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function canDeleteItem(viewer: { role: string | null }): boolean {
  return viewer.role === 'admin'
}

function toItemDTO(row: typeof item.$inferSelect, viewer: { role: string | null }): ItemDTO {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    status: row.status,
    location: row.location,
    department: row.department,
    brand: row.brand,
    model: row.model,
    serialNumber: row.serialNumber,
    acquisitionDate: row.acquisitionDate,
    price: canViewPrice(viewer) ? row.price : null,
    acta: row.acta,
  }
}

export async function getItemById(id: number): Promise<ItemDTO | null> {
  const currentUser = await requireAuth()

  const [row] = await db.select().from(item).where(eq(item.id, id)).limit(1)

  if (!row) return null

  return toItemDTO(row, currentUser.user)
}

export async function getItemByCode(code: string): Promise<ItemDTO | null> {
  const currentUser = await requireAuth()

  const [row] = await db.select().from(item).where(eq(item.code, code)).limit(1)

  if (!row) return null

  return toItemDTO(row, currentUser.user)
}

export async function listItems(options?: {
  limit?: number
  offset?: number
  status?: 'Bueno' | 'Regular' | 'Malo'
  location?: 'Campus Norte' | 'Campus Centro'
}): Promise<ItemDTO[]> {
  const currentUser = await requireAuth()

  let query = db.select().from(item)

  const conditions = []
  if (options?.status) {
    conditions.push(eq(item.status, options.status))
  }
  if (options?.location) {
    conditions.push(eq(item.location, options.location))
  }

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as typeof query
  }

  const rows = await query.limit(options?.limit ?? 50).offset(options?.offset ?? 0)

  return rows.map((row) => toItemDTO(row, currentUser.user))
}

export async function searchItems(searchTerm: string): Promise<ItemDTO[]> {
  const currentUser = await requirePermission('item', ['search'])

  const rows = await db
    .select()
    .from(item)
    .where(
      or(
        ilike(item.name, `%${searchTerm}%`),
        ilike(item.code, `%${searchTerm}%`),
        ilike(item.brand, `%${searchTerm}%`),
        ilike(item.model, `%${searchTerm}%`)
      )
    )
    .limit(20)

  return rows.map((row) => toItemDTO(row, currentUser.user))
}

export async function createItem(data: ItemCreateInput): Promise<ItemDTO> {
  const currentUser = await requirePermission('item', ['create'])

  const [row] = await db
    .insert(item)
    .values({
      ...data,
      oldCode: data.oldCode ?? null,
      serialNumber: data.serialNumber ?? null,
      model: data.model ?? null,
      brand: data.brand ?? null,
      assetType: data.assetType ?? null,
      department: data.department ?? null,
      price: data.price ?? null,
      insurancePolicy: data.insurancePolicy ?? null,
      photos: data.photos ?? null,
      acta: data.acta ?? null,
    })
    .returning()

  return toItemDTO(row, currentUser.user)
}

export async function updateItem(id: number, data: ItemUpdateInput): Promise<ItemDTO | null> {
  const currentUser = await requirePermission('item', ['update'])

  const [row] = await db.update(item).set(data).where(eq(item.id, id)).returning()

  if (!row) return null

  return toItemDTO(row, currentUser.user)
}

export async function deleteItem(id: number): Promise<boolean> {
  await requirePermission('item', ['delete'])

  const [row] = await db.delete(item).where(eq(item.id, id)).returning()

  return !!row
}

export async function getDashboardStats(): Promise<DashboardStatsDTO> {
  const currentUser = await requireAuth()

  const [totalResult] = await db.select({ count: count() }).from(item)

  const statusResults = await db
    .select({
      status: item.status,
      count: count(),
    })
    .from(item)
    .groupBy(item.status)

  const locationResults = await db
    .select({
      location: item.location,
      count: count(),
    })
    .from(item)
    .groupBy(item.location)

  const valueResult = canViewPrice(currentUser.user)
    ? await db.select({ total: sql<string>`SUM(price::numeric)` }).from(item)
    : null

  const stats: DashboardStatsDTO = {
    totalItems: totalResult.count,
    totalValue: valueResult ? parseFloat(valueResult[0]?.total ?? '0') : 0,
    itemsByStatus: {
      bueno: statusResults.find((r) => r.status === 'Bueno')?.count ?? 0,
      regular: statusResults.find((r) => r.status === 'Regular')?.count ?? 0,
      malo: statusResults.find((r) => r.status === 'Malo')?.count ?? 0,
    },
    itemsByLocation: {
      campusNorte: locationResults.find((r) => r.location === 'Campus Norte')?.count ?? 0,
      campusCentro: locationResults.find((r) => r.location === 'Campus Centro')?.count ?? 0,
    },
  }

  return stats
}


