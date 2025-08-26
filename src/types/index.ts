// Prisma 타입들을 재export 및 로컬 참조를 위해 타입 임포트
import type { User, DealerProfile, CarRequest, Bid, Vehicle } from '@prisma/client'
export type {
  User,
  DealerProfile,
  CarRequest,
  Bid,
  Vehicle,
  Transaction,
  UserRole,
  RequestStatus,
  BidStatus,
  TransactionStatus
} from '@prisma/client'

// 추가 타입 정의
export interface CarRequestFormData {
  brand: string
  model: string
  yearFrom: number
  yearTo: number
  mileageMax?: number
  fuelType?: string
  transmission?: string
  budgetMin: number
  budgetMax: number
  region: string
  color?: string
  options?: string[]
  description?: string
}

export interface BidWithVehicle extends Bid {
  vehicle: Vehicle
  dealer: User & {
    dealerProfile: DealerProfile | null
  }
}

export interface CarRequestWithBids extends CarRequest {
  bids: BidWithVehicle[]
  user: User
}