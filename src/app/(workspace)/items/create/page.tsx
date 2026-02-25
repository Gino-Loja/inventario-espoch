import { listLocations } from "@/data/location-dto"
import { listCategories } from "@/data/category-dto"
import { isOk } from "@/lib/result"
import { ItemCreateClient } from "./item-create-client"

export const dynamic = "force-dynamic"

export default async function ItemCreatePage() {
  const [locationsResult, categoriesResult] = await Promise.all([
    listLocations(),
    listCategories(),
  ])
  const locations = isOk(locationsResult) ? locationsResult.data.items : []
  const categories = isOk(categoriesResult) ? categoriesResult.data.items : []

  return <ItemCreateClient locations={locations} categories={categories} />
}
