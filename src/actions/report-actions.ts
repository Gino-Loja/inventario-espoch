"use server"

import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib"
import { getDataQualityCounts, getInventoryByLocationReport, listItemsForReport, listItemsWithDataGaps } from "@/data/item-dto"
import { getAuditLogs } from "@/audit/audit.service"
import { getLocationById } from "@/data/location-dto"
import { getCategoryById } from "@/data/category-dto"
import { logExport } from "@/audit/audit.helpers"
import { toActionResult, type ActionResult } from "@/lib/result"
import type { ItemListFilters, ItemStatus } from "@/data/types"

type InventoryReportPayload = {
  pdfBase64: string
  filename: string
  count: number
}

type OperativoReportPayload = {
  pdfBase64: string
  filename: string
}

type OperativoReportFilters = {
  startDate?: string
  endDate?: string
}

type ReportSummary = {
  total: number
  bueno: number
  regular: number
  malo: number
}

const COLUMN_WIDTHS = [45, 110, 45, 35, 65, 65, 85, 65]
const COLUMN_HEADERS = [
  "Codigo",
  "Nombre",
  "Estado",
  "Cant.",
  "Ubicacion",
  "Categoria",
  "Responsable",
  "Fecha",
]

function formatDate(value: Date): string {
  return value.toISOString().slice(0, 10)
}

function formatFilters(filters?: ItemListFilters): string | undefined {
  if (!filters) return undefined
  const parts: string[] = []
  if (filters.search) parts.push(`Busqueda: ${filters.search}`)
  if (filters.status) parts.push(`Estado: ${filters.status}`)
  if (filters.locationId) parts.push(`Ubicacion ID: ${filters.locationId}`)
  if (filters.categoryId) parts.push(`Categoria ID: ${filters.categoryId}`)
  return parts.length > 0 ? parts.join(" | ") : undefined
}

function getSummary(statuses: ItemStatus[]): ReportSummary {
  return {
    total: statuses.length,
    bueno: statuses.filter((s) => s === "Bueno").length,
    regular: statuses.filter((s) => s === "Regular").length,
    malo: statuses.filter((s) => s === "Malo").length,
  }
}

function truncateText(text: string, maxWidth: number, font: PDFFont, size: number) {
  if (font.widthOfTextAtSize(text, size) <= maxWidth) return text
  let trimmed = text
  while (trimmed.length > 0 && font.widthOfTextAtSize(`${trimmed}…`, size) > maxWidth) {
    trimmed = trimmed.slice(0, -1)
  }
  return `${trimmed}…`
}

function wrapText(text: string, maxWidth: number, font: PDFFont, size: number, maxLines = 2) {
  const words = text.split(" ")
  const lines: string[] = []
  let current = ""

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length === maxLines - 1) break
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  if (lines.length === maxLines) {
    const last = lines[maxLines - 1]
    if (font.widthOfTextAtSize(last, size) > maxWidth) {
      lines[maxLines - 1] = truncateText(last, maxWidth, font, size)
    }
  }

  return lines
}

function formatPercent(value: number, total: number): string {
  if (!total) return "0%"
  return `${((value / total) * 100).toFixed(1)}%`
}

function formatDateTime(value: Date | string): string {
  const d = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("es-EC", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d)
}

async function resolveFilterNames(filters?: ItemListFilters): Promise<Record<string, string>> {
  const names: Record<string, string> = {}
  if (filters?.locationId) {
    const location = await getLocationById(filters.locationId)
    if (location.ok) names.location = location.data.name
  }
  if (filters?.categoryId) {
    const category = await getCategoryById(filters.categoryId)
    if (category.ok) names.category = category.data.name
  }
  return names
}

