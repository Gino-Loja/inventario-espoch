"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import Image from "next/image";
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
import { IconLoader2, IconMail, IconLock } from "@tabler/icons-react";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "El correo es requerido")
    .email("Ingresa un correo valido"),
  password: z
    .string()
    .min(1, "La contrasena es requerida")
    .min(8, "La contrasena debe tener al menos 8 caracteres"),
});

type LoginForm = z.infer<typeof loginSchema>;
type FormErrors = Partial<Record<keyof LoginForm, string>> & {
  general?: string;
};

export function LoginForm() {
  const router = useRouter();
  const [formData, setFormData] = React.useState<LoginForm>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isLoading, setIsLoading] = React.useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    const result = loginSchema.safeParse(formData);

    if (!result.success) {
      const fieldErrors: FormErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof LoginForm;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await authClient.signIn.email({
        email: result.data.email,
        password: result.data.password,
        callbackURL: "/dashboard",
      });

      if (error) {
        void fetch("/api/audit/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "LOGIN",
            success: false,
            errorMessage: error.message ?? error.code,
          }),
        });
        switch (error.code) {
          case "INVALID_EMAIL_OR_PASSWORD":
            toast.error("Correo o contrasena incorrectos");
            break;
          case "EMAIL_NOT_VERIFIED":
            toast.error("Por favor verifica tu correo antes de iniciar sesion");
            break;
          default:
            toast.error(error.message ?? "Error al iniciar sesion");
        }
        return;
      }

      if (data) {
        void fetch("/api/audit/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "LOGIN", success: true }),
        });
        toast.success("Sesion iniciada correctamente");
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      void fetch("/api/audit/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "LOGIN",
          success: false,
          errorMessage: "Ocurrio un error inesperado",
        }),
      });
      toast.error("Ocurrio un error inesperado");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-4 text-center">
        <div className="flex justify-center">
          <Image
            src="/logo-espoch-orellana.png"
            alt="ESPOCH Sede Orellana"
            width={200}
            height={80}
            className="object-contain"
            priority
          />
        </div>
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Ingreso al sistema
        </CardTitle>
        <CardDescription>
          Ingresa tu correo y contrasena para acceder
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Correo electronico</Label>
            <div className="relative">
              <IconMail
                size={16}
                className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2"
              />
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="tu@email.com"
                value={formData.email}
                onChange={handleInputChange}
                disabled={isLoading}
                className="pl-10"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="text-destructive text-sm">
                {errors.email}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Contrasena</Label>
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
        </CardContent>

        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <IconLoader2 size={16} className="animate-spin" />
                Iniciando sesion...
              </>
            ) : (
              "Iniciar sesion"
            )}
          </Button>

          <div className="text-muted-foreground text-center text-sm">
            <a
              href="/forgot-password"
              className="hover:text-foreground underline underline-offset-4 transition-colors"
            >
              Olvidaste tu contrasena?
            </a>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
