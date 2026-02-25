import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconBox, IconArrowUp, IconArrowDown, IconAlertTriangle, IconTrendingUp, IconBuilding, IconCategory } from "@tabler/icons-react"
import { db } from "@/db/db"
import { item } from "@/db/schemas/item-schema"
import { location } from "@/db/schemas/location-schema"
import { category } from "@/db/schemas/category-schema"
import { auditLog } from "@/db/schemas/audit-schema"
import { count, eq, desc, gte, and } from "drizzle-orm"

async function getDashboardData() {
  const [[totalItemsResult], statusResults, locationsResult, categoriesResult, recentLogs] = await Promise.all([
    db.select({ total: count() }).from(item),
    db.select({ status: item.status, count: count() }).from(item).groupBy(item.status),
    db.select({ total: count() }).from(location),
    db.select({ total: count() }).from(category),
    db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(5)
  ])

  const totalItems = totalItemsResult?.total ?? 0
  const itemsByStatus = {
    bueno: statusResults.find((r) => r.status === 'Bueno')?.count ?? 0,
    regular: statusResults.find((r) => r.status === 'Regular')?.count ?? 0,
    malo: statusResults.find((r) => r.status === 'Malo')?.count ?? 0,
  }

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

  const [entriesResult, exitsResult] = await Promise.all([
    db.select({ total: count() }).from(auditLog).where(and(
      eq(auditLog.entityType, 'item'),
      eq(auditLog.action, 'CREATE'),
      gte(auditLog.createdAt, thirtyDaysAgo)
    )),
    db.select({ total: count() }).from(auditLog).where(and(
      eq(auditLog.entityType, 'item'),
      eq(auditLog.action, 'DELETE'),
      gte(auditLog.createdAt, thirtyDaysAgo)
    ))
  ])

  return {
    totalItems,
    itemsByStatus,
    totalLocations: locationsResult[0]?.total ?? 0,
    totalCategories: categoriesResult[0]?.total ?? 0,
    entriesLast30Days: entriesResult[0]?.total ?? 0,
    exitsLast30Days: exitsResult[0]?.total ?? 0,
    recentLogs,
  }
}

function formatActionLabel(action: string, description: string | null): { label: string; type: string } {
  switch (action) {
    case 'CREATE':
      return { label: 'Creación', type: 'entry' }
    case 'UPDATE':
      return { label: 'Actualización', type: 'update' }
    case 'DELETE':
      return { label: 'Eliminación', type: 'exit' }
    case 'MOVE':
      return { label: 'Movimiento', type: 'move' }
    case 'LOGIN':
      return { label: 'Inicio de sesión', type: 'info' }
    default:
      return { label: description || action, type: 'info' }
  }
}

export default async function DashboardPage() {
  const data = await getDashboardData()

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <IconBox className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.totalItems.toLocaleString('es-EC')}</div>
            <p className="text-xs text-muted-foreground">
              {data.itemsByStatus.bueno} buenos, {data.itemsByStatus.regular} regulares, {data.itemsByStatus.malo} malos
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Entradas</CardTitle>
            <IconArrowUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{data.entriesLast30Days}</div>
            <p className="text-xs text-muted-foreground">
              Ultimos 30 dias
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Salidas</CardTitle>
            <IconArrowDown className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">-{data.exitsLast30Days}</div>
            <p className="text-xs text-muted-foreground">
              Ultimos 30 dias
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estado Malo</CardTitle>
            <IconAlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{data.itemsByStatus.malo}</div>
            <p className="text-xs text-muted-foreground">
              Items en mal estado
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Actividad Reciente</CardTitle>
            <CardDescription>
              Ultimas acciones en el sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.recentLogs.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4">No hay actividad reciente</p>
            ) : (
              <div className="space-y-4">
                {data.recentLogs.map((log) => {
                  const { label, type } = formatActionLabel(log.action, log.description)
                  return (
                    <div key={log.id} className="flex items-center">
                      <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">{log.entityType.toUpperCase()}</p>
                        <p className="text-sm text-muted-foreground">{label} - {log.description || 'Sin detalle'}</p>
                      </div>
                      <div className="ml-auto text-xs text-muted-foreground">
                        {new Date(log.createdAt).toLocaleString('es-EC', { 
                          day: '2-digit', 
                          month: '2-digit', 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconTrendingUp className="h-5 w-5" />
              Resumen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <IconBox className="h-5 w-5 text-muted-foreground" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Total Items</p>
                    <p className="text-2xl font-bold">{data.totalItems}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <IconBuilding className="h-5 w-5 text-muted-foreground" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Ubicaciones</p>
                    <p className="text-2xl font-bold">{data.totalLocations}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <IconCategory className="h-5 w-5 text-muted-foreground" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Categorias</p>
                    <p className="text-2xl font-bold">{data.totalCategories}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
