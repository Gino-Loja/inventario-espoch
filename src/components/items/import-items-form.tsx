"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconDownload, IconUpload, IconLoader2, IconAlertCircle, IconCheck } from "@tabler/icons-react"
import { importItemsFromCSV, getSampleCSV } from "@/actions/import-items-action"
import type { ActionResult } from "@/lib/result"

type ImportResult = {
  success: number
  errors: Array<{ row: number; message: string }>
}

export function ImportItemsForm() {
  const router = useRouter()
  const [file, setFile] = React.useState<File | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)
  const [result, setResult] = React.useState<ImportResult | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (!selectedFile.name.endsWith(".csv")) {
        setError("Por favor selecciona un archivo CSV")
        return
      }
      setFile(selectedFile)
      setError(null)
      setResult(null)
    }
  }

  const handleDownloadSample = async () => {
    setIsDownloading(true)
    try {
      const csvContent = await getSampleCSV()
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "plantilla-items.csv"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch {
      setError("Error al descargar la plantilla")
    } finally {
      setIsDownloading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      setError("Por favor selecciona un archivo")
      return
    }

    setIsLoading(true)
    setError(null)
    setResult(null)

    try {
      const text = await file.text()
      const response: ActionResult<ImportResult> = await importItemsFromCSV(text)

      if (!response.ok) {
        setError(response.error.message)
        return
      }

      setResult(response.data)
      
      if (response.data.success > 0) {
        router.refresh()
      }
    } catch {
      setError("Error al procesar el archivo")
    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setResult(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Importar Items desde CSV</CardTitle>
        <CardDescription>
          Sube un archivo CSV con los items que deseas importar. Descarga la plantilla para ver el formato correcto.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="bg-destructive/10 text-destructive mb-4 flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
            <IconAlertCircle size={16} />
            {error}
          </div>
        )}

        {result && (
          <div className="mb-6 space-y-3">
            {result.success > 0 && (
              <div className="bg-green-500/10 text-green-700 flex items-center gap-2 rounded-lg px-4 py-3 text-sm dark:text-green-400">
                <IconCheck size={16} />
                {result.success} item{result.success !== 1 ? "s" : ""} importado{result.success !== 1 ? "s" : ""} correctamente
              </div>
            )}
            {result.errors.length > 0 && (
              <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3">
                <p className="mb-2 text-sm font-medium">Errores encontrados:</p>
                <ul className="max-h-40 space-y-1 overflow-auto text-sm">
                  {result.errors.slice(0, 10).map((err, i) => (
                    <li key={i}>
                      Fila {err.row}: {err.message}
                    </li>
                  ))}
                  {result.errors.length > 10 && (
                    <li className="text-muted-foreground">
                      ...y {result.errors.length - 10} errores mas
                    </li>
                  )}
                </ul>
              </div>
            )}
            <Button variant="outline" onClick={handleReset}>
              Importar otro archivo
            </Button>
          </div>
        )}

        {!result && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="border-muted-foreground/25 hover:border-muted-foreground/50 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  disabled={isLoading}
                  className="hidden"
                  id="csv-file"
                />
                <label htmlFor="csv-file" className="cursor-pointer text-center">
                  <IconUpload size={32} className="text-muted-foreground mx-auto mb-2" />
                  {file ? (
                    <p className="text-sm font-medium">{file.name}</p>
                  ) : (
                    <>
                      <p className="text-sm font-medium">Haz clic para seleccionar un archivo CSV</p>
                      <p className="text-muted-foreground text-xs">o arrastra y suelta</p>
                    </>
                  )}
                </label>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <p className="text-sm font-medium">Plantilla de ejemplo</p>
                  <p className="text-muted-foreground text-xs">
                    Descarga el CSV de muestra con los campos requeridos
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadSample}
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <IconLoader2 size={16} className="animate-spin" />
                  ) : (
                    <IconDownload size={16} />
                  )}
                  Descargar
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isLoading || !file}>
                {isLoading ? (
                  <>
                    <IconLoader2 size={16} className="animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <IconUpload size={16} />
                    Importar Items
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/items")}
                disabled={isLoading}
              >
                Cancelar
              </Button>
            </div>
          </form>
        )}

        <div className="mt-6 space-y-2">
          <h3 className="text-sm font-medium">Campos del CSV:</h3>
          <div className="text-muted-foreground grid gap-1 text-xs">
            <p><span className="font-medium text-foreground">Obligatorios:</span> code, name, status (Bueno/Regular/Malo), acquisitionDate (YYYY-MM-DD)</p>
            <p><span className="font-medium text-foreground">Opcionales:</span> oldCode, serialNumber, model, brand, assetType, locationCode, detailLocation, building, floor, area, responsible, quantity, price, insurancePolicy</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
