"use server"

import { revalidatePath } from "next/cache"
import {
  listItems,
  listItemsForExport,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  moveItemsToLocation,
} from "@/data/item-dto"
import { logExport } from "@/audit/audit.helpers"
import { toActionResult, type ActionResult } from "@/lib/result"
import type {
  ItemDTO,
  PaginationParams,
  PaginatedResult,
  ItemListFilters,
  ItemCreateInput,
  ItemUpdateInput,
} from "@/data/types"

export async function listItemsAction(
  params?: PaginationParams,
  filters?: ItemListFilters
): Promise<ActionResult<PaginatedResult<ItemDTO>>> {
  const result = await listItems(params, filters)
  return toActionResult(result)
}

export async function getItemByIdAction(
  id: number
): Promise<ActionResult<ItemDTO>> {
  const result = await getItemById(id)
  return toActionResult(result)
}

export async function createItemAction(
  input: ItemCreateInput
): Promise<ActionResult<ItemDTO>> {
  const result = await createItem(input)

  if (result.ok) {
    revalidatePath("/items")
  }

  return toActionResult(result)
}

export async function updateItemAction(
  id: number,
  input: ItemUpdateInput
): Promise<ActionResult<ItemDTO>> {
  const result = await updateItem(id, input)

  if (result.ok) {
    revalidatePath("/items")
    revalidatePath(`/items/${id}`)
  }

  return toActionResult(result)
}

export async function deleteItemAction(
  id: number
): Promise<ActionResult<boolean>> {
  const result = await deleteItem(id)

  if (result.ok) {
    revalidatePath("/items")
  }

  return toActionResult(result)
}

export async function moveItemsAction(
  itemIds: number[],
  targetLocationId: number | null
): Promise<ActionResult<{ movedCount: number; notFoundIds: number[] }>> {
  const result = await moveItemsToLocation(itemIds, targetLocationId)

  if (result.ok) {
    revalidatePath("/items")
  }

  return toActionResult(result)
}

type ExportItemsPayload = {
  csv: string
  filename: string
  count: number
}

const EXPORT_HEADERS = [
  "code",
  "name",
  "status",
  "acquisitionDate",
  "oldCode",
  "serialNumber",
  "model",
  "brand",
  "assetType",
  "locationCode",
  "detailLocation",
  "building",
  "floor",
  "area",
  "responsible",
  "quantity",
  "insurancePolicy",
] as const

function toCSVValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ""
  const text = String(value)
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function formatDate(value: Date | null | undefined): string {
  if (!value) return ""
  const date = value instanceof Date ? value : new Date(value)
  return date.toISOString().slice(0, 10)
}

function formatExportFilters(filters?: ItemListFilters): string | undefined {
  if (!filters) return undefined
  const parts: string[] = []
  if (filters.search) parts.push(`search=${filters.search}`)
  if (filters.status) parts.push(`status=${filters.status}`)
  if (filters.locationId) parts.push(`locationId=${filters.locationId}`)
  if (filters.categoryId) parts.push(`categoryId=${filters.categoryId}`)
  return parts.length > 0 ? parts.join(", ") : undefined
}

export async function exportItemsCSV(
  filters?: ItemListFilters
): Promise<ActionResult<ExportItemsPayload>> {
  const result = await listItemsForExport(filters)

  if (!result.ok) {
    return toActionResult(result)
  }

  const rows = result.data
  const lines = rows.map((row) =>
    [
      row.code,
      row.name,
      row.status,
      formatDate(row.acquisitionDate),
      row.oldCode,
      row.serialNumber,
      row.model,
      row.brand,
      row.assetType,
      row.locationCode,
      row.detailLocation,
      row.building,
      row.floor,
      row.area,
      row.responsible,
      row.quantity,
      row.insurancePolicy,
    ]
      .map(toCSVValue)
      .join(",")
  )

  const csv = [EXPORT_HEADERS.join(","), ...lines].join("\n")
  const filename = `items-${new Date().toISOString().slice(0, 10)}.csv`

  await logExport("item", rows.length, formatExportFilters(filters))

  return {
    ok: true,
    data: {
      csv,
      filename,
      count: rows.length,
    },
  }
}
