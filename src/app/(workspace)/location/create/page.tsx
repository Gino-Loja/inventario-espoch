"use client"

import { createLocationAction } from "@/actions/location-actions"
import { LocationForm } from "@/components/locations/location-form"
import type { LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type FormInput = {
  name: string
  code?: string | null
  description?: string | null
}

export default function LocationCreatePage() {
  const handleSubmit = async (data: FormInput): Promise<ActionResult<LocationDTO>> => {
    return createLocationAction(data)
  }

  return (
    <div className="flex justify-center">
      <LocationForm mode="create" onSubmit={handleSubmit} />
    </div>
  )
}