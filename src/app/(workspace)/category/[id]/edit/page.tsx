import { notFound } from "next/navigation"
import { getCategoryById } from "@/data/category-dto"
import { updateCategoryAction } from "@/actions/category-actions"
import { CategoryForm } from "@/components/categories/category-form"
import type { CategoryDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

type EditCategoryPageProps = {
  params: Promise<{ id: string }>
}

type FormInput = {
  name: string
  code?: string | null
  description?: string | null
}

export default async function EditCategoryPage({ params }: EditCategoryPageProps) {
  const { id } = await params
  const categoryId = parseInt(id, 10)

  if (isNaN(categoryId)) {
    notFound()
  }

  const result = await getCategoryById(categoryId)

  if (!isOk(result)) {
    notFound()
  }

  const category = result.data

  const handleSubmit = async (data: FormInput): Promise<ActionResult<CategoryDTO>> => {
    "use server"
    return updateCategoryAction(categoryId, data)
  }

  return (
    <CategoryForm
      mode="edit"
      initialData={{
        name: category.name,
        code: category.code,
        description: category.description,
      }}
      onSubmit={handleSubmit}
    />
  )
}
