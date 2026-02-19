import { redirect } from "next/navigation"
import { getCurrentUser } from "@/data"
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form"

export const dynamic = "force-dynamic"

export default async function ForgotPasswordPage() {
  const session = await getCurrentUser()

  if (session) {
    redirect("/dashboard")
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <ForgotPasswordForm />
    </main>
  )
}
