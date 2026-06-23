import { notFound } from "next/navigation"
import { getLocationById } from "@/data/location-dto"
import { updateLocationAction } from "@/actions/location-actions"
import { LocationForm } from "@/components/locations/location-form"
import type { LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

type LocationEditPageProps = {
  params: Promise<{ id: string }>
}

type FormInput = {
  name: string
  code?: string | null
  description?: string | null
}

export default async function LocationEditPage({ params }: LocationEditPageProps) {
  const { id } = await params
  const locationId = parseInt(id, 10)

  if (isNaN(locationId)) {
    notFound()
  }

  const result = await getLocationById(locationId)

  if (!isOk(result)) {
    notFound()
  }

  const location = result.data

  const handleSubmit = async (data: FormInput): Promise<ActionResult<LocationDTO>> => {
    "use server"
    return updateLocationAction(locationId, data)
  }

  return (
    <div className="flex justify-center">
      <LocationForm mode="edit" initialData={location} onSubmit={handleSubmit} />
    </div>
  )
}
