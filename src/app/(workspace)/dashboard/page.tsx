import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Suspense } from "react"
import { IconBox, IconAlertTriangle, IconTrendingUp, IconBuilding, IconCategory } from "@tabler/icons-react"
import { db } from "@/db/db"
import { item } from "@/db/schemas/item-schema"
import { location } from "@/db/schemas/location-schema"
import { category } from "@/db/schemas/category-schema"
import { auditLog } from "@/db/schemas/audit-schema"
import { count, eq, desc, gte, and } from "drizzle-orm"
import DashboardCharts from "@/components/dashboard/dashboard-charts"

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

  const [moveLogs] = await Promise.all([
    db
      .select({ description: auditLog.description })
      .from(auditLog)
      .where(and(
        eq(auditLog.entityType, 'item'),
        eq(auditLog.action, 'MOVE'),
        gte(auditLog.createdAt, thirtyDaysAgo)
      ))
  ])

  const moveMap = new Map<string, number>()
  const locationRegex = /a "([^"]+)"/g
  for (const log of moveLogs) {
    const description = log.description ?? ""
    let locationName = "Sin ubicación"
    const matches = [...description.matchAll(locationRegex)]
    if (matches.length > 0) {
      locationName = matches[matches.length - 1]?.[1] ?? locationName
    }
    moveMap.set(locationName, (moveMap.get(locationName) ?? 0) + 1)
  }

  const movementSeries = Array.from(moveMap.entries())
    .map(([locationName, moves]) => ({ location: locationName, moves }))
    .sort((a, b) => b.moves - a.moves)

  const MAX_LOCATIONS = 6
  const topLocations = movementSeries.slice(0, MAX_LOCATIONS)
  const remainingMoves = movementSeries.slice(MAX_LOCATIONS).reduce((acc, item) => acc + item.moves, 0)
  if (remainingMoves > 0) {
    topLocations.push({ location: "Otros", moves: remainingMoves })
  }

  return {
    totalItems,
    itemsByStatus,
    totalLocations: locationsResult[0]?.total ?? 0,
    totalCategories: categoriesResult[0]?.total ?? 0,
    recentLogs,
    movementSeries: topLocations,
    statusSeries: [
      { key: "bueno" as const, label: "Bueno", value: itemsByStatus.bueno },
      { key: "regular" as const, label: "Regular", value: itemsByStatus.regular },
      { key: "malo" as const, label: "Malo", value: itemsByStatus.malo },
    ],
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

function getActionTone(type: string) {
  switch (type) {
    case "entry":
      return "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30"
    case "exit":
      return "bg-orange-500/15 text-orange-700 ring-orange-500/30"
    case "update":
      return "bg-sky-500/15 text-sky-700 ring-sky-500/30"
    case "move":
      return "bg-amber-500/15 text-amber-700 ring-amber-500/30"
    default:
      return "bg-muted text-muted-foreground ring-border"
  }
}

function ChartsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="h-[320px] rounded-xl border bg-muted/20 animate-pulse" />
      <div className="h-[320px] rounded-xl border bg-muted/20 animate-pulse" />
      <div className="h-[320px] rounded-xl border bg-muted/20 animate-pulse lg:col-span-1" />
    </div>
  )
}

export default async function DashboardPage() {
  const data = await getDashboardData()

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Resumen general del inventario y actividad reciente.
          </p>
        </div>
        <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
          Actualizado:{" "}
          <span className="font-medium text-foreground">
            {new Date().toLocaleDateString("es-EC", { day: "2-digit", month: "long" })}
          </span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500/80 to-sky-200/60" />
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
        <Card className="relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rose-500/80 to-rose-200/60" />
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

      <Suspense fallback={<ChartsSkeleton />}>
        <DashboardCharts statusData={data.statusSeries} activityData={data.movementSeries} />
      </Suspense>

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
              <div className="space-y-3">
                {data.recentLogs.map((log) => {
                  const { label, type } = formatActionLabel(log.action, log.description)
                  return (
                    <div key={log.id} className="flex flex-col gap-2 rounded-lg border bg-muted/20 p-3 sm:flex-row sm:items-center">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ring-1 ${getActionTone(type)}`}>
                        {label}
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{log.entityType.toUpperCase()}</p>
                        <p className="text-sm text-muted-foreground">{log.description || 'Sin detalle'}</p>
                      </div>
                      <div className="sm:ml-auto text-xs text-muted-foreground">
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
            <CardDescription>Metricas clave del inventario</CardDescription>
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
