import { listCategories } from "@/data/category-dto"
import { CategoryList } from "@/components/categories/category-list"
import { deleteCategoryAction } from "@/actions/category-actions"
import { isOk } from "@/lib/result"
import type { PaginatedResult, CategoryDTO } from "@/data/types"

export const dynamic = "force-dynamic"

type CategoryPageProps = {
  searchParams: Promise<{
    page?: string
    search?: string
  }>
}

const DEFAULT_PAGE_SIZE = 20

export default async function CategoryPage({ searchParams }: CategoryPageProps) {
  const params = await searchParams
  const page = params.page ? parseInt(params.page) : 1
  const search = params.search ?? ""

  const categoriesResult = await listCategories(
    { page, pageSize: DEFAULT_PAGE_SIZE },
    { search }
  )

  const emptyResult: PaginatedResult<CategoryDTO> = {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalPages: 0,
  }

  const categoriesData = isOk(categoriesResult) ? categoriesResult.data : emptyResult

  return <CategoryList data={categoriesData} onDelete={deleteCategoryAction} />
}
