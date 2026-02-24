"use client"

import * as React from "react"
import Link from "next/link"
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
import { IconEdit, IconPlus, IconTrash, IconMapPin, IconAlertCircle, IconSearch } from "@tabler/icons-react"
import { Pagination } from "@/components/ui/pagination"
import type { LocationDTO, PaginatedResult } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type LocationListProps = {
  data: PaginatedResult<LocationDTO>
  onDelete: (id: number) => Promise<ActionResult<boolean>>
}

export function LocationList({ data, onDelete }: LocationListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [deletingId, setDeletingId] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [searchValue, setSearchValue] = React.useState(searchParams.get("search") ?? "")

  const currentPage = searchParams.get("page") ? parseInt(searchParams.get("page")!) : 1

  React.useEffect(() => {
    const debounce = setTimeout(() => {
      const currentSearch = searchParams.get("search") ?? ""
      const newSearch = searchValue.trim()
      if (currentSearch === newSearch) return

      const params = new URLSearchParams(searchParams.toString())
      if (newSearch) {
        params.set("search", newSearch)
      } else {
        params.delete("search")
      }
      params.delete("page")
      router.push(`/location?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, router, searchParams])

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/location?${params.toString()}`)
  }

  const handleDelete = async (id: number) => {
    if (!confirm("¿Estas seguro de eliminar esta ubicacion?")) return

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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Ubicaciones</CardTitle>
          <CardDescription>
            {data.total} ubicacion{data.total !== 1 ? "es" : ""} registrada
            {data.total !== 1 ? "s" : ""}
          </CardDescription>
        </div>
        <Button asChild>
          <Link href="/location/create">
            <IconPlus size={16} />
            Nueva ubicacion
          </Link>
        </Button>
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

        <div className="mb-4">
          <div className="relative">
            <IconSearch className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              type="search"
              placeholder="Buscar por codigo o nombre..."
              value={searchValue}
              onChange={handleSearchChange}
              className="pl-9"
            />
          </div>
        </div>

        {data.items.length === 0 ? (
          <div className="text-muted-foreground py-8 text-center">
            {searchValue.trim()
              ? "No se encontraron ubicaciones con ese criterio de busqueda."
              : "No hay ubicaciones registradas. Crea la primera ubicacion."}
          </div>
        ) : (
          <>
            <div className="divide-y">
              {data.items.map((location) => (
                <div
                  key={location.id}
                  className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-muted rounded-lg p-2">
                      <IconMapPin size={20} className="text-muted-foreground" />
                    </div>
                    <div>
                      <div className="font-medium">{location.name}</div>
                      <div className="text-muted-foreground text-sm">
                        {location.code && (
                          <span className="mr-2">Codigo: {location.code}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" asChild>
                      <Link href={`/location/${location.id}/edit`}>
                        <IconEdit size={16} />
                      </Link>
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(location.id)}
                      disabled={deletingId === location.id}
                    >
                      <IconTrash size={16} />
                    </Button>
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
