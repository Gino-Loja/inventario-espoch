"use client"

import { createLocationAction } from "@/actions/location-actions"
import { LocationForm } from "@/components/locations/location-form"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import type { LocationCreateInput, LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

export default function LocationCreatePage() {
  const handleSubmit = async (data: LocationCreateInput): Promise<ActionResult<LocationDTO>> => {
    return createLocationAction(data)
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
            <BreadcrumbPage>Nueva ubicacion</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <LocationForm mode="create" onSubmit={handleSubmit} />
    </div>
  )
}
