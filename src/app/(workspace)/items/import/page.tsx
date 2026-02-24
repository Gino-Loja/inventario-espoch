import { ImportItemsForm } from "@/components/items/import-items-form"

export const dynamic = "force-dynamic"

export default function ImportItemsPage() {
  return (
    <div className="flex justify-center p-6">
      <ImportItemsForm />
    </div>
  )
}
