"use server"

import { revalidatePath } from "next/cache"
import { listLocations, createLocation, updateLocation, deleteLocation } from "@/data/location-dto"
import { toActionResult, type ActionResult } from "@/lib/result"
import type { LocationCreateInput, LocationUpdateInput, LocationDTO, PaginationParams, PaginatedResult, LocationListFilters } from "@/data/types"

export async function listLocationsAction(
  params?: PaginationParams,
  filters?: LocationListFilters
): Promise<ActionResult<PaginatedResult<LocationDTO>>> {
  const result = await listLocations(params, filters)
  return toActionResult(result)
}

export async function createLocationAction(
  input: LocationCreateInput
): Promise<ActionResult<LocationDTO>> {
  const result = await createLocation(input)

  if (result.ok) {
    revalidatePath("/location")
  }

  return toActionResult(result)
}

export async function updateLocationAction(
  id: number,
  input: LocationUpdateInput
): Promise<ActionResult<LocationDTO>> {
  const result = await updateLocation(id, input)

  if (result.ok) {
    revalidatePath("/location")
    revalidatePath(`/location/${id}`)
  }

  return toActionResult(result)
}

export async function deleteLocationAction(id: number): Promise<ActionResult<boolean>> {
  const result = await deleteLocation(id)

  if (result.ok) {
    revalidatePath("/location")
  }

  return toActionResult(result)
}
