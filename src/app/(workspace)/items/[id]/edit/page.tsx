import { notFound } from "next/navigation"
import { getItemById } from "@/data/item-dto"
import { listLocations } from "@/data/location-dto"
import { listCategories } from "@/data/category-dto"
import { updateItemAction } from "@/actions/item-actions"
import { ItemForm } from "@/components/items/item-form"
import { isOk } from "@/lib/result"
import type { ItemDTO, LocationDTO, CategoryDTO, ItemStatus, ItemUpdateInput } from "@/data/types"
import type { ActionResult } from "@/lib/result"

export const dynamic = "force-dynamic"

type ItemEditPageProps = {
  params: Promise<{ id: string }>
}

type FormInput = {
  code: string
  name: string
  status: ItemStatus
  quantity: number
  brand?: string
  model?: string
  serialNumber?: string
  locationId?: number | null
  categoryId?: number | null
  detailLocation?: string
  building?: string
  floor?: string
  area?: string
  responsible?: string
  acquisitionDate: string
  price?: string
  acta?: string
  photos?: string[]
}

export default async function ItemEditPage({ params }: ItemEditPageProps) {
  const { id } = await params
  const itemId = parseInt(id, 10)

  if (isNaN(itemId)) {
    notFound()
  }

  const [itemResult, locationsResult, categoriesResult] = await Promise.all([
    getItemById(itemId),
    listLocations(),
    listCategories(),
  ])

  if (!isOk(itemResult)) {
    notFound()
  }

  const item = itemResult.data
  const locations: LocationDTO[] = isOk(locationsResult) ? locationsResult.data.items : []
  const categories: CategoryDTO[] = isOk(categoriesResult) ? categoriesResult.data.items : []

  const handleSubmit = async (data: FormInput): Promise<ActionResult<ItemDTO>> => {
    "use server"
    const updateData: ItemUpdateInput = {
      name: data.name,
      status: data.status,
      quantity: data.quantity,
      brand: data.brand,
      model: data.model,
      serialNumber: data.serialNumber,
      locationId: data.locationId,
      categoryId: data.categoryId,
      detailLocation: data.detailLocation,
      building: data.building,
      floor: data.floor,
      area: data.area,
      responsible: data.responsible,
      acquisitionDate: new Date(data.acquisitionDate),
      price: data.price,
      acta: data.acta,
      photos: data.photos,
    }

    return updateItemAction(itemId, updateData)
  }

  return (
    <ItemForm
      mode="edit"
      initialData={item}
      locations={locations}
      categories={categories}
      onSubmit={handleSubmit}
    />
  )
}
