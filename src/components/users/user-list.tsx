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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  IconEdit,
  IconPlus,
  IconDotsVertical,
  IconAlertCircle,
  IconSearch,
  IconUser,
  IconBan,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"
import { Pagination } from "@/components/ui/pagination"
import type { UserDTO, PaginatedResult } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type UserListProps = {
  data: PaginatedResult<UserDTO>
  onDelete: (id: string) => Promise<ActionResult<boolean>>
  onBan: (id: string, reason?: string) => Promise<ActionResult<UserDTO>>
  onUnban: (id: string) => Promise<ActionResult<UserDTO>>
  currentUserId?: string | null
}

function getRoleBadgeVariant(role: string | null): "default" | "secondary" | "outline" {
  if (role === "admin") return "default"
  if (role === "standard") return "secondary"
  return "outline"
}

function getRoleLabel(role: string | null): string {
  if (role === "admin") return "Administrador"
  if (role === "standard") return "Estandar"
  return "Sin rol"
}

export function UserList({ data, onDelete, onBan, onUnban, currentUserId }: UserListProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [actionId, setActionId] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [searchValue, setSearchValue] = React.useState(searchParams.get("search") ?? "")
  const [roleFilter, setRoleFilter] = React.useState(searchParams.get("role") ?? "all")
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
  const [userToDelete, setUserToDelete] = React.useState<string | null>(null)
  const [banDialogOpen, setBanDialogOpen] = React.useState(false)
  const [userToBan, setUserToBan] = React.useState<string | null>(null)

  const currentPage = searchParams.get("page") ? parseInt(searchParams.get("page")!) : 1

  React.useEffect(() => {
    const debounce = setTimeout(() => {
      const currentSearch = searchParams.get("search") ?? ""
      const currentRole = searchParams.get("role") ?? "all"
      const newSearch = searchValue.trim()

      if (currentSearch === newSearch && currentRole === roleFilter) return

      const params = new URLSearchParams(searchParams.toString())
      if (newSearch) {
        params.set("search", newSearch)
      } else {
        params.delete("search")
      }
      if (roleFilter && roleFilter !== "all") {
        params.set("role", roleFilter)
      } else {
        params.delete("role")
      }
      params.delete("page")
      router.push(`/user?${params.toString()}`)
    }, 300)

    return () => clearTimeout(debounce)
  }, [searchValue, roleFilter, router, searchParams])

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", page.toString())
    router.push(`/user?${params.toString()}`)
  }

  const handleDelete = async () => {
    if (!userToDelete) return
    setDeleteDialogOpen(false)

    setActionId(userToDelete)
    setError(null)

    try {
      const result = await onDelete(userToDelete)
      
      if (result.ok) {
        toast.success("Usuario eliminado exitosamente")
      } else {
        toast.error(result.error.message || "Error al eliminar usuario")
        setError(result.error.message)
      }
    } catch {
      const errorMsg = "Ocurrio un error inesperado al eliminar"
      toast.error(errorMsg)
      setError(errorMsg)
    } finally {
      setActionId(null)
      setUserToDelete(null)
    }
  }

  const openDeleteDialog = (id: string) => {
    if (currentUserId && currentUserId === id) return
    setUserToDelete(id)
    setDeleteDialogOpen(true)
  }

  const openBanDialog = (id: string) => {
    if (currentUserId && currentUserId === id) return
    setUserToBan(id)
    setBanDialogOpen(true)
  }

  const handleBan = async () => {
    if (!userToBan) return
    setBanDialogOpen(false)

    setActionId(userToBan)
    setError(null)

    try {
      const result = await onBan(userToBan)

      if (result.ok) {
        toast.success("Usuario baneado exitosamente")
      } else {
        toast.error(result.error.message || "Error al banear usuario")
        setError(result.error.message)
      }
    } catch {
      const errorMsg = "Ocurrio un error inesperado al banear"
      toast.error(errorMsg)
      setError(errorMsg)
    } finally {
      setActionId(null)
      setUserToBan(null)
    }
  }

  const handleUnban = async (id: string) => {
    setActionId(id)
    setError(null)

    try {
      const result = await onUnban(id)

      if (!result.ok) {
        setError(result.error.message)
      }
    } catch {
      setError("Ocurrio un error inesperado al desbanear")
    } finally {
      setActionId(null)
    }
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value)
  }

  const handleRoleChange = (value: string) => {
    setRoleFilter(value)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Usuarios</CardTitle>
          <CardDescription>
            {data.total} usuario{data.total !== 1 ? "s" : ""} registrado
            {data.total !== 1 ? "s" : ""}
          </CardDescription>
        </div>
        <Button asChild>
          <Link href="/user/create">
            <IconPlus size={16} />
            Nuevo usuario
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

        <div className="mb-4 flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <IconSearch className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              type="search"
              placeholder="Buscar por nombre o email..."
              value={searchValue}
              onChange={handleSearchChange}
              className="pl-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={handleRoleChange}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filtrar por rol" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los roles</SelectItem>
              <SelectItem value="admin">Administrador</SelectItem>
              <SelectItem value="standard">Estandar</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {data.items.length === 0 ? (
          <div className="text-muted-foreground py-8 text-center">
            {searchValue.trim() || roleFilter !== "all"
              ? "No se encontraron usuarios con ese criterio de busqueda."
              : "No hay usuarios registrados. Crea el primer usuario."}
          </div>
        ) : (
          <>
            <div className="divide-y">
              {data.items.map((user) => {
                const isSelf = currentUserId && currentUserId === user.id
                return (
                  <div
                    key={user.id}
                    className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3">
                      <div className="bg-muted rounded-lg p-2">
                        <IconUser size={20} className="text-muted-foreground" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{user.name}</span>
                          <Badge variant={getRoleBadgeVariant(user.role)}>
                            {getRoleLabel(user.role)}
                          </Badge>
                          {user.banned && (
                            <Badge variant="destructive" className="text-xs">
                              Baneado
                            </Badge>
                          )}
                        </div>
                        <div className="text-muted-foreground text-sm">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="icon" asChild>
                        <Link href={`/user/${user.id}/edit`}>
                          <IconEdit size={16} />
                        </Link>
                      </Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            disabled={actionId === user.id}
                          >
                            <IconDotsVertical size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => openDeleteDialog(user.id)}
                            className="text-destructive"
                            disabled={Boolean(isSelf)}
                          >
                            <IconTrash size={16} className="mr-2" />
                            Eliminar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {user.banned ? (
                            <DropdownMenuItem onClick={() => handleUnban(user.id)}>
                              Desbanear
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => openBanDialog(user.id)}
                              disabled={Boolean(isSelf)}
                            >
                              <IconBan size={16} className="mr-2" />
                              Banear
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                )
              })}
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

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar usuario</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de eliminar este usuario? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={actionId !== null}>
              {actionId ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Banear usuario</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de banear este usuario? Podrá ser desbaneado más adelante.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleBan} disabled={actionId !== null}>
              {actionId ? "Baneando..." : "Banear"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
