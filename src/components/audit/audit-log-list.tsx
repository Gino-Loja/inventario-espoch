"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pagination } from "@/components/ui/pagination";
import {
  IconSearch,
  IconFilter,
  IconUser,
  IconClock,
  IconLogout,
  IconPlus,
  IconEdit,
  IconTrash,
  IconArrowUp,
  IconDownload,
  IconUpload,
  IconEye,
  IconRefresh,
} from "@tabler/icons-react";

type AuditLog = {
  id: number;
  action: string;
  entityType: string;
  entityId: number | null;
  oldData: Record<string, unknown> | unknown | null;
  newData: Record<string, unknown> | unknown | null;
  description: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  sessionId: string | null;
  requestMethod: string | null;
  requestPath: string | null;
  requestId: string | null;
  success: boolean;
  errorMessage: string | null;
  createdAt: Date | string;
};

type AuditLogListProps = {
  data: AuditLog[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  currentFilters: {
    action: string;
    entityType: string;
    search: string;
    success: string;
    startDate: string;
    endDate: string;
  };
};

const actionConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  CREATE: { label: "Crear", color: "bg-green-500", icon: IconPlus },
  UPDATE: { label: "Actualizar", color: "bg-blue-500", icon: IconEdit },
  DELETE: { label: "Eliminar", color: "bg-red-500", icon: IconTrash },
  LOGIN: { label: "Iniciar sesión", color: "bg-emerald-500", icon: IconUser },
  LOGOUT: { label: "Cerrar sesión", color: "bg-orange-500", icon: IconLogout },
  MOVE: { label: "Mover", color: "bg-purple-500", icon: IconArrowUp },
  ACCESS: { label: "Acceder", color: "bg-gray-500", icon: IconEye },
  EXPORT: { label: "Exportar", color: "bg-teal-500", icon: IconDownload },
  IMPORT: { label: "Importar", color: "bg-cyan-500", icon: IconUpload },
  RESTORE: { label: "Restaurar", color: "bg-amber-500", icon: IconRefresh },
};

const entityConfig: Record<string, string> = {
  item: "Item",
  category: "Categoría",
  location: "Ubicación",
  user: "Usuario",
  session: "Sesión",
  file: "Archivo",
};

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("es-EC", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function truncate(str: string | null, length: number = 50): string {
  if (!str) return "-";
  return str.length > length ? str.substring(0, length) + "..." : str;
}

export function AuditLogList({ data, pagination, currentFilters }: AuditLogListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchValue, setSearchValue] = React.useState(currentFilters.search);

  const createQueryString = React.useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(name, value);
      } else {
        params.delete(name);
      }
      params.set("page", "1");
      return params.toString();
    },
    [searchParams]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchValue) {
      params.set("search", searchValue);
    } else {
      params.delete("search");
    }
    params.set("page", "1");
    router.push(`/logs?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`/logs?${params.toString()}`);
  };

  const handleFilterChange = (filterName: string, value: string) => {
    router.push(`/logs?${createQueryString(filterName, value)}`);
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Logs de Auditoría</h1>
          <p className="text-muted-foreground">
            Registro de todas las acciones realizadas en el sistema
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <IconFilter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <IconSearch className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar en descripción..."
                  className="pl-8"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                />
              </div>
            </div>

            <Select
              value={currentFilters.action || "all"}
              onValueChange={(value) => handleFilterChange("action", value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Acción" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las acciones</SelectItem>
                <SelectItem value="CREATE">Crear</SelectItem>
                <SelectItem value="UPDATE">Actualizar</SelectItem>
                <SelectItem value="DELETE">Eliminar</SelectItem>
                <SelectItem value="LOGIN">Iniciar sesión</SelectItem>
                <SelectItem value="LOGOUT">Cerrar sesión</SelectItem>
                <SelectItem value="MOVE">Mover</SelectItem>
                <SelectItem value="ACCESS">Acceder</SelectItem>
                <SelectItem value="EXPORT">Exportar</SelectItem>
                <SelectItem value="IMPORT">Importar</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={currentFilters.entityType || "all"}
              onValueChange={(value) => handleFilterChange("entityType", value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Entidad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las entidades</SelectItem>
                <SelectItem value="item">Item</SelectItem>
                <SelectItem value="category">Categoría</SelectItem>
                <SelectItem value="location">Ubicación</SelectItem>
                <SelectItem value="user">Usuario</SelectItem>
                <SelectItem value="session">Sesión</SelectItem>
                <SelectItem value="file">Archivo</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={currentFilters.success || "all"}
              onValueChange={(value) => handleFilterChange("success", value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="true">Exitosos</SelectItem>
                <SelectItem value="false">Fallidos</SelectItem>
              </SelectContent>
            </Select>

            <Button type="submit" variant="secondary">
              <IconSearch className="mr-2 h-4 w-4" />
              Buscar
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Registros ({pagination.total.toLocaleString('es-EC')})</CardTitle>
          <CardDescription>
            Página {pagination.page} de {pagination.totalPages.toLocaleString('es-EC')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <IconSearch className="h-12 w-12 mb-4" />
              <p>No se encontraron registros</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.map((log) => {
                const action = actionConfig[log.action] || { label: log.action, color: "bg-gray-500", icon: IconEye };
                const Icon = action.icon;

                return (
                  <div
                    key={log.id}
                    className="flex items-start gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/50"
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${action.color} text-white`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-normal">
                          {entityConfig[log.entityType] || log.entityType}
                        </Badge>
                        <span className="font-medium">{action.label}</span>
                        {log.entityId && (
                          <span className="text-muted-foreground text-sm">
                            ID: {log.entityId}
                          </span>
                        )}
                        {!log.success && (
                          <Badge variant="destructive">Fallido</Badge>
                        )}
                      </div>

                      {log.description && (
                        <p className="text-sm text-muted-foreground">
                          {truncate(log.description, 100)}
                        </p>
                      )}

                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {log.userName && (
                          <span className="flex items-center gap-1">
                            <IconUser className="h-3 w-3" />
                            {log.userName}
                            {log.userEmail && ` (${log.userEmail})`}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <IconClock className="h-3 w-3" />
                          {formatDate(log.createdAt)}
                        </span>
                        {log.ipAddress && (
                          <span className="font-mono">{log.ipAddress}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
