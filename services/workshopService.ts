import apiClient from './apiClient'

const PUBLIC_BASE_URL = 'https://api.icastar.com/api'

export type WorkshopMode = 'ONLINE' | 'OFFLINE' | 'HYBRID'
export type WorkshopStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED'
export type WorkshopPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'NOT_REQUIRED' | 'REFUNDED'

export interface Workshop {
  id: number
  title: string
  description: string
  learningOutcomes: string[]
  durationDays: number
  mode: WorkshopMode
  startAt: string
  endAt: string
  registrationDeadline?: string
  venue?: string
  city?: string
  onlinePlatform?: string
  instructorName?: string
  language?: string
  targetAudience?: string
  prerequisites?: string
  feeAmount: number
  capacity?: number
  coverImageUrl?: string
  status: WorkshopStatus
  showOnLanding: boolean
  registeredCount?: number
}

export type WorkshopInput = Omit<Workshop, 'id' | 'registeredCount'>

export interface WorkshopRegistration {
  id: number
  fullName: string
  email: string
  mobile: string
  paymentStatus: WorkshopPaymentStatus
  amount: number
  registeredAt: string
}

export interface PublicWorkshopList {
  workshopsEnabled: boolean
  paymentsEnabled: boolean
  items: Workshop[]
}

export interface WorkshopRegistrationInput {
  fullName: string
  email: string
  mobile: string
}

export interface WorkshopRegistrationResult {
  registrationId: number
  paymentRequired: boolean
  checkoutUrl?: string
}

const unwrap = <T>(body: any): T => body?.data ?? body

const toList = <T>(body: any): T[] => {
  const data = unwrap<any>(body)
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.content)) return data.content
  throw new Error('The workshops API returned an invalid list response.')
}

export async function getPublicWorkshops(): Promise<PublicWorkshopList> {
  const response = await fetch(`${PUBLIC_BASE_URL}/public/workshops`)
  if (!response.ok) {
    throw new Error(`Unable to load workshops (${response.status}).`)
  }
  const body = await response.json()
  const data = unwrap<any>(body)
  if (!data || !Array.isArray(data.items)) {
    throw new Error('The public workshops API returned an invalid response.')
  }
  return {
    workshopsEnabled: data.workshopsEnabled === true || data.workshopsEnabled === 'true',
    paymentsEnabled: data.paymentsEnabled === true || data.paymentsEnabled === 'true',
    items: data.items,
  }
}

export async function registerForWorkshop(
  workshopId: number,
  input: WorkshopRegistrationInput,
): Promise<WorkshopRegistrationResult> {
  const response = await fetch(`${PUBLIC_BASE_URL}/public/workshops/${workshopId}/registrations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(body?.message || `Workshop registration failed (${response.status}).`)
  }
  const result = unwrap<any>(body)
  if (typeof result?.registrationId !== 'number' || typeof result?.paymentRequired !== 'boolean') {
    throw new Error('The registration API returned an invalid response.')
  }
  return result
}

const adminBase = '/admin/workshops'

export const workshopService = {
  async list(): Promise<Workshop[]> {
    const response = await apiClient.get(adminBase)
    return toList<Workshop>(response.data)
  },

  async create(input: WorkshopInput): Promise<Workshop> {
    const response = await apiClient.post(adminBase, input)
    return unwrap<Workshop>(response.data)
  },

  async update(id: number, input: WorkshopInput): Promise<Workshop> {
    const response = await apiClient.put(`${adminBase}/${id}`, input)
    return unwrap<Workshop>(response.data)
  },

  async publish(id: number, published: boolean): Promise<Workshop> {
    const response = await apiClient.patch(`${adminBase}/${id}/publish`, { published })
    return unwrap<Workshop>(response.data)
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`${adminBase}/${id}`)
  },

  async registrations(id: number): Promise<WorkshopRegistration[]> {
    const response = await apiClient.get(`${adminBase}/${id}/registrations`)
    return toList<WorkshopRegistration>(response.data)
  },
}

export default workshopService
