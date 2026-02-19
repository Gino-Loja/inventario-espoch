import { redirect } from "next/navigation"
import { getCurrentUser } from "@/data"

export const dynamic = "force-dynamic"

export default async function Page() {
  const session = await getCurrentUser()

  if (session) {
    redirect("/dashboard")
  }

  redirect("/login")
}
