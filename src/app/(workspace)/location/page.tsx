import { listLocations } from "@/data/location-dto"
import { LocationList } from "@/components/locations/location-list"
import { deleteLocationAction } from "@/actions/location-actions"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

export default async function LocationPage() {
  const result = await listLocations()
  const locations = isOk(result) ? result.data : []

  return (
    <div className="flex flex-1 flex-col gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>Ubicaciones</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <LocationList locations={locations} onDelete={deleteLocationAction} />
    </div>
  )
}
