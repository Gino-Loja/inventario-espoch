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
import { toast } from "sonner"
import type { CategoryDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

const categorySchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  code: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
})

type CategoryFormInput = z.infer<typeof categorySchema>
type FormErrors = Partial<Record<keyof CategoryFormInput, string>> & { general?: string }

type CategoryFormProps = {
  mode: "create" | "edit"
  initialData?: {
    name: string
    code: string | null
    description: string | null
  } | null
  onSubmit: (data: CategoryFormInput) => Promise<ActionResult<CategoryDTO>>
}

export function CategoryForm({ mode, initialData, onSubmit }: CategoryFormProps) {
  const router = useRouter()
  const [formData, setFormData] = React.useState<CategoryFormInput>({
    name: "",
    code: "",
    description: "",
  })

  React.useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name ?? "",
        code: initialData.code ?? "",
        description: initialData.description ?? "",
      })
    }
  }, [initialData])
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

    const result = categorySchema.safeParse(formData)

    if (!result.success) {
      const fieldErrors: FormErrors = {}
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof CategoryFormInput
        fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      setIsLoading(false)
      return
    }

    try {
      const response = await onSubmit(result.data)

      if (!response.ok) {
        toast.error(response.error.message)
        return
      }

      toast.success(mode === "create" ? "Categoria creada exitosamente" : "Categoria actualizada exitosamente")
      router.push("/category")
      router.refresh()
    } catch {
      toast.error("Ocurrio un error inesperado")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {mode === "create" ? "Nueva categoria" : "Editar categoria"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Ingresa los datos para crear una nueva categoria"
            : "Modifica los datos de la categoria"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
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
        </CardContent>

        <CardFooter className="flex gap-2">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <IconLoader2 size={16} className="animate-spin" />
                {mode === "create" ? "Creando..." : "Guardando..."}
              </>
            ) : mode === "create" ? (
              "Crear categoria"
            ) : (
              "Guardar cambios"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/category")}
            disabled={isLoading}
          >
            Cancelar
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
