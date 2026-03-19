export type ItemStatus = 'Bueno' | 'Regular' | 'Malo'

export type ItemDTO = {
  id: number
  code: string
  name: string
  status: ItemStatus
  quantity: number
  locationId: number | null
  categoryId: number | null
  detailLocation: string | null
  building: string | null
  floor: string | null
  area: string | null
  responsible: string | null
  brand: string | null
  model: string | null
  serialNumber: string | null
  acquisitionDate: Date
  acta: string | null
  photos: string[] | null
  locationName?: string | null
  categoryName?: string | null
}

export type ItemCreateInput = {
  code: string
  oldCode?: string | null
  name: string
  serialNumber?: string | null
  model?: string | null
  brand?: string | null
  assetType?: string | null
  locationId?: number | null
  categoryId?: number | null
  detailLocation?: string | null
  building?: string | null
  floor?: string | null
  area?: string | null
  responsible?: string | null
  status: ItemStatus
  quantity?: number
  acquisitionDate: Date
  insurancePolicy?: string | null
  photos?: string[] | null
  acta?: string | null
}

export type ItemUpdateInput = Partial<Omit<ItemCreateInput, 'code'>>

export type ItemListFilters = {
  search?: string
  status?: ItemStatus
  locationId?: number
  categoryId?: number
}

export type UserDTO = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  role: string | null
  image: string | null
  createdAt: Date
  banned?: boolean
  banReason?: string | null
}

export type DashboardStatsDTO = {
  totalItems: number
  itemsByStatus: {
    bueno: number
    regular: number
    malo: number
  }
}

export type LocationDTO = {
  id: number
  name: string
  code: string | null
  description: string | null
  createdAt: Date
  updatedAt: Date
}

export type LocationCreateInput = {
  name: string
  code?: string | null
  description?: string | null
}

export type LocationUpdateInput = Partial<LocationCreateInput>

export type PaginationParams = {
  page: number
  pageSize: number
}

export type PaginatedResult<T> = {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type LocationListFilters = {
  search?: string
}

export type UserListFilters = {
  search?: string
  role?: string
}

export type UserCreateInput = {
  name: string
  email: string
  password: string
  role?: string
}

export type UserUpdateInput = {
  name?: string
  email?: string
  role?: string
  banned?: boolean
  banReason?: string
}

export type PresignedUploadUrl = {
  uploadUrl: string
  key: string
  publicUrl: string
}

export type CategoryDTO = {
  id: number
  name: string
  code: string | null
  description: string | null
  createdAt: Date
  updatedAt: Date
}

export type CategoryCreateInput = {
  name: string
  code?: string | null
  description?: string | null
}

export type CategoryUpdateInput = Partial<CategoryCreateInput>

export type CategoryListFilters = {
  search?: string
}

export type InventoryByLocationRow = {
  locationId: number | null
  locationName: string | null
  total: number
  bueno: number
  regular: number
  malo: number
}

export type DataQualityCounts = {
  total: number
  missingLocation: number
  missingCategory: number
  missingResponsible: number
}

export type DataGapItemRow = {
  id: number
  code: string
  name: string
  locationName: string | null
  categoryName: string | null
  responsible: string | null
}
