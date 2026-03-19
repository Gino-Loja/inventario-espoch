"use client"

import * as React from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { IconDownload, IconLoader2 } from "@tabler/icons-react"
import { generateOperativoReportPdf } from "@/actions/report-actions"
import type { InventoryByLocationRow, DataQualityCounts, DataGapItemRow } from "@/data/types"

type MoveLog = {
  id: number
  description: string | null
  userName: string | null
  userEmail: string | null
  createdAt: Date | string
  success: boolean
}

type OperativoReportProps = {
  inventoryByLocation: InventoryByLocationRow[]
  dataQuality: DataQualityCounts
  dataGaps: DataGapItemRow[]
  moveLogs: MoveLog[]
  moveLogFilters: {
    startDate: string
    endDate: string
  }
}

function formatPercent(value: number, total: number): string {
  if (!total) return "0%"
  return `${((value / total) * 100).toFixed(1)}%`
}

function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  return new Intl.DateTimeFormat("es-EC", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}

function renderMissingValue(value: string | null): string {
  if (value === null || value.trim() === "") return "Falta"
  return value
}

export function OperativoReport({
  inventoryByLocation,
  dataQuality,
  dataGaps,
  moveLogs,
  moveLogFilters,
}: OperativoReportProps) {
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const handleExport = async () => {
    setIsGenerating(true)
    setError(null)

    try {
      const response = await generateOperativoReportPdf({
        startDate: moveLogFilters.startDate || undefined,
        endDate: moveLogFilters.endDate || undefined,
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

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reporte Operativo</h1>
          <p className="text-muted-foreground">
            Consolidado de inventario, calidad de datos y movimientos recientes.
          </p>
        </div>
        <div>
          <Button onClick={handleExport} disabled={isGenerating}>
            {isGenerating ? (
              <IconLoader2 size={16} className="animate-spin" />
            ) : (
              <IconDownload size={16} />
            )}
            Descargar PDF
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Inventario por ubicación</CardTitle>
          <CardDescription>
            Totales y distribución por estado.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {inventoryByLocation.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center">
              No hay datos para mostrar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 text-left font-medium">Ubicación</th>
                    <th className="py-2 text-right font-medium">Total</th>
                    <th className="py-2 text-right font-medium">Bueno</th>
                    <th className="py-2 text-right font-medium">Regular</th>
                    <th className="py-2 text-right font-medium">Malo</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {inventoryByLocation.map((row) => (
                    <tr key={`${row.locationId ?? "none"}`}>
                      <td className="py-2">
                        {row.locationName ?? "Sin ubicación"}
                      </td>
                      <td className="py-2 text-right">{row.total}</td>
                      <td className="py-2 text-right">
                        {row.bueno} ({formatPercent(row.bueno, row.total)})
                      </td>
                      <td className="py-2 text-right">
                        {row.regular} ({formatPercent(row.regular, row.total)})
                      </td>
                      <td className="py-2 text-right">
                        {row.malo} ({formatPercent(row.malo, row.total)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Calidad de datos</CardTitle>
          <CardDescription>
            Items con campos críticos incompletos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Sin ubicación</div>
              <div className="mt-1 text-2xl font-semibold">
                {dataQuality.missingLocation}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatPercent(dataQuality.missingLocation, dataQuality.total)} del total
              </div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Sin categoría</div>
              <div className="mt-1 text-2xl font-semibold">
                {dataQuality.missingCategory}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatPercent(dataQuality.missingCategory, dataQuality.total)} del total
              </div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Sin responsable</div>
              <div className="mt-1 text-2xl font-semibold">
                {dataQuality.missingResponsible}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatPercent(dataQuality.missingResponsible, dataQuality.total)} del total
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Items con datos incompletos</CardTitle>
          <CardDescription>
            Se muestran los 50 más recientes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {dataGaps.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center">
              No hay items con datos incompletos.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 text-left font-medium">Código</th>
                    <th className="py-2 text-left font-medium">Nombre</th>
                    <th className="py-2 text-left font-medium">Ubicación</th>
                    <th className="py-2 text-left font-medium">Categoría</th>
                    <th className="py-2 text-left font-medium">Responsable</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {dataGaps.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 font-mono">{row.code}</td>
                      <td className="py-2">{row.name}</td>
                      <td className="py-2">
                        {renderMissingValue(row.locationName)}
                      </td>
                      <td className="py-2">
                        {renderMissingValue(row.categoryName)}
                      </td>
                      <td className="py-2">
                        {renderMissingValue(row.responsible)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial de movimientos</CardTitle>
          <CardDescription>
            Acciones de movimiento registradas en auditoría.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form method="get" className="flex flex-wrap gap-3">
            <div className="min-w-[180px]">
              <label className="text-xs text-muted-foreground">Desde</label>
              <Input name="startDate" type="date" defaultValue={moveLogFilters.startDate} />
            </div>
            <div className="min-w-[180px]">
              <label className="text-xs text-muted-foreground">Hasta</label>
              <Input name="endDate" type="date" defaultValue={moveLogFilters.endDate} />
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="secondary">
                Filtrar
              </Button>
            </div>
          </form>

          {moveLogs.length === 0 ? (
            <div className="text-muted-foreground py-6 text-center">
              No hay movimientos en el rango seleccionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground border-b">
                  <tr>
                    <th className="py-2 text-left font-medium">Fecha</th>
                    <th className="py-2 text-left font-medium">Usuario</th>
                    <th className="py-2 text-left font-medium">Detalle</th>
                    <th className="py-2 text-left font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {moveLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2">{formatDateTime(log.createdAt)}</td>
                      <td className="py-2">
                        {log.userName ?? "Sistema"}
                        {log.userEmail ? ` (${log.userEmail})` : ""}
                      </td>
                      <td className="py-2">{log.description ?? "-"}</td>
                      <td className="py-2">
                        {log.success ? "Exitoso" : "Fallido"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
