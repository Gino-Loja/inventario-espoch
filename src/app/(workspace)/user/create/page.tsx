"use client"

import { createUserAction } from "@/actions/user-actions"
import { UserForm } from "@/components/users/user-form"
import type { UserDTO } from "@/data/types"
import type { ActionResult } from "@/lib/result"

type FormInput = {
  name: string
  email: string
  password?: string
  role: string
}

export default function UserCreatePage() {
  const handleSubmit = async (data: FormInput): Promise<ActionResult<UserDTO>> => {
    return createUserAction({
      name: data.name,
      email: data.email,
      password: data.password ?? "",
      role: data.role,
    })
  }

  return (
    <div className="flex justify-center">
      <UserForm mode="create" onSubmit={handleSubmit} />
    </div>
  )
}