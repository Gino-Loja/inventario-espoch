import { listLocations } from "@/data/location-dto"
import { LocationList } from "@/components/locations/location-list"
import { deleteLocationAction } from "@/actions/location-actions"
import { isOk } from "@/lib/result"
import type { PaginatedResult } from "@/data/types"
import type { LocationDTO } from "@/data/types"

export const dynamic = "force-dynamic"

type LocationPageProps = {
  searchParams: Promise<{
    page?: string
    search?: string
  }>
}

const DEFAULT_PAGE_SIZE = 20

export default async function LocationPage({ searchParams }: LocationPageProps) {
  const params = await searchParams
  const page = params.page ? parseInt(params.page) : 1
  const search = params.search ?? ""

  const result = await listLocations(
    { page, pageSize: DEFAULT_PAGE_SIZE },
    { search }
  )

  const emptyResult: PaginatedResult<LocationDTO> = {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalPages: 0
  }

  const data = isOk(result) ? result.data : emptyResult

  return <LocationList data={data} onDelete={deleteLocationAction} />
}
