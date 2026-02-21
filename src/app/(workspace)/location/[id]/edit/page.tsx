import { notFound } from "next/navigation"
import { getLocationById } from "@/data/location-dto"
import { updateLocationAction } from "@/actions/location-actions"
import { LocationForm } from "@/components/locations/location-form"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import type { LocationUpdateInput, LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

type LocationEditPageProps = {
  params: Promise<{ id: string }>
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

  const handleSubmit = async (data: LocationUpdateInput): Promise<ActionResult<LocationDTO>> => {
    "use server"
    return updateLocationAction(locationId, data)
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink href="/location">Ubicaciones</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>Editar: {location.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <LocationForm mode="edit" initialData={location} onSubmit={handleSubmit} />
    </div>
  )
}
