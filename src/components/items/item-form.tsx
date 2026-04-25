"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconLoader2, IconUpload } from "@tabler/icons-react"
import { PhotoCarouselEditable } from "@/components/media/photo-carousel"
import { DocumentViewerEditable } from "@/components/media/document-viewer"
import { toast } from "sonner"
import type { ItemDTO, ItemStatus, LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

const itemSchema = z.object({
  code: z.string().min(1, "El codigo es requerido"),
  oldCode: z.string().optional(),
  name: z.string().min(1, "El nombre es requerido"),
  status: z.enum(["Bueno", "Regular", "Malo"]),
  brand: z.string().min(1, "La marca es requerida"),
  model: z.string().min(1, "El modelo es requerido"),
  serialNumber: z.string().min(1, "El numero de serie es requerido"),
  assetType: z.string().optional(),
  locationId: z.number().nullable().optional(),
  detailLocation: z.string().optional(),
  building: z.string().optional(),
  floor: z.string().optional(),
  area: z.string().optional(),
  responsible: z.string().optional(),
  acquisitionDate: z.string().min(1, "La fecha de adquisicion es requerida"),
  acta: z.string().optional(),
})

type ItemFormInput = z.infer<typeof itemSchema> & { insurancePolicy?: string[] }
type FormErrors = Partial<Record<keyof ItemFormInput, string>> & { general?: string }

type ItemFormProps = {
  mode: "create" | "edit"
  initialData?: ItemDTO | null
  locations: LocationDTO[]
  onSubmit: (data: ItemFormInput & { photos?: string[]; acta?: string }) => Promise<ActionResult<ItemDTO>>
}

export function ItemForm({ mode, initialData, locations, onSubmit }: ItemFormProps) {
  const router = useRouter()
  const [formData, setFormData] = React.useState<ItemFormInput>(() => ({
    code: initialData?.code ?? "",
    oldCode: initialData?.oldCode ?? "",
    name: initialData?.name ?? "",
    status: (initialData?.status as ItemStatus) ?? "Bueno",
    brand: initialData?.brand ?? "",
    model: initialData?.model ?? "",
    serialNumber: initialData?.serialNumber ?? "",
    assetType: initialData?.assetType ?? "",
    locationId: initialData?.locationId ?? null,
    detailLocation: initialData?.detailLocation ?? "",
    building: initialData?.building ?? "",
    floor: initialData?.floor ?? "",
    area: initialData?.area ?? "",
    responsible: initialData?.responsible ?? "",
    acquisitionDate: initialData?.acquisitionDate
      ? new Date(initialData.acquisitionDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    acta: initialData?.acta ?? "",
  }))
  const [photos, setPhotos] = React.useState<string[]>(initialData?.photos ?? [])
  const [insurancePolicies, setInsurancePolicies] = React.useState<string[]>(
    initialData?.insurancePolicy ?? []
  )
  const [actaKey, setActaKey] = React.useState<string>(initialData?.acta ?? "")
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false)
  const [uploadingActa, setUploadingActa] = React.useState(false)
  const [uploadingInsurance, setUploadingInsurance] = React.useState(false)
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [isLoading, setIsLoading] = React.useState(false)
  const actaInputRef = React.useRef<HTMLInputElement | null>(null)
  const insuranceInputRef = React.useRef<HTMLInputElement | null>(null)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === "locationId" ? parseInt(value) || null : value,
    }))
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const handleStatusChange = (value: string) => {
    setFormData((prev) => ({ ...prev, status: value as ItemStatus }))
    setErrors((prev) => ({ ...prev, status: undefined, general: undefined }))
  }

  const handleLocationChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      locationId: value === "none" ? null : parseInt(value),
    }))
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    setUploadingPhoto(true)
    try {
      const uploaded: string[] = []
      for (const file of files) {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("type", "photo")

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const error = await response.json()
          toast.error(error.message || "Error al subir la imagen")
          continue
        }

        const data = await response.json()
        uploaded.push(data.url)
      }

      if (uploaded.length > 0) {
        setPhotos((prev) => [...prev, ...uploaded])
      }
    } catch {
      toast.error("Error al subir la imagen")
    } finally {
      setUploadingPhoto(false)
      e.target.value = ""
    }
  }

  const handleActaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingActa(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("type", "document")

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        toast.error(error.message || "Error al subir el acta")
        return
      }

      const data = await response.json()
      setActaKey(`${data.bucket}/${data.key}`)
    } catch {
      toast.error("Error al subir el acta")
    } finally {
      setUploadingActa(false)
      e.target.value = ""
    }
  }

  const handleInsuranceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    setUploadingInsurance(true)
    try {
      const uploaded: string[] = []
      for (const file of files) {
        const formData = new FormData()
        formData.append("file", file)
        formData.append("type", "document")

        const response = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const error = await response.json()
          toast.error(error.message || "Error al subir la poliza")
          continue
        }

        const data = await response.json()
        uploaded.push(`${data.bucket}/${data.key}`)
      }

      if (uploaded.length > 0) {
        setInsurancePolicies((prev) => [...prev, ...uploaded])
      }
    } catch {
      toast.error("Error al subir la poliza")
    } finally {
      setUploadingInsurance(false)
      e.target.value = ""
    }
  }

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const handleRemoveInsurance = (index: number) => {
    setInsurancePolicies((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrors({})

    const result = itemSchema.safeParse(formData)

    if (!result.success) {
      const fieldErrors: FormErrors = {}
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof ItemFormInput
        fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      setIsLoading(false)
      return
    }

    try {
      const response = await onSubmit({
        ...result.data,
        photos: photos.length > 0 ? photos : undefined,
        acta: actaKey || undefined,
        insurancePolicy: insurancePolicies.length > 0 ? insurancePolicies : undefined,
      })

      if (!response.ok) {
        toast.error(response.error.message)
        return
      }

      toast.success(mode === "create" ? "Item creado exitosamente" : "Item actualizado exitosamente")
      router.push("/items")
      router.refresh()
    } catch {
      toast.error("Ocurrio un error inesperado")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-4xl">
      <CardHeader>
        <CardTitle>{mode === "create" ? "Nuevo item" : "Editar item"}</CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Ingresa los datos para crear un nuevo item"
            : "Modifica los datos del item"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="code">
                Codigo <span className="text-destructive">*</span>
              </Label>
              <Input
                id="code"
                name="code"
                value={formData.code}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.code}
              />
              {errors.code && <p className="text-destructive text-sm">{errors.code}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="oldCode">Codigo antiguo</Label>
              <Input
                id="oldCode"
                name="oldCode"
                value={formData.oldCode ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2 md:col-span-3">
              <Label htmlFor="name">
                Nombre <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className="text-destructive text-sm">{errors.name}</p>}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="status">
                Estado <span className="text-destructive">*</span>
              </Label>
              <Select value={formData.status} onValueChange={handleStatusChange} disabled={isLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bueno">Bueno</SelectItem>
                  <SelectItem value="Regular">Regular</SelectItem>
                  <SelectItem value="Malo">Malo</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && <p className="text-destructive text-sm">{errors.status}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="assetType">Tipo de activo</Label>
              <Input
                id="assetType"
                name="assetType"
                value={formData.assetType ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="acquisitionDate">
                Fecha de adquisicion <span className="text-destructive">*</span>
              </Label>
              <Input
                id="acquisitionDate"
                name="acquisitionDate"
                type="date"
                value={formData.acquisitionDate}
                onChange={handleInputChange}
                disabled={isLoading}
              />
              {errors.acquisitionDate && <p className="text-destructive text-sm">{errors.acquisitionDate}</p>}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="brand">
                Marca <span className="text-destructive">*</span>
              </Label>
              <Input
                id="brand"
                name="brand"
                value={formData.brand}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.brand}
              />
              {errors.brand && <p className="text-destructive text-sm">{errors.brand}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">
                Modelo <span className="text-destructive">*</span>
              </Label>
              <Input
                id="model"
                name="model"
                value={formData.model}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.model}
              />
              {errors.model && <p className="text-destructive text-sm">{errors.model}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="serialNumber">
                Numero de serie <span className="text-destructive">*</span>
              </Label>
              <Input
                id="serialNumber"
                name="serialNumber"
                value={formData.serialNumber}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.serialNumber}
              />
              {errors.serialNumber && <p className="text-destructive text-sm">{errors.serialNumber}</p>}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="locationId">Ubicacion</Label>
              <Select
                value={formData.locationId?.toString() ?? "none"}
                onValueChange={handleLocationChange}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar ubicacion" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sin ubicacion</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id.toString()}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="floor">Piso</Label>
              <Input
                id="floor"
                name="floor"
                value={formData.floor}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="building">Edificio</Label>
              <Input
                id="building"
                name="building"
                value={formData.building}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="area">Area</Label>
              <Input
                id="area"
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="responsible">Responsable</Label>
              <Input
                id="responsible"
                name="responsible"
                value={formData.responsible}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="detailLocation">Detalle de ubicacion</Label>
              <Input
                id="detailLocation"
                name="detailLocation"
                value={formData.detailLocation}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Acta (PDF)</Label>
              {actaKey ? (
                <DocumentViewerEditable
                  documentKey={actaKey}
                  label="Acta"
                  onRemove={() => setActaKey("")}
                />
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Sube un archivo PDF"
                    disabled
                    className="flex-1"
                  />
                  <input
                    ref={(el) => { actaInputRef.current = el }}
                    type="file"
                    accept=".pdf"
                    onChange={handleActaUpload}
                    disabled={isLoading || uploadingActa}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={isLoading || uploadingActa}
                    onClick={() => actaInputRef.current?.click()}
                  >
                    {uploadingActa ? (
                      <IconLoader2 size={16} className="animate-spin" />
                    ) : (
                      <IconUpload size={16} />
                    )}
                  </Button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Polizas de seguro (PDF)</Label>
              {insurancePolicies.length === 0 ? (
                <p className="text-muted-foreground text-sm italic">
                  Sin polizas
                </p>
              ) : (
                <div className="space-y-2">
                  {insurancePolicies.map((policy, index) => (
                    <DocumentViewerEditable
                      key={`${policy}-${index}`}
                      documentKey={policy}
                      label={`Poliza ${index + 1}`}
                      onRemove={() => handleRemoveInsurance(index)}
                    />
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  placeholder="Sube uno o mas archivos PDF"
                  disabled
                  className="flex-1"
                />
                <input
                  ref={(el) => { insuranceInputRef.current = el }}
                  type="file"
                  accept=".pdf"
                  multiple
                  onChange={handleInsuranceUpload}
                  disabled={isLoading || uploadingInsurance}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={isLoading || uploadingInsurance}
                  onClick={() => insuranceInputRef.current?.click()}
                >
                  {uploadingInsurance ? (
                    <IconLoader2 size={16} className="animate-spin" />
                  ) : (
                    <IconUpload size={16} />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Fotos</Label>
            {photos.length > 0 ? (
              <PhotoCarouselEditable
                photos={photos}
                onRemove={handleRemovePhoto}
              />
            ) : null}
            <label className="border-muted hover:bg-muted/50 flex h-20 w-20 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                disabled={isLoading || uploadingPhoto}
                className="hidden"
              />
              {uploadingPhoto ? (
                <IconLoader2 size={24} className="animate-spin text-muted-foreground" />
              ) : (
                <IconUpload size={24} className="text-muted-foreground" />
              )}
            </label>
          </div>
        </CardContent>

        <CardFooter className="flex gap-2">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <IconLoader2 size={16} className="animate-spin" />
                {mode === "create" ? "Creando..." : "Guardando..."}
              </>
            ) : mode === "create" ? (
              "Crear item"
            ) : (
              "Guardar cambios"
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
        </CardFooter>
      </form>
    </Card>
  )
}
