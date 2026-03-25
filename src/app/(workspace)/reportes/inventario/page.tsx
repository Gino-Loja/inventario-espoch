import { listItems } from "@/data/item-dto"
import { listLocations } from "@/data/location-dto"
import { InventoryReport } from "@/components/reports/inventory-report"
import { isOk } from "@/lib/result"
import type { LocationDTO, PaginatedResult, ItemDTO } from "@/data/types"

export const dynamic = "force-dynamic"

type InventoryReportPageProps = {
  searchParams: Promise<{
    page?: string
    search?: string
    status?: string
    locationId?: string
  }>
}

const DEFAULT_PAGE_SIZE = 20

export default async function InventoryReportPage({ searchParams }: InventoryReportPageProps) {
  const params = await searchParams
  const page = params.page ? parseInt(params.page) : 1
  const search = params.search ?? ""
  const status = params.status as "Bueno" | "Regular" | "Malo" | undefined
  const locationId = params.locationId ? parseInt(params.locationId) : undefined

  const [itemsResult, locationsResult] = await Promise.all([
    listItems({ page, pageSize: DEFAULT_PAGE_SIZE }, { search, status, locationId }),
    listLocations(),
  ])

  const emptyResult: PaginatedResult<ItemDTO> = {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalPages: 0,
  }

  const itemsData = isOk(itemsResult) ? itemsResult.data : emptyResult
  const locations: LocationDTO[] = isOk(locationsResult) ? locationsResult.data.items : []

  return <InventoryReport data={itemsData} locations={locations} />
}
