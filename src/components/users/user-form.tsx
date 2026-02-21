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
import { IconLoader2 } from "@tabler/icons-react"
import type { UserDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

const userSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  email: z.string().email("El email no es valido"),
  password: z.string().min(8, "La contrasena debe tener al menos 8 caracteres").optional().or(z.literal("")),
  role: z.string().min(1, "El rol es requerido"),
})

type UserFormInput = z.infer<typeof userSchema>
type FormErrors = Partial<Record<keyof UserFormInput, string>> & { general?: string }

type UserFormProps = {
  mode: "create" | "edit"
  initialData?: UserDTO | null
  onSubmit: (data: UserFormInput) => Promise<ActionResult<UserDTO>>
}

export function UserForm({ mode, initialData, onSubmit }: UserFormProps) {
  const router = useRouter()
  const [formData, setFormData] = React.useState<UserFormInput>(() => ({
    name: initialData?.name ?? "",
    email: initialData?.email ?? "",
    password: "",
    role: initialData?.role ?? "standard",
  }))
  const [errors, setErrors] = React.useState<FormErrors>({})
  const [isLoading, setIsLoading] = React.useState(false)

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const handleRoleChange = (value: string) => {
    setFormData((prev) => ({ ...prev, role: value }))
    setErrors((prev) => ({ ...prev, role: undefined, general: undefined }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrors({})

    const schemaToUse = mode === "create"
      ? userSchema.extend({ password: z.string().min(8, "La contrasena debe tener al menos 8 caracteres") })
      : userSchema

    const result = schemaToUse.safeParse(formData)

    if (!result.success) {
      const fieldErrors: FormErrors = {}
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof UserFormInput
        fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      setIsLoading(false)
      return
    }

    try {
      const submitData = { ...result.data }
      if (mode === "edit" && !submitData.password) {
        delete submitData.password
      }

      const response = await onSubmit(submitData as UserFormInput)

      if (!response.ok) {
        setErrors({ general: response.error.message })
        return
      }

      router.push("/user")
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
          {mode === "create" ? "Nuevo usuario" : "Editar usuario"}
        </CardTitle>
        <CardDescription>
          {mode === "create"
            ? "Ingresa los datos para crear un nuevo usuario"
            : "Modifica los datos del usuario"}
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errors.general && (
            <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-2">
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
            {errors.name && (
              <p className="text-destructive text-sm">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              disabled={isLoading}
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <p className="text-destructive text-sm">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">
              Contrasena{" "}
              {mode === "create" && <span className="text-destructive">*</span>}
              {mode === "edit" && (
                <span className="text-muted-foreground text-xs">
                  (dejar vacio para mantener actual)
                </span>
              )}
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              value={formData.password ?? ""}
              onChange={handleInputChange}
              disabled={isLoading}
              aria-invalid={!!errors.password}
            />
            {errors.password && (
              <p className="text-destructive text-sm">{errors.password}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">
              Rol <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.role}
              onValueChange={handleRoleChange}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Administrador</SelectItem>
                <SelectItem value="standard">Estandar</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-destructive text-sm">{errors.role}</p>
            )}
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
              "Crear usuario"
            ) : (
              "Guardar cambios"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/user")}
            disabled={isLoading}
          >
            Cancelar
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}