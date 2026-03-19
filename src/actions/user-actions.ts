"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  banUser,
  unbanUser
} from "@/data/user-dto"
import { toActionResult, type ActionResult } from "@/lib/result"
import type {
  UserDTO,
  PaginationParams,
  PaginatedResult,
  UserListFilters,
  UserCreateInput,
  UserUpdateInput
} from "@/data/types"

export async function listUsersAction(
  params?: PaginationParams,
  filters?: UserListFilters
): Promise<ActionResult<PaginatedResult<UserDTO>>> {
  const result = await listUsers(params, filters)
  return toActionResult(result)
}

export async function getUserByIdAction(
  userId: string
): Promise<ActionResult<UserDTO>> {
  const result = await getUserById(userId)
  return toActionResult(result)
}

export async function createUserAction(
  input: UserCreateInput
): Promise<ActionResult<UserDTO>> {
  const result = await createUser(input)

  if (result.ok) {
    revalidatePath("/user")
  }

  return toActionResult(result)
}

export async function updateUserAction(
  userId: string,
  input: UserUpdateInput
): Promise<ActionResult<UserDTO>> {
  const result = await updateUser(userId, input)

  if (result.ok) {
    revalidatePath("/user")
    revalidatePath(`/user/${userId}`)
  }

  return toActionResult(result)
}

export async function deleteUserAction(
  userId: string
): Promise<ActionResult<boolean>> {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    return {
      ok: false,
      error: { message: "Debes iniciar sesion para eliminar usuarios" }
    }
  }

  if (session.user.id === userId) {
    return {
      ok: false,
      error: { message: "No puedes eliminar tu propia cuenta" }
    }
  }

  const result = await deleteUser(userId)

  if (result.ok) {
    revalidatePath("/user")
  }

  return toActionResult(result)
}

export async function banUserAction(
  userId: string,
  banReason?: string
): Promise<ActionResult<UserDTO>> {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

  if (!session) {
    return {
      ok: false,
      error: { message: "Debes iniciar sesion para banear usuarios" }
    }
  }

  if (session.user.id === userId) {
    return {
      ok: false,
      error: { message: "No puedes banear tu propia cuenta" }
    }
  }

  const result = await banUser(userId, banReason)

  if (result.ok) {
    revalidatePath("/user")
    revalidatePath(`/user/${userId}`)
  }

  return toActionResult(result)
}

export async function unbanUserAction(
  userId: string
): Promise<ActionResult<UserDTO>> {
  const result = await unbanUser(userId)

  if (result.ok) {
    revalidatePath("/user")
    revalidatePath(`/user/${userId}`)
  }

  return toActionResult(result)
}
