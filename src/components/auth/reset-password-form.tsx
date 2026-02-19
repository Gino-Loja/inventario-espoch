"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconLoader2, IconLock, IconCheck } from "@tabler/icons-react";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(1, "La contrasena es requerida")
      .min(8, "La contrasena debe tener al menos 8 caracteres")
      .max(128, "La contrasena no puede exceder 128 caracteres"),
    confirmPassword: z.string().min(1, "Confirma tu contrasena"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contrasenas no coinciden",
    path: ["confirmPassword"],
  });

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;
type FormErrors = Partial<Record<keyof ResetPasswordForm, string>> & {
  general?: string;
};

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [formData, setFormData] = React.useState<ResetPasswordForm>({
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSuccess, setIsSuccess] = React.useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({
      ...prev,
      [name]: undefined,
      general: undefined,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    const result = resetPasswordSchema.safeParse(formData);

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof ResetPasswordForm;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      setIsLoading(false);
      return;
    }

    if (!token) {
      setErrors({ general: "Token de recuperacion invalido" });
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await authClient.resetPassword({
        newPassword: result.data.password,
        token,
      });

      if (error) {
        switch (error.code) {
          case "INVALID_TOKEN":
            setErrors({
              general: "El enlace de recuperacion es invalido o ha expirado",
            });
            break;
          default:
            setErrors({
              general: error.message ?? "Error al restablecer la contrasena",
            });
        }
        return;
      }

      setIsSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch {
      setErrors({ general: "Ocurrio un error inesperado" });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center">
            <div className="bg-primary/10 rounded-full p-3">
              <IconCheck size={24} className="text-primary" />
            </div>
          </div>
          <CardTitle className="text-center text-2xl font-semibold tracking-tight">
            Contrasena restablecida
          </CardTitle>
          <CardDescription className="text-center">
            Tu contrasena ha sido restablecida exitosamente. Seras redirigido al
            inicio de sesion.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!token) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Enlace invalido
          </CardTitle>
          <CardDescription>
            Este enlace de recuperacion es invalido o ha expirado. Por favor
            solicita uno nuevo.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <a href="/forgot-password" className="w-full">
            <Button variant="outline" className="w-full">
              Solicitar nuevo enlace
            </Button>
          </a>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Restablecer contrasena
        </CardTitle>
        <CardDescription>Ingresa tu nueva contrasena</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errors.general && (
            <div className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Nueva contrasena</Label>
            <div className="relative">
              <IconLock
                size={16}
                className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2"
              />
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="********"
                value={formData.password}
                onChange={handleInputChange}
                disabled={isLoading}
                className="pl-10"
                aria-invalid={!!errors.password}
                aria-describedby={
                  errors.password ? "password-error" : undefined
                }
              />
            </div>
            {errors.password && (
              <p id="password-error" className="text-destructive text-sm">
                {errors.password}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmar contrasena</Label>
            <div className="relative">
              <IconLock
                size={16}
                className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2"
              />
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="********"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                disabled={isLoading}
                className="pl-10"
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={
                  errors.confirmPassword ? "confirmPassword-error" : undefined
                }
              />
            </div>
            {errors.confirmPassword && (
              <p id="confirmPassword-error" className="text-destructive text-sm">
                {errors.confirmPassword}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <IconLoader2 size={16} className="animate-spin" />
                Restableciendo...
              </>
            ) : (
              "Restablecer contrasena"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
