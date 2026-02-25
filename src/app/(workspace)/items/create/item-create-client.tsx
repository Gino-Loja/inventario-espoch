"use client"

import { createItemAction } from "@/actions/item-actions"
import { ItemForm } from "@/components/items/item-form"
import type { ItemDTO, LocationDTO, CategoryDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type FormInput = {
  code: string
  name: string
  status: "Bueno" | "Regular" | "Malo"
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

type ItemCreateClientProps = {
  locations: LocationDTO[]
  categories: CategoryDTO[]
}

export function ItemCreateClient({ locations, categories }: ItemCreateClientProps) {
  const handleSubmit = async (data: FormInput): Promise<ActionResult<ItemDTO>> => {
    return createItemAction({
      code: data.code,
      name: data.name,
      status: data.status,
      quantity: data.quantity,
      brand: data.brand ?? null,
      model: data.model ?? null,
      serialNumber: data.serialNumber ?? null,
      locationId: data.locationId ?? null,
      categoryId: data.categoryId ?? null,
      detailLocation: data.detailLocation ?? null,
      building: data.building ?? null,
      floor: data.floor ?? null,
      area: data.area ?? null,
      responsible: data.responsible ?? null,
      acquisitionDate: new Date(data.acquisitionDate),
      price: data.price ?? null,
      acta: data.acta ?? null,
      photos: data.photos ?? null,
    })
  }

  return (
    <ItemForm
      mode="create"
      locations={locations}
      categories={categories}
      onSubmit={handleSubmit}
    />
  )
}
