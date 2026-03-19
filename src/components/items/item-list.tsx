"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { exportItemsCSV } from "@/actions/item-actions"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  IconEdit,
  IconPlus,
  IconDotsVertical,
  IconAlertCircle,
  IconSearch,
  IconBox,
  IconTrash,
  IconEye,
  IconUpload,
  IconDownload,
  IconLoader2,
} from "@tabler/icons-react"
import { Pagination } from "@/components/ui/pagination"
import type { ItemDTO, PaginatedResult, ItemStatus, LocationDTO, CategoryDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type ItemListProps = {
  data: PaginatedResult<ItemDTO>
  locations: LocationDTO[]
  categories: CategoryDTO[]
  onDelete: (id: number) => Promise<ActionResult<boolean>>
}

function getStatusBadgeVariant(status: ItemStatus): "success" | "warning" | "error" {
  switch (status) {
    case "Bueno":
      return "success"
    case "Regular":
      return "warning"
    case "Malo":
      return "error"
  }
}

function getStatusLabel(status: ItemStatus): string {
  return status
}

export function ItemList({ data, locations, categories, onDelete }: ItemListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [deletingId, setDeletingId] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [isExporting, setIsExporting] = React.useState(false)
  const [searchValue, setSearchValue] = React.useState(searchParams.get("search") ?? "")
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get("status") ?? "all")
  const [locationFilter, setLocationFilter] = React.useState(searchParams.get("locationId") ?? "all")
  const [categoryFilter, setCategoryFilter] = React.useState(searchParams.get("categoryId") ?? "all")

  const currentPage = searchParams.get("page") ? parseInt(searchParams.get("page")!) : 1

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
      router.push(`/items?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, statusFilter, locationFilter, categoryFilter, router, searchParams])

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/items?${params.toString()}`)
  }

  const handleDelete = async (id: number) => {
    if (!confirm("¿Estas seguro de eliminar este item?")) return

    setDeletingId(id)
    setError(null)

    try {
      const result = await onDelete(id)

      if (!result.ok) {
        setError(result.error.message)
      }
    } catch {
      setError("Ocurrio un error inesperado al eliminar")
    } finally {
      setDeletingId(null)
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value)
  }

  const handleStatusChange = (value: string) => {
    setStatusFilter(value)
  }

  const handleLocationChange = (value: string) => {
    setLocationFilter(value)
  }

  const handleCategoryChange = (value: string) => {
    setCategoryFilter(value)
  }

  const handleExport = async () => {
    setIsExporting(true)
    setError(null)

    try {
      const response = await exportItemsCSV({
        search: searchValue.trim() ? searchValue.trim() : undefined,
        status: statusFilter !== "all" ? (statusFilter as ItemStatus) : undefined,
        locationId: locationFilter !== "all" ? Number(locationFilter) : undefined,
        categoryId: categoryFilter !== "all" ? Number(categoryFilter) : undefined,
      })

      if (!response.ok) {
        setError(response.error.message)
        return
      }

      const blob = new Blob([response.data.csv], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = response.data.filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      setError("Error al exportar los items")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Items</CardTitle>
          <CardDescription>
            {data.total} item{data.total !== 1 ? "s" : ""} registrado
            {data.total !== 1 ? "s" : ""}
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={isExporting || data.total === 0}
          >
            {isExporting ? (
              <IconLoader2 size={16} className="animate-spin" />
            ) : (
              <IconDownload size={16} />
            )}
            Exportar
          </Button>
          <Button variant="outline" asChild>
            <Link href="/items/import">
              <IconUpload size={16} />
              Importar
            </Link>
          </Button>
          <Button asChild>
            <Link href="/items/create">
              <IconPlus size={16} />
              Nuevo item
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="bg-destructive/10 text-destructive mb-4 flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <IconAlertCircle size={16} />
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-auto hover:text-destructive/80"
              aria-label="Cerrar error"
            >
              ×
            </button>
          </div>
        )}

        <div className="mb-4 flex flex-col gap-4 lg:flex-row">
          <div className="relative flex-1">
            <IconSearch className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              type="search"
              placeholder="Buscar por codigo, nombre, marca..."
              value={searchValue}
              onChange={handleSearchChange}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-full lg:w-[150px]">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="Bueno">Bueno</SelectItem>
              <SelectItem value="Regular">Regular</SelectItem>
              <SelectItem value="Malo">Malo</SelectItem>
            </SelectContent>
          </Select>
          <Select value={locationFilter} onValueChange={handleLocationChange}>
            <SelectTrigger className="w-full lg:w-[180px]">
              <SelectValue placeholder="Ubicacion" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las ubicaciones</SelectItem>
              {locations.map((loc) => (
                <SelectItem key={loc.id} value={loc.id.toString()}>
                  {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={handleCategoryChange}>
            <SelectTrigger className="w-full lg:w-[180px]">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las categorias</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id.toString()}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {data.items.length === 0 ? (
          <div className="text-muted-foreground py-8 text-center">
            {searchValue.trim() || statusFilter !== "all" || locationFilter !== "all" || categoryFilter !== "all"
              ? "No se encontraron items con ese criterio de busqueda."
              : "No hay items registrados. Crea el primer item."}
          </div>
        ) : (
          <>
            <div className="divide-y">
              {data.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-muted rounded-lg p-2">
                      <IconBox size={20} className="text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.name}</span>
                        <Badge variant={getStatusBadgeVariant(item.status)}>
                          {getStatusLabel(item.status)}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground text-sm">
                        <span className="font-mono">{item.code}</span>
                        {item.brand && <span className="ml-2">• {item.brand}</span>}
                        {item.model && <span className="ml-2">• {item.model}</span>}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        Cantidad: {item.quantity}
                        {item.locationName && <span className="ml-2">• {item.locationName}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" asChild>
                      <Link href={`/items/${item.id}`}>
                        <IconEye size={16} />
                      </Link>
                    </Button>
                    <Button variant="outline" size="icon" asChild>
                      <Link href={`/items/${item.id}/edit`}>
                        <IconEdit size={16} />
                      </Link>
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={deletingId === item.id}
                        >
                          <IconDotsVertical size={16} />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => handleDelete(item.id)}
                          className="text-destructive"
                        >
                          <IconTrash size={16} className="mr-2" />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))}
            </div>

            {data.totalPages > 1 && (
              <div className="mt-6">
                <Pagination
                  currentPage={currentPage}
                  totalPages={data.totalPages}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
