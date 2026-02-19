export type ItemStatus = 'Bueno' | 'Regular' | 'Malo'
export type ItemLocation = 'Campus Norte' | 'Campus Centro'

export type ItemDTO = {
  id: number
  code: string
  name: string
  status: ItemStatus
  location: ItemLocation
  department: string | null
  brand: string | null
  model: string | null
  serialNumber: string | null
  acquisitionDate: Date
  price: string | null
  acta: string | null
}

export type ItemCreateInput = {
  code: string
  oldCode?: string | null
  name: string
  serialNumber?: string | null
  model?: string | null
  brand?: string | null
  assetType?: string | null
  location: ItemLocation
  department?: string | null
  status: ItemStatus
  acquisitionDate: Date
  price?: string | null
  insurancePolicy?: string | null
  photos?: string[] | null
  acta?: string | null
}

export type ItemUpdateInput = Partial<Omit<ItemCreateInput, 'code'>>

export type UserDTO = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  role: string | null
  image: string | null
  createdAt: Date
}

export type DashboardStatsDTO = {
  totalItems: number
  totalValue: number
  itemsByStatus: {
    bueno: number
    regular: number
    malo: number
  }
  itemsByLocation: {
    campusNorte: number
    campusCentro: number
  }
}
