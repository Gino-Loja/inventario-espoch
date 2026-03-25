import { listLocations } from "@/data/location-dto"
import { isOk } from "@/lib/result"
import { ItemCreateClient } from "./item-create-client"

export const dynamic = "force-dynamic"

export default async function ItemCreatePage() {
  const [locationsResult] = await Promise.all([
    listLocations(),
  ])
  const locations = isOk(locationsResult) ? locationsResult.data.items : []

  return <ItemCreateClient locations={locations} />
}
