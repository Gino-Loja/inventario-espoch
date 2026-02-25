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
import { IconEdit, IconPlus, IconTrash, IconCategory, IconAlertCircle, IconSearch } from "@tabler/icons-react"
import { Pagination } from "@/components/ui/pagination"
import { toast } from "sonner"
import type { CategoryDTO, PaginatedResult } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type CategoryListProps = {
  data: PaginatedResult<CategoryDTO>
  onDelete: (id: number) => Promise<ActionResult<boolean>>
}

export function CategoryList({ data, onDelete }: CategoryListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [deletingId, setDeletingId] = React.useState<number | null>(null)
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
      router.push(`/category?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, router, searchParams])

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/category?${params.toString()}`)
  }

  const handleDelete = async (id: number) => {
    if (!confirm("¿Estas seguro de eliminar esta categoria?")) return

    setDeletingId(id)

    try {
      const result = await onDelete(id)

      if (!result.ok) {
        toast.error(result.error.message)
      } else {
        toast.success("Categoria eliminada exitosamente")
        router.refresh()
      }
    } catch {
      toast.error("Ocurrio un error inesperado al eliminar")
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
          <CardTitle>Categorias</CardTitle>
          <CardDescription>
            {data.total} categoria{data.total !== 1 ? "s" : ""} registrada
            {data.total !== 1 ? "s" : ""}
          </CardDescription>
        </div>
        <Button asChild>
          <Link href="/category/create">
            <IconPlus size={16} />
            Nueva categoria
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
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
              ? "No se encontraron categorias con ese criterio de busqueda."
              : "No hay categorias registradas. Crea la primera categoria."}
          </div>
        ) : (
          <>
            <div className="divide-y">
              {data.items.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-muted rounded-lg p-2">
                      <IconCategory size={20} className="text-muted-foreground" />
                    </div>
                    <div>
                      <div className="font-medium">{category.name}</div>
                      <div className="text-muted-foreground text-sm">
                        {category.code && (
                          <span className="mr-2">Codigo: {category.code}</span>
                        )}
                        {category.description && (
                          <span className="text-xs">{category.description}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" asChild>
                      <Link href={`/category/${category.id}/edit`}>
                        <IconEdit size={16} />
                      </Link>
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(category.id)}
                      disabled={deletingId === category.id}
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
