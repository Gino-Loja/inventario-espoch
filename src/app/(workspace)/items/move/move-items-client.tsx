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
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  IconAlertCircle,
  IconSearch,
  IconBox,
  IconArrowRight,
  IconX,
  IconCheck,
  IconLoader2,
} from "@tabler/icons-react"
import { Pagination } from "@/components/ui/pagination"
import { moveItemsAction } from "@/actions/item-actions"
import type { ItemDTO, PaginatedResult, ItemStatus, LocationDTO, CategoryDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type MoveItemsClientProps = {
  data: PaginatedResult<ItemDTO>
  locations: LocationDTO[]
  categories: CategoryDTO[]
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

export function MoveItemsClient({ data, locations, categories }: MoveItemsClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(new Set())
  const [targetLocationId, setTargetLocationId] = React.useState<string>("")
  const [isMoving, setIsMoving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)
  const [searchValue, setSearchValue] = React.useState(searchParams.get("search") ?? "")
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get("status") ?? "all")
  const [locationFilter, setLocationFilter] = React.useState(searchParams.get("locationId") ?? "all")
  const [categoryFilter, setCategoryFilter] = React.useState(searchParams.get("categoryId") ?? "all")
  const [confirmDialogOpen, setConfirmDialogOpen] = React.useState(false)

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
      router.push(`/items/move?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, statusFilter, locationFilter, categoryFilter, router, searchParams])

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/items/move?${params.toString()}`)
  }

  const handleSelectItem = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev)
      if (checked) {
        newSet.add(id)
      } else {
        newSet.delete(id)
      }
      return newSet
    })
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(data.items.map((item) => item.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleClearSelection = () => {
    setSelectedIds(new Set())
  }

  const handleMove = async () => {
    if (selectedIds.size === 0) return

    setIsMoving(true)
    setError(null)
    setSuccess(null)

    try {
      const locationId = targetLocationId && targetLocationId !== "none" 
        ? parseInt(targetLocationId) 
        : null

      const result: ActionResult<{ movedCount: number; notFoundIds: number[] }> = await moveItemsAction(
        Array.from(selectedIds),
        locationId
      )

      if (result.ok) {
        const targetLocation = locations.find((l) => l.id === locationId)
        const locationName = targetLocation?.name ?? "Sin ubicacion"
        setSuccess(`${result.data.movedCount} item${result.data.movedCount !== 1 ? "s" : ""} movido${result.data.movedCount !== 1 ? "s" : ""} a "${locationName}"`)
        setSelectedIds(new Set())
        setConfirmDialogOpen(false)
        router.refresh()
      } else {
        setError(result.error.message)
      }
    } catch {
      setError("Ocurrio un error inesperado al mover los items")
    } finally {
      setIsMoving(false)
    }
  }

  const allSelected = data.items.length > 0 && data.items.every((item) => selectedIds.has(item.id))
  const someSelected = data.items.some((item) => selectedIds.has(item.id))

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Mover Items</CardTitle>
          <CardDescription>
            Selecciona multiples items y muevelos a una nueva ubicacion
          </CardDescription>
        </div>
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground text-sm">
              {selectedIds.size} seleccionado{selectedIds.size !== 1 ? "s" : ""}
            </span>
            <Button variant="outline" size="sm" onClick={handleClearSelection}>
              <IconX size={14} />
              Limpiar
            </Button>
          </div>
        )}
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

        {success && (
          <div className="bg-green-500/10 text-green-600 dark:text-green-400 mb-4 flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <IconCheck size={16} />
            {success}
            <button
              onClick={() => setSuccess(null)}
              className="ml-auto hover:text-green-600/80"
              aria-label="Cerrar exito"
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
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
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
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-full lg:w-[180px]">
              <SelectValue placeholder="Ubicacion actual" />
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
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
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
              : "No hay items registrados."}
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={allSelected}
                  ref={(el) => {
                    if (el) {
                      (el as HTMLInputElement).indeterminate = someSelected && !allSelected
                    }
                  }}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm">
                  {allSelected ? "Deseleccionar todos" : "Seleccionar todos en pagina"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Select value={targetLocationId} onValueChange={setTargetLocationId}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Nueva ubicacion" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin ubicacion</SelectItem>
                    {locations.map((loc) => (
                      <SelectItem key={loc.id} value={loc.id.toString()}>
                        {loc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={selectedIds.size === 0}>
                      <IconArrowRight size={16} />
                      Mover seleccionados
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirmar movimiento</DialogTitle>
                      <DialogDescription>
                        ¿Estas seguro de mover {selectedIds.size} item{selectedIds.size !== 1 ? "s" : ""} a{" "}
                        <strong>
                          {targetLocationId && targetLocationId !== "none"
                            ? locations.find((l) => l.id === parseInt(targetLocationId))?.name
                            : "Sin ubicacion"}
                        </strong>
                        ?
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setConfirmDialogOpen(false)}
                        disabled={isMoving}
                      >
                        Cancelar
                      </Button>
                      <Button onClick={handleMove} disabled={isMoving}>
                        {isMoving && <IconLoader2 size={16} className="animate-spin" />}
                        {isMoving ? "Moviendo..." : "Confirmar"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            <div className="divide-y rounded-lg border">
              {data.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-3 transition-colors ${
                    selectedIds.has(item.id) ? "bg-muted/50" : ""
                  }`}
                >
                  <Checkbox
                    checked={selectedIds.has(item.id)}
                    onCheckedChange={(checked) => handleSelectItem(item.id, checked)}
                  />
                  <div className="bg-muted rounded-lg p-2">
                    <IconBox size={20} className="text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{item.name}</span>
                      <Badge variant={getStatusBadgeVariant(item.status)}>
                        {item.status}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground text-sm truncate">
                      <span className="font-mono">{item.code}</span>
                      {item.brand && <span className="ml-2">• {item.brand}</span>}
                      {item.model && <span className="ml-2">• {item.model}</span>}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      Cantidad: {item.quantity}
                      {item.locationName && (
                        <span className="ml-2">
                          • <span className="text-primary">{item.locationName}</span>
                        </span>
                      )}
                    </div>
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