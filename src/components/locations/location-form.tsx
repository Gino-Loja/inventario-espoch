"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { IconLoader2 } from "@tabler/icons-react"
import type { LocationDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

const locationSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  code: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  building: z.string().optional().nullable(),
  floor: z.string().optional().nullable(),
  area: z.string().optional().nullable(),
  responsible: z.string().optional().nullable(),
})

type LocationFormInput = z.infer<typeof locationSchema>
type FormErrors = Partial<Record<keyof LocationFormInput, string>> & { general?: string }

type LocationFormProps = {
  mode: "create" | "edit"
  initialData?: LocationDTO | null
  onSubmit: (data: LocationFormInput) => Promise<ActionResult<LocationDTO>>
}

export function LocationForm({ mode, initialData, onSubmit }: LocationFormProps) {
  const router = useRouter()
  const [formData, setFormData] = React.useState<LocationFormInput>(() => ({
    name: initialData?.name ?? "",
    code: initialData?.code ?? "",
    description: initialData?.description ?? "",
    building: initialData?.building ?? "",
    floor: initialData?.floor ?? "",
    area: initialData?.area ?? "",
    responsible: initialData?.responsible ?? "",
  }))
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [isLoading, setIsLoading] = React.useState(false)

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value || null }))
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrors({})

    const result = locationSchema.safeParse(formData)

    if (!result.success) {
      const fieldErrors: FormErrors = {}
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof LocationFormInput
        fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      setIsLoading(false)
      return
    }

    try {
      const response = await onSubmit(result.data)

      if (!response.ok) {
        setErrors({ general: response.error.message })
        return
      }

      router.push("/location")
      router.refresh()
    } catch {
      setErrors({ general: "Ocurrio un error inesperado" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {mode === "create" ? "Nueva ubicacion" : "Editar ubicacion"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Ingresa los datos para crear una nueva ubicacion"
            : "Modifica los datos de la ubicacion"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errors.general && (
            <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
              {errors.general}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">
                Nombre <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-destructive text-sm">{errors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Codigo</Label>
              <Input
                id="code"
                name="code"
                value={formData.code ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
                aria-invalid={!!errors.code}
              />
              {errors.code && (
                <p className="text-destructive text-sm">{errors.code}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripcion</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description ?? ""}
              onChange={handleInputChange}
              disabled={isLoading}
              rows={3}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="building">Edificio</Label>
              <Input
                id="building"
                name="building"
                value={formData.building ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="floor">Piso</Label>
              <Input
                id="floor"
                name="floor"
                value={formData.floor ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="area">Area</Label>
              <Input
                id="area"
                name="area"
                value={formData.area ?? ""}
                onChange={handleInputChange}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="responsible">Responsable</Label>
            <Input
              id="responsible"
              name="responsible"
              value={formData.responsible ?? ""}
              onChange={handleInputChange}
              disabled={isLoading}
            />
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
              "Crear ubicacion"
            ) : (
              "Guardar cambios"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/location")}
            disabled={isLoading}
          >
            Cancelar
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
