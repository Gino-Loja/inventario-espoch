"use server"

import { revalidatePath } from "next/cache"
import {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from "@/data/category-dto"
import { toActionResult, type ActionResult } from "@/lib/result"
import type {
  CategoryDTO,
  PaginationParams,
  PaginatedResult,
  CategoryListFilters,
  CategoryCreateInput,
  CategoryUpdateInput,
} from "@/data/types"

export async function listCategoriesAction(
  params?: PaginationParams,
  filters?: CategoryListFilters
): Promise<ActionResult<PaginatedResult<CategoryDTO>>> {
  const result = await listCategories(params, filters)
  return toActionResult(result)
}

export async function getCategoryByIdAction(
  id: number
): Promise<ActionResult<CategoryDTO>> {
  const result = await getCategoryById(id)
  return toActionResult(result)
}

export async function createCategoryAction(
  input: CategoryCreateInput
): Promise<ActionResult<CategoryDTO>> {
  const result = await createCategory(input)

  if (result.ok) {
    revalidatePath("/category")
  }

  return toActionResult(result)
}

export async function updateCategoryAction(
  id: number,
  input: CategoryUpdateInput
): Promise<ActionResult<CategoryDTO>> {
  const result = await updateCategory(id, input)

  if (result.ok) {
    revalidatePath("/category")
    revalidatePath(`/category/${id}`)
  }

  return toActionResult(result)
}

export async function deleteCategoryAction(
  id: number
): Promise<ActionResult<boolean>> {
  const result = await deleteCategory(id)

  if (result.ok) {
    revalidatePath("/category")
  }

  return toActionResult(result)
}