export async function generateInventoryReportPdf(
  filters?: ItemListFilters
): Promise<ActionResult<InventoryReportPayload>> {
  const result = await listItemsForReport(filters)
  if (!result.ok) {
    return toActionResult(result)
  }

  const items = result.data
  const summary = getSummary(items.map((item) => item.status))
  const filterNames = await resolveFilterNames(filters)

  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const margin = 40
  const pageWidth = 595.28
  const pageHeight = 841.89
  const lineHeight = 12
  const headerSize = 15
  const textSize = 9
  const headerTextSize = 8
  const tableRowPadding = 4
  const summaryHeaderGap = 8
  const tableHeaderFill = rgb(0.96, 0.96, 0.96)
  const gridColor = rgb(0.7, 0.7, 0.7)

  let page = pdfDoc.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  const drawText = (text: string, x: number, size = textSize, bold = false, color = rgb(0, 0, 0)) => {
    page.drawText(text, {
      x,
      y,
      size,
      font: bold ? fontBold : font,
      color,
    })
  }

  const drawLine = (x1: number, x2: number) => {
    page.drawLine({
      start: { x: x1, y: y },
      end: { x: x2, y: y },
      thickness: 1,
      color: gridColor,
    })
  }

  const drawBox = (x: number, top: number, width: number, height: number) => {
    page.drawRectangle({
      x,
      y: top - height,
      width,
      height,
      borderColor: gridColor,
      borderWidth: 1,
      color: rgb(1, 1, 1),
    })
  }

  const drawSummaryHeader = () => {
    drawText("Reporte de Inventario Actual", margin, headerSize, true)
    y -= headerSize + 8

    drawText(`Generado: ${new Date().toLocaleString("es-EC")}`, margin, 9)
    y -= lineHeight

    const filterParts: string[] = []
    if (filters?.search) filterParts.push(`Busqueda: ${filters.search}`)
    if (filters?.status) filterParts.push(`Estado: ${filters.status}`)
    if (filters?.locationId) {
      filterParts.push(`Ubicacion: ${filterNames.location ?? filters.locationId}`)
    }
    if (filters?.categoryId) {
      filterParts.push(`Categoria: ${filterNames.category ?? filters.categoryId}`)
    }
    if (filterParts.length > 0) {
      drawText(`Filtros: ${filterParts.join(" | ")}`, margin, 9)
      y -= lineHeight
    }

    const summaryTop = y
    const leftWidth = 210
    const rightWidth = 210
    const boxHeight = 80
    const leftX = margin
    const rightX = pageWidth - margin - rightWidth

    drawBox(leftX, summaryTop, leftWidth, boxHeight)
    drawBox(rightX, summaryTop, rightWidth, boxHeight)

    drawText("Total Articulos:", leftX + 10, 10, true)
    const totalText = summary.total.toString()
    const totalSize = 24
    page.drawText(totalText, {
      x: leftX + 10,
      y: summaryTop - 48 - summaryHeaderGap,
      size: totalSize,
      font: fontBold,
      color: rgb(0.2, 0.5, 0.2),
    })

    drawText("Estado de Activos:", rightX + 10, 10, true)
    const statusY = summaryTop - 24 - summaryHeaderGap
    const drawStatus = (label: string, value: number, color: { r: number; g: number; b: number }, offset: number) => {
      const bulletX = rightX + 12
      const textX = rightX + 26
      page.drawCircle({
        x: bulletX,
        y: statusY - offset,
        size: 3,
        color: rgb(color.r, color.g, color.b),
      })
      page.drawText(`${label}: ${value}`, {
        x: textX,
        y: statusY - offset - 3,
        size: 8,
        font,
        color: rgb(0.1, 0.1, 0.1),
      })
    }
    drawStatus("Bueno", summary.bueno, { r: 0.2, g: 0.6, b: 0.3 }, 0)
    drawStatus("Regular", summary.regular, { r: 0.8, g: 0.6, b: 0.1 }, 14)
    drawStatus("Malo", summary.malo, { r: 0.75, g: 0.2, b: 0.2 }, 28)

    y = summaryTop - boxHeight - 14
  }

  const drawTableHeader = () => {
    const tableTop = y
    const tableHeight = lineHeight + tableRowPadding * 2
    const tableWidth = COLUMN_WIDTHS.reduce((a, b) => a + b, 0)

    page.drawRectangle({
      x: margin,
      y: tableTop - tableHeight,
      width: tableWidth,
      height: tableHeight,
      color: tableHeaderFill,
      borderColor: gridColor,
      borderWidth: 1,
    })

    let x = margin
    for (let i = 0; i < COLUMN_HEADERS.length; i++) {
      const header = COLUMN_HEADERS[i]
      page.drawText(header, {
        x: x + 4,
        y: tableTop - tableRowPadding - headerTextSize,
        size: headerTextSize,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      })
      x += COLUMN_WIDTHS[i]
      if (i < COLUMN_HEADERS.length - 1) {
        page.drawLine({
          start: { x, y: tableTop },
          end: { x, y: tableTop - tableHeight },
          thickness: 1,
          color: gridColor,
        })
      }
    }
    y -= tableHeight
  }

  const drawHeader = () => {
    drawSummaryHeader()
    drawTableHeader()
    y -= 6
  }

  const ensureSpace = () => {
    if (y < margin + lineHeight * 2) {
      page = pdfDoc.addPage([pageWidth, pageHeight])
      y = pageHeight - margin
      drawHeader()
    }
  }

  drawHeader()

  for (const item of items) {
    ensureSpace()
    const rowTop = y
    let x = margin
    const values = [
      item.code,
      item.name,
      item.status,
      item.quantity.toString(),
      item.locationName ?? "-",
      item.categoryName ?? "-",
      item.responsible ?? "-",
      formatDate(item.acquisitionDate),
    ]

    const responsibleIndex = 6
    const responsibleWidth = COLUMN_WIDTHS[responsibleIndex] - 4
    const responsibleLines = wrapText(values[responsibleIndex], responsibleWidth, font, textSize, 2)
    const rowLines = Math.max(1, responsibleLines.length)
    const rowHeight = lineHeight * rowLines + tableRowPadding * 2
    const textHeight = font.heightAtSize(textSize, { descender: false })
    const blockHeight = lineHeight * (rowLines - 1) + textHeight
    const firstBaseline = rowTop - (rowHeight - blockHeight) / 2 - textHeight

    values.forEach((value, index) => {
      const width = COLUMN_WIDTHS[index] - 4
      if (index === 2) {
        x += COLUMN_WIDTHS[index]
        return
      }
      if (index === responsibleIndex) {
        responsibleLines.forEach((line, lineIndex) => {
          page.drawText(line, {
            x: x + 4,
            y: firstBaseline - lineIndex * lineHeight,
            size: textSize,
            font,
            color: rgb(0, 0, 0),
          })
        })
      } else {
        const text = truncateText(value, width, font, textSize)
        page.drawText(text, {
          x: x + 4,
          y: firstBaseline,
          size: textSize,
          font,
          color: rgb(0, 0, 0),
        })
      }
      x += COLUMN_WIDTHS[index]
    })
    page.drawRectangle({
      x: margin,
      y: rowTop - rowHeight,
      width: COLUMN_WIDTHS.reduce((a, b) => a + b, 0),
      height: rowHeight,
      borderColor: gridColor,
      borderWidth: 1,
    })

    // Draw vertical grid lines
    let lineX = margin
    for (let i = 0; i < COLUMN_WIDTHS.length - 1; i++) {
      lineX += COLUMN_WIDTHS[i]
      page.drawLine({
        start: { x: lineX, y: rowTop },
        end: { x: lineX, y: rowTop - rowHeight },
        thickness: 1,
        color: gridColor,
      })
    }

    // Status pill
    const statusIndex = 2
    const statusValue = values[statusIndex]
    const statusX = margin + COLUMN_WIDTHS.slice(0, statusIndex).reduce((a, b) => a + b, 0) + 6
    const statusCenterY = rowTop - rowHeight / 2
    const statusWidth = COLUMN_WIDTHS[statusIndex] - 12
    const statusHeight = 11
    const statusColors = {
      Bueno: rgb(0.2, 0.6, 0.3),
      Regular: rgb(0.85, 0.65, 0.15),
      Malo: rgb(0.75, 0.2, 0.2),
    }
    const pillColor = statusColors[statusValue as keyof typeof statusColors] ?? rgb(0.5, 0.5, 0.5)
    const statusPillY = statusCenterY - statusHeight / 2
    page.drawRectangle({
      x: statusX,
      y: statusPillY,
      width: statusWidth,
      height: statusHeight,
      color: pillColor,
    })
    page.drawText(statusValue.toUpperCase(), {
      x: statusX + 6,
      y: statusPillY + (statusHeight - 6.5) / 2 + 1,
      size: 6.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    })

    y -= rowHeight
  }

  const pdfBytes = await pdfDoc.save()
  const pdfBase64 = Buffer.from(pdfBytes).toString("base64")
  const filename = `reporte-inventario-${new Date().toISOString().slice(0, 10)}.pdf`

  await logExport("item", items.length, formatFilters(filters))

  return {
    ok: true,
    data: {
      pdfBase64,
      filename,
      count: items.length,
    },
  }
}

