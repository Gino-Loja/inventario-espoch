"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { IconDownload, IconLoader2, IconSearch } from "@tabler/icons-react"
import { generateInventoryReportPdf } from "@/actions/report-actions"
import { Pagination } from "@/components/ui/pagination"
import type { LocationDTO, CategoryDTO, ItemStatus, PaginatedResult, ItemDTO } from "@/data/types"

type InventoryReportProps = {
  data: PaginatedResult<ItemDTO>
  locations: LocationDTO[]
  categories: CategoryDTO[]
}

export function InventoryReport({ data, locations, categories }: InventoryReportProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const currentPage = searchParams.get("page") ? parseInt(searchParams.get("page")!) : 1
  const [searchValue, setSearchValue] = React.useState(searchParams.get("search") ?? "")
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get("status") ?? "all")
  const [locationFilter, setLocationFilter] = React.useState(searchParams.get("locationId") ?? "all")
  const [categoryFilter, setCategoryFilter] = React.useState(searchParams.get("categoryId") ?? "all")

  React.useEffect(() => {
    const debounce = setTimeout(() => {
      const currentSearch = searchParams.get("search") ?? ""
      const currentStatus = searchParams.get("status") ?? "all"
      const currentLocation = searchParams.get("locationId") ?? "all"
      const currentCategory = searchParams.get("categoryId") ?? "all"
      const newSearch = searchValue.trim()

      if (currentSearch === newSearch && currentStatus === statusFilter && currentLocation === locationFilter && currentCategory === categoryFilter) return

      const params = new URLSearchParams(searchParams.toString())
      if (newSearch) {
        params.set("search", newSearch)
      } else {
        params.delete("search")
      }
      if (statusFilter && statusFilter !== "all") {
        params.set("status", statusFilter)
      } else {
        params.delete("status")
      }
      if (locationFilter && locationFilter !== "all") {
        params.set("locationId", locationFilter)
      } else {
        params.delete("locationId")
      }
      if (categoryFilter && categoryFilter !== "all") {
        params.set("categoryId", categoryFilter)
      } else {
        params.delete("categoryId")
      }
      params.delete("page")
      router.push(`/reportes/inventario?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, statusFilter, locationFilter, categoryFilter, router, searchParams])

  const handleExport = async () => {
    setIsGenerating(true)
    setError(null)

    try {
      const response = await generateInventoryReportPdf({
        search: searchValue.trim() ? searchValue.trim() : undefined,
        status: statusFilter !== "all" ? (statusFilter as ItemStatus) : undefined,
        locationId: locationFilter !== "all" ? Number(locationFilter) : undefined,
        categoryId: categoryFilter !== "all" ? Number(categoryFilter) : undefined,
      })

      if (!response.ok) {
        setError(response.error.message)
        return
      }

      const byteString = atob(response.data.pdfBase64)
      const byteArray = new Uint8Array(byteString.length)
      for (let i = 0; i < byteString.length; i++) {
        byteArray[i] = byteString.charCodeAt(i)
      }

      const blob = new Blob([byteArray], { type: "application/pdf" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = response.data.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      setError("Error al generar el reporte")
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/reportes/inventario?${params.toString()}`)
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reporte de Inventario Actual</h1>
        <p className="text-muted-foreground">
          Filtra los datos y descarga el reporte en PDF.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros</CardTitle>
          <CardDescription>
            Total de items encontrados: {data.total}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-destructive/10 text-destructive mb-4 rounded-lg px-4 py-3 text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative flex-1">
              <IconSearch className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
              <Input
                type="search"
                placeholder="Buscar por codigo, nombre, marca..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full lg:w-[160px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="Bueno">Bueno</SelectItem>
                <SelectItem value="Regular">Regular</SelectItem>
                <SelectItem value="Malo">Malo</SelectItem>
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="Ubicacion" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id.toString()}>
                    {loc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full lg:w-[200px]">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id.toString()}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4">
            <Button
              onClick={handleExport}
              disabled={isGenerating || data.total === 0}
            >
              {isGenerating ? (
                <IconLoader2 size={16} className="animate-spin" />
              ) : (
                <IconDownload size={16} />
              )}
              Descargar PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Items ({data.total})</CardTitle>
          <CardDescription>
            Página {data.page} de {data.totalPages}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.items.length === 0 ? (
            <div className="text-muted-foreground py-8 text-center">
              {searchValue.trim() || statusFilter !== "all" || locationFilter !== "all" || categoryFilter !== "all"
                ? "No se encontraron items con ese criterio de busqueda."
                : "No hay items registrados."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 text-left font-medium">Codigo</th>
                    <th className="py-2 text-left font-medium">Nombre</th>
                    <th className="py-2 text-left font-medium">Estado</th>
                    <th className="py-2 text-left font-medium">Cantidad</th>
                    <th className="py-2 text-left font-medium">Ubicacion</th>
                    <th className="py-2 text-left font-medium">Categoria</th>
                    <th className="py-2 text-left font-medium">Responsable</th>
                    <th className="py-2 text-left font-medium">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 font-mono">{item.code}</td>
                      <td className="py-2">{item.name}</td>
                      <td className="py-2">{item.status}</td>
                      <td className="py-2">{item.quantity}</td>
                      <td className="py-2">{item.locationName ?? "-"}</td>
                      <td className="py-2">{item.categoryName ?? "-"}</td>
                      <td className="py-2">{item.responsible ?? "-"}</td>
                      <td className="py-2">
                        {new Date(item.acquisitionDate).toLocaleDateString("es-EC")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={data.totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
