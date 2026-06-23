import { notFound } from "next/navigation"
import { getItemById } from "@/data/item-dto"
import { listLocations } from "@/data/location-dto"
import { updateItemAction } from "@/actions/item-actions"
import { ItemForm } from "@/components/items/item-form"
import { isOk } from "@/lib/result"
import type { ItemDTO, LocationDTO, ItemStatus, ItemUpdateInput } from "@/data/types"
import type { ActionResult } from "@/lib/result"

export const dynamic = "force-dynamic"

type ItemEditPageProps = {
  params: Promise<{ id: string }>
}

type FormInput = {
  code: string
  oldCode?: string
  name: string
  status: ItemStatus
  brand: string
  model: string
  serialNumber: string
  assetType?: string
  locationId?: number | null
  detailLocation?: string
  building?: string
  floor?: string
  area?: string
  responsible?: string
  acquisitionDate: string
  insurancePolicy?: string[]
  acta?: string
  photos?: string[]
}

export default async function ItemEditPage({ params }: ItemEditPageProps) {
  const { id } = await params
  const itemId = parseInt(id, 10)

  if (isNaN(itemId)) {
    notFound()
  }

  const [itemResult, locationsResult] = await Promise.all([
    getItemById(itemId),
    listLocations(),
  ])

  if (!isOk(itemResult)) {
    notFound()
  }

  const item = itemResult.data
  const locations: LocationDTO[] = isOk(locationsResult) ? locationsResult.data.items : []

  const handleSubmit = async (data: FormInput): Promise<ActionResult<ItemDTO>> => {
    "use server"
    const updateData: ItemUpdateInput = {
      code: data.code,
      oldCode: data.oldCode,
      name: data.name,
      status: data.status,
      brand: data.brand,
      model: data.model,
      serialNumber: data.serialNumber,
      assetType: data.assetType,
      locationId: data.locationId,
      detailLocation: data.detailLocation,
      building: data.building,
      floor: data.floor,
      area: data.area,
      responsible: data.responsible,
      acquisitionDate: new Date(data.acquisitionDate),
      insurancePolicy: data.insurancePolicy,
      acta: data.acta,
      photos: data.photos,
    }

    return updateItemAction(itemId, updateData)
  }

  return (
    <div className="flex justify-center">
      <ItemForm
        mode="edit"
        initialData={item}
        locations={locations}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
