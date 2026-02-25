import { CategoryForm } from "@/components/categories/category-form"
import { createCategoryAction } from "@/actions/category-actions"

export const dynamic = "force-dynamic"

export default function CreateCategoryPage() {
  return <CategoryForm mode="create" onSubmit={createCategoryAction} />
}
