"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/db/db"
import { item } from "@/db/schemas/item-schema"
import { location } from "@/db/schemas/location-schema"
import { eq } from "drizzle-orm"
import { requirePermission } from "@/data/auth"
import { toActionResult, type ActionResult } from "@/lib/result"
import { ValidationError, DatabaseError } from "@/lib/errors"
import type { ItemStatus } from "@/data/types"

type ImportResult = {
  success: number
  errors: Array<{ row: number; message: string }>
}

type CSVRow = Record<string, string>

const REQUIRED_FIELDS = ["code", "name", "status", "acquisitionDate"]
const OPTIONAL_FIELDS = [
  "oldCode",
  "serialNumber",
  "model",
  "brand",
  "assetType",
  "locationCode",
  "detailLocation",
  "building",
  "floor",
  "area",
  "responsible",
  "quantity",
  "price",
  "insurancePolicy",
]

const VALID_STATUSES: ItemStatus[] = ["Bueno", "Regular", "Malo"]

function parseCSV(csvText: string): CSVRow[] {
  const lines = csvText.trim().split(/\r?\n/)
  if (lines.length < 2) {
    throw new ValidationError("El archivo CSV debe tener al menos una fila de encabezados y una de datos")
  }

  const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""))
  const rows: CSVRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const values: string[] = []
    let currentValue = ""
    let inQuotes = false

    for (const char of line) {
      if (char === '"') {
        inQuotes = !inQuotes
      } else if (char === "," && !inQuotes) {
        values.push(currentValue.trim())
        currentValue = ""
      } else {
        currentValue += char
      }
    }
    values.push(currentValue.trim())

    const row: CSVRow = {}
    headers.forEach((header, index) => {
      row[header] = values[index] ?? ""
    })
    rows.push(row)
  }

  return rows
}

function validateRow(row: CSVRow, rowNumber: number): { valid: boolean; error?: string } {
  for (const field of REQUIRED_FIELDS) {
    if (!row[field] || row[field].trim() === "") {
      return { valid: false, error: `Campo requerido '${field}' esta vacio` }
    }
  }

  if (!VALID_STATUSES.includes(row.status as ItemStatus)) {
    return { valid: false, error: `Estado invalido '${row.status}'. Valores permitidos: Bueno, Regular, Malo` }
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(row.acquisitionDate)) {
    return { valid: false, error: `Formato de fecha invalido '${row.acquisitionDate}'. Use YYYY-MM-DD` }
  }

  if (row.quantity && isNaN(parseInt(row.quantity))) {
    return { valid: false, error: `Cantidad invalida '${row.quantity}'` }
  }

  if (row.price && isNaN(parseFloat(row.price))) {
    return { valid: false, error: `Precio invalido '${row.price}'` }
  }

  return { valid: true }
}

export async function importItemsFromCSV(csvText: string): Promise<ActionResult<ImportResult>> {
  try {
    await requirePermission("item", ["create"])

    let rows: CSVRow[]
    try {
      rows = parseCSV(csvText)
    } catch (error) {
      if (error instanceof ValidationError) {
        return toActionResult({ ok: false, error })
      }
      return toActionResult({
        ok: false,
        error: new ValidationError("Error al parsear el archivo CSV"),
      })
    }

    if (rows.length === 0) {
      return toActionResult({
        ok: false,
        error: new ValidationError("El archivo CSV no contiene datos"),
      })
    }

    const locationCodes = new Map<string, number>()
    const locations = await db.select().from(location)
    for (const loc of locations) {
      if (loc.code) {
        locationCodes.set(loc.code, loc.id)
      }
    }

    const existingCodes = new Set<string>()
    const existingItems = await db.select({ code: item.code }).from(item)
    for (const i of existingItems) {
      existingCodes.add(i.code)
    }

    const result: ImportResult = {
      success: 0,
      errors: [],
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const rowNumber = i + 2

      const validation = validateRow(row, rowNumber)
      if (!validation.valid) {
        result.errors.push({ row: rowNumber, message: validation.error! })
        continue
      }

      if (existingCodes.has(row.code)) {
        result.errors.push({ row: rowNumber, message: `Ya existe un item con codigo '${row.code}'` })
        continue
      }

      let locationId: number | null = null
      if (row.locationCode) {
        locationId = locationCodes.get(row.locationCode) ?? null
        if (!locationId) {
          result.errors.push({ row: rowNumber, message: `Ubicacion con codigo '${row.locationCode}' no encontrada` })
          continue
        }
      }

      try {
        await db.insert(item).values({
          code: row.code.trim(),
          oldCode: row.oldCode?.trim() || null,
          name: row.name.trim(),
          serialNumber: row.serialNumber?.trim() || null,
          model: row.model?.trim() || null,
          brand: row.brand?.trim() || null,
          assetType: row.assetType?.trim() || null,
          locationId,
          detailLocation: row.detailLocation?.trim() || null,
          building: row.building?.trim() || null,
          floor: row.floor?.trim() || null,
          area: row.area?.trim() || null,
          responsible: row.responsible?.trim() || null,
          status: row.status as ItemStatus,
          quantity: row.quantity ? parseInt(row.quantity) : 1,
          acquisitionDate: new Date(row.acquisitionDate),
          price: row.price?.trim() || null,
          insurancePolicy: row.insurancePolicy?.trim() || null,
        })

        existingCodes.add(row.code)
        result.success++
      } catch (error) {
        result.errors.push({
          row: rowNumber,
          message: `Error al insertar: ${error instanceof Error ? error.message : "Error desconocido"}`,
        })
      }
    }

    revalidatePath("/items")
    return toActionResult({ ok: true, data: result })
  } catch (error) {
    if (error instanceof ValidationError) {
      return toActionResult({ ok: false, error })
    }
    return toActionResult({
      ok: false,
      error: new DatabaseError("Error al importar items", error),
    })
  }
}

export async function getSampleCSV(): Promise<string> {
  const headers = [
    "code",
    "name",
    "status",
    "acquisitionDate",
    "oldCode",
    "serialNumber",
    "model",
    "brand",
    "assetType",
    "locationCode",
    "detailLocation",
    "building",
    "floor",
    "area",
    "responsible",
    "quantity",
    "price",
    "insurancePolicy",
  ]

  const sampleRow = [
    "ITEM-001",
    "Computadora de Escritorio",
    "Bueno",
    "2024-01-15",
    "OLD-001",
    "SN123456",
    "OptiPlex 7090",
    "Dell",
    "Equipo de Computacion",
    "LOC-001",
    "Oficina 101",
    "Edificio Principal",
    "1",
    "Administracion",
    "Juan Perez",
    "1",
    "1500.00",
    "POL-2024-001",
  ]

  return `${headers.join(",")}\n${sampleRow.join(",")}`
}
