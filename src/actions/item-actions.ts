"use server"

import { revalidatePath } from "next/cache"
import {
  listItems,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
  moveItemsToLocation,
} from "@/data/item-dto"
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
