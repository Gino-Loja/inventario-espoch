import { notFound } from "next/navigation"
import { getUserById } from "@/data/user-dto"
import { updateUserAction } from "@/actions/user-actions"
import { UserForm } from "@/components/users/user-form"
import type { UserDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"
import { isOk } from "@/lib/result"

export const dynamic = "force-dynamic"

type UserEditPageProps = {
  params: Promise<{ id: string }>
}

type FormInput = {
  name: string
  email: string
  password?: string
  role: string
}

export default async function UserEditPage({ params }: UserEditPageProps) {
  const { id } = await params

  const result = await getUserById(id)

  if (!isOk(result)) {
    notFound()
  }

  const user = result.data

  const handleSubmit = async (data: FormInput): Promise<ActionResult<UserDTO>> => {
    "use server"
    return updateUserAction(id, {
      name: data.name,
      email: data.email,
      role: data.role,
    })
  }

  return (
    <div className="flex justify-center">
      <UserForm mode="edit" initialData={user} onSubmit={handleSubmit} />
    </div>
  )
}