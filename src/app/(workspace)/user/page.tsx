import { listUsers } from "@/data/user-dto"
import { UserList } from "@/components/users/user-list"
import { deleteUserAction, banUserAction, unbanUserAction } from "@/actions/user-actions"
import { isOk } from "@/lib/result"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"
import type { PaginatedResult } from "@/data/types"
import type { UserDTO } from "@/data/types"

export const dynamic = "force-dynamic"

type UserPageProps = {
  searchParams: Promise<{
    page?: string
    search?: string
    role?: string
  }>
}

const DEFAULT_PAGE_SIZE = 20

export default async function UserPage({ searchParams }: UserPageProps) {
  const params = await searchParams
  const page = params.page ? parseInt(params.page) : 1
  const search = params.search ?? ""
  const role = params.role ?? ""

  const session = await auth.api.getSession({
    headers: await headers(),
  })

  const result = await listUsers(
    { page, pageSize: DEFAULT_PAGE_SIZE },
    { search, role: role === "all" ? undefined : role }
  )

  const emptyResult: PaginatedResult<UserDTO> = {
    items: [],
    total: 0,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalPages: 0
  }

  const data = isOk(result) ? result.data : emptyResult

  return (
    <UserList
      data={data}
      onDelete={deleteUserAction}
      onBan={banUserAction}
      onUnban={unbanUserAction}
      currentUserId={session?.user?.id ?? null}
    />
  )
}
