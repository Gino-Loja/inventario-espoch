"use client"

import { createItemAction } from "@/actions/item-actions"
import { ItemForm } from "@/components/items/item-form"
import type { ItemDTO, LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type FormInput = {
  code: string
  oldCode?: string
  name: string
  status: "Bueno" | "Regular" | "Malo"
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

type ItemCreateClientProps = {
  locations: LocationDTO[]
}

export function ItemCreateClient({ locations }: ItemCreateClientProps) {
  const handleSubmit = async (data: FormInput): Promise<ActionResult<ItemDTO>> => {
    return createItemAction({
      code: data.code,
      oldCode: data.oldCode ?? null,
      name: data.name,
      status: data.status,
      brand: data.brand,
      model: data.model,
      serialNumber: data.serialNumber,
      assetType: data.assetType ?? null,
      locationId: data.locationId ?? null,
      detailLocation: data.detailLocation ?? null,
      building: data.building ?? null,
      floor: data.floor ?? null,
      area: data.area ?? null,
      responsible: data.responsible ?? null,
      acquisitionDate: new Date(data.acquisitionDate),
      insurancePolicy: data.insurancePolicy ?? null,
      acta: data.acta ?? null,
      photos: data.photos ?? null,
    })
  }

  return (
    <div className="flex justify-center">
      <ItemForm
        mode="create"
        locations={locations}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