export async function generateOperativoReportPdf(
  filters?: OperativoReportFilters
): Promise<ActionResult<OperativoReportPayload>> {
  const inventoryResult = await getInventoryByLocationReport()
  if (!inventoryResult.ok) {
    return toActionResult(inventoryResult)
  }

  const dataQualityResult = await getDataQualityCounts()
  if (!dataQualityResult.ok) {
    return toActionResult(dataQualityResult)
  }

  const dataGapsResult = await listItemsWithDataGaps(50)
  if (!dataGapsResult.ok) {
    return toActionResult(dataGapsResult)
  }

  const startDate = filters?.startDate ? new Date(filters.startDate) : undefined
  const endDate = filters?.endDate ? new Date(filters.endDate) : undefined

  const moveLogsResult = await getAuditLogs(
    {
      action: "MOVE",
      entityType: "item",
      startDate,
      endDate,
    },
    1,
    50
  )

  const inventoryByLocation = inventoryResult.data
  const dataQuality = dataQualityResult.data
  const dataGaps = dataGapsResult.data
  const moveLogs = moveLogsResult.items

  const pdfDoc = await PDFDocument.create()
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const margin = 40
  const pageWidth = 595.28
  const pageHeight = 841.89
  const lineHeight = 14
  const contentWidth = pageWidth - margin * 2
  const headerFill = rgb(0.96, 0.96, 0.96)
  const gridColor = rgb(0.7, 0.7, 0.7)
  const headerTextSize = 8
  const tableTextSize = 8
  const tableRowHeight = 16

  let page = pdfDoc.addPage([pageWidth, pageHeight])
  let y = pageHeight - margin

  const ensureSpace = (lines = 1) => {
    if (y - lineHeight * lines < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight])
      y = pageHeight - margin
    }
  }

  const drawLine = (text: string, size = 10, bold = false) => {
    const lines = wrapText(text, contentWidth, bold ? fontBold : font, size, 6)
    for (const line of lines) {
      ensureSpace(1)
      page.drawText(line, {
        x: margin,
        y,
        size,
        font: bold ? fontBold : font,
        color: rgb(0, 0, 0),
      })
      y -= lineHeight
    }
  }

  const drawTableHeader = (headers: string[], widths: number[]) => {
    ensureSpace(2)
    const tableTop = y
    page.drawRectangle({
      x: margin,
      y: tableTop - tableRowHeight,
      width: widths.reduce((a, b) => a + b, 0),
      height: tableRowHeight,
      color: headerFill,
      borderColor: gridColor,
      borderWidth: 1,
    })

    let x = margin
    headers.forEach((header, index) => {
      page.drawText(header, {
        x: x + 4,
        y: tableTop - 11,
        size: headerTextSize,
        font: fontBold,
        color: rgb(0.1, 0.1, 0.1),
      })
      x += widths[index]
      if (index < headers.length - 1) {
        page.drawLine({
          start: { x, y: tableTop },
          end: { x, y: tableTop - tableRowHeight },
          thickness: 1,
          color: gridColor,
        })
      }
    })
    y -= tableRowHeight
  }

  const drawTableRow = (values: string[], widths: number[]) => {
    ensureSpace(2)
    const rowTop = y
    page.drawRectangle({
      x: margin,
      y: rowTop - tableRowHeight,
      width: widths.reduce((a, b) => a + b, 0),
      height: tableRowHeight,
      borderColor: gridColor,
      borderWidth: 1,
    })

    let x = margin
    values.forEach((value, index) => {
      const maxWidth = widths[index] - 8
      const text = truncateText(value, maxWidth, font, tableTextSize)
      page.drawText(text, {
        x: x + 4,
        y: rowTop - 11,
        size: tableTextSize,
        font,
        color: rgb(0, 0, 0),
      })
      x += widths[index]
      if (index < values.length - 1) {
        page.drawLine({
          start: { x, y: rowTop },
          end: { x, y: rowTop - tableRowHeight },
          thickness: 1,
          color: gridColor,
        })
      }
    })
    y -= tableRowHeight
  }

  const drawSectionTitle = (text: string) => {
    ensureSpace(2)
    page.drawText(text, {
      x: margin,
      y,
      size: 12,
      font: fontBold,
      color: rgb(0, 0, 0),
    })
    y -= lineHeight
  }

  drawLine("Reporte Operativo", 16, true)
  drawLine(`Generado: ${new Date().toLocaleString("es-EC")}`, 9)

  if (filters?.startDate || filters?.endDate) {
    drawLine(`Rango movimientos: ${filters.startDate ?? "-"} a ${filters.endDate ?? "-"}`, 9)
  }

  y -= 6

  drawSectionTitle("Inventario por ubicación")
  if (inventoryByLocation.length === 0) {
    drawLine("Sin datos disponibles.")
  } else {
    const headers = ["Ubicación", "Total", "Bueno", "Regular", "Malo"]
    const widths = [220, 60, 60, 60, 60]
    drawTableHeader(headers, widths)
    inventoryByLocation.forEach((row) => {
      drawTableRow(
        [
          row.locationName ?? "Sin ubicación",
          row.total.toString(),
          row.bueno.toString(),
          row.regular.toString(),
          row.malo.toString(),
        ],
        widths
      )
    })
  }

  y -= 4
  drawSectionTitle("Calidad de datos")
  {
    const headers = ["Métrica", "Valor"]
    const widths = [260, 200]
    drawTableHeader(headers, widths)
    drawTableRow([`Total items`, dataQuality.total.toString()], widths)
    drawTableRow(
      [
        "Sin ubicación",
        `${dataQuality.missingLocation} (${formatPercent(dataQuality.missingLocation, dataQuality.total)})`,
      ],
      widths
    )
    drawTableRow(
      [
        "Sin categoría",
        `${dataQuality.missingCategory} (${formatPercent(dataQuality.missingCategory, dataQuality.total)})`,
      ],
      widths
    )
    drawTableRow(
      [
        "Sin responsable",
        `${dataQuality.missingResponsible} (${formatPercent(dataQuality.missingResponsible, dataQuality.total)})`,
      ],
      widths
    )
  }

  y -= 4
  drawSectionTitle("Items con datos incompletos")
  if (dataGaps.length === 0) {
    drawLine("No hay items con datos incompletos.")
  } else {
    const headers = ["Código", "Nombre", "Ubicación", "Categoría", "Responsable"]
    const widths = [70, 170, 90, 90, 90]
    drawTableHeader(headers, widths)
    dataGaps.forEach((row) => {
      const locationLabel = row.locationName ?? "Falta"
      const categoryLabel = row.categoryName ?? "Falta"
      const responsibleLabel = row.responsible && row.responsible.trim() ? row.responsible : "Falta"
      drawTableRow(
        [row.code, row.name, locationLabel, categoryLabel, responsibleLabel],
        widths
      )
    })
  }

  y -= 4
  drawSectionTitle("Historial de movimientos")
  if (moveLogs.length === 0) {
    drawLine("No hay movimientos en el rango seleccionado.")
  } else {
    const headers = ["Fecha", "Usuario", "Detalle", "Estado"]
    const widths = [110, 140, 200, 70]
    drawTableHeader(headers, widths)
    moveLogs.forEach((log) => {
      const userLabel = log.userName ? `${log.userName}${log.userEmail ? ` (${log.userEmail})` : ""}` : "Sistema"
      const statusLabel = log.success ? "Exitoso" : "Fallido"
      drawTableRow(
        [
          formatDateTime(log.createdAt),
          userLabel,
          log.description ?? "-",
          statusLabel,
        ],
        widths
      )
    })
  }

  const pdfBytes = await pdfDoc.save()
  const pdfBase64 = Buffer.from(pdfBytes).toString("base64")
  const filename = `reporte-operativo-${new Date().toISOString().slice(0, 10)}.pdf`

  await logExport("item", dataQuality.total, "Reporte operativo")

  return {
    ok: true,
    data: {
      pdfBase64,
      filename,
    },
  }
}
