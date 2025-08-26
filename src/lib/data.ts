// 메모리 기반 데이터 저장소 (나중에 데이터베이스로 교체)
export interface User {
  id: string
  email: string
  password: string // 실제 서비스에서는 해시화 필요
  name: string
  phone: string
  role: 'BUYER' | 'DEALER'
  createdAt: Date
}

export interface CarRequest {
  id: string
  userId: string // 요청자 ID 추가
  brand: string
  model: string
  yearFrom: number
  yearTo: number
  budgetMin: number
  budgetMax: number
  region: string
  mileageMax?: number
  fuelType?: string
  transmission?: string
  color?: string
  description?: string
  createdAt: Date
  status: 'active' | 'expired' | 'matched' | 'received_offers'
}

export interface DealerOffer {
  id: string
  requestId: string // 어떤 요청에 대한 제안인지
  dealerId: string // 딜러 ID
  vehicleInfo: {
    brand: string
    model: string
    year: number
    mileage: number
    price: number
    fuelType: string
    transmission: string
    color: string
    location: string
  }
  condition: string // 차량 상태 설명
  images?: string[] // 차량 이미지 URL들
  dealerComment: string // 딜러의 코멘트
  validUntil: Date // 제안 유효 기간
  createdAt: Date
  status: 'pending' | 'accepted' | 'rejected' | 'expired'
}

// 사용자 저장소
let users: User[] = [
  {
    id: 'user1',
    email: 'buyer@test.com',
    password: '123456',
    name: '김구매',
    phone: '010-1234-5678',
    role: 'BUYER',
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'dealer1',
    email: 'dealer@test.com',
    password: '123456',
    name: '이딜러',
    phone: '010-9876-5432',
    role: 'DEALER',
    createdAt: new Date('2024-01-01')
  }
]

// 딜러 제안 저장소
let dealerOffers: DealerOffer[] = [
  {
    id: 'offer1',
    requestId: '4', // 테슬라 Model 3 요청에 대한 제안
    dealerId: 'dealer1',
    vehicleInfo: {
      brand: '테슬라',
      model: 'Model 3',
      year: 2022,
      mileage: 15000,
      price: 4800,
      fuelType: '전기',
      transmission: '자동',
      color: '흰색',
      location: '서울 강남구'
    },
    condition: '무사고 차량, 배터리 상태 우수 (90% 이상), 정기점검 완료',
    dealerComment: '배터리 교체 이력 없는 깨끗한 차량입니다. 시승 환영합니다.',
    validUntil: new Date('2024-02-15'),
    createdAt: new Date('2024-01-16'),
    status: 'pending'
  },
  {
    id: 'offer2', 
    requestId: '1', // 소나타 요청에 대한 제안
    dealerId: 'dealer1',
    vehicleInfo: {
      brand: '현대',
      model: '소나타',
      year: 2021,
      mileage: 35000,
      price: 2400,
      fuelType: '가솔린',
      transmission: '자동',
      color: '진주흰색',
      location: '서울 송파구'
    },
    condition: '무사고, 금연차량, 정기점검 완료, 타이어 새것 교체',
    dealerComment: '관리상태 우수한 차량으로 추천드립니다.',
    validUntil: new Date('2024-02-10'),
    createdAt: new Date('2024-01-17'),
    status: 'pending'
  }
]

// 메모리 저장소
let carRequests: CarRequest[] = [
  {
    id: '1',
    userId: 'user1',
    brand: '현대',
    model: '소나타',
    yearFrom: 2020,
    yearTo: 2023,
    budgetMin: 2000,
    budgetMax: 2800,
    region: '서울',
    mileageMax: 50000,
    fuelType: '가솔린',
    transmission: '자동',
    color: '흰색',
    description: '무사고 차량 희망합니다. 금연차량이면 더욱 좋겠습니다.',
    createdAt: new Date('2024-01-15'),
    status: 'active'
  },
  {
    id: '2',
    userId: 'user1',
    brand: 'BMW',
    model: '320i',
    yearFrom: 2019,
    yearTo: 2022,
    budgetMin: 3000,
    budgetMax: 4000,
    region: '경기',
    mileageMax: 60000,
    fuelType: '가솔린',
    transmission: '자동',
    description: '옵션 많은 차량 원합니다. 썬루프, 가죽시트 필수입니다.',
    createdAt: new Date('2024-01-10'),
    status: 'active'
  },
  {
    id: '3',
    userId: 'user1',
    brand: '기아',
    model: 'K5',
    yearFrom: 2021,
    yearTo: 2024,
    budgetMin: 2200,
    budgetMax: 3200,
    region: '부산',
    mileageMax: 40000,
    fuelType: 'LPG',
    transmission: '자동',
    color: '검정색',
    description: '연료비 절약을 위해 LPG 차량을 찾고 있습니다.',
    createdAt: new Date('2024-01-08'),
    status: 'matched'
  },
  {
    id: '4',
    userId: 'user1',
    brand: '테슬라',
    model: 'Model 3',
    yearFrom: 2020,
    yearTo: 2023,
    budgetMin: 4000,
    budgetMax: 5500,
    region: '서울',
    mileageMax: 30000,
    fuelType: '전기',
    transmission: '자동',
    color: '파란색',
    description: '전기차로 전환하려고 합니다. 배터리 상태 좋은 차량 원합니다.',
    createdAt: new Date('2024-01-05'),
    status: 'received_offers'
  },
  {
    id: '5',
    userId: 'user1',
    brand: '벤츠',
    model: 'C200',
    yearFrom: 2018,
    yearTo: 2021,
    budgetMin: 3500,
    budgetMax: 4500,
    region: '대구',
    mileageMax: 70000,
    fuelType: '가솔린',
    transmission: '자동',
    description: '첫 외제차 구매입니다. 관리 상태 좋은 차량 부탁드립니다.',
    createdAt: new Date('2024-01-03'),
    status: 'expired'
  }
]

export const getCarRequests = (): CarRequest[] => {
  return carRequests.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const addCarRequest = (request: Omit<CarRequest, 'id' | 'createdAt' | 'status'>): CarRequest => {
  const newRequest: CarRequest = {
    ...request,
    id: Date.now().toString(),
    createdAt: new Date(),
    status: 'active'
  }
  carRequests.push(newRequest)
  return newRequest
}

export const getCarRequestById = (id: string): CarRequest | undefined => {
  return carRequests.find(request => request.id === id)
}

// 사용자 관련 함수들
export const authenticateUser = (email: string, password: string): User | null => {
  const user = users.find(u => u.email === email && u.password === password)
  return user || null
}

export const registerUser = (userData: Omit<User, 'id' | 'createdAt'>): User => {
  const newUser: User = {
    ...userData,
    id: Date.now().toString(),
    createdAt: new Date()
  }
  users.push(newUser)
  return newUser
}

export const getUserById = (id: string): User | undefined => {
  return users.find(user => user.id === id)
}

export const getCarRequestsByUserId = (userId: string): CarRequest[] => {
  return carRequests
    .filter(request => request.userId === userId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

// 차량 요청 수정
export const updateCarRequest = (id: string, updateData: Partial<Omit<CarRequest, 'id' | 'userId' | 'createdAt'>>): CarRequest | null => {
  const index = carRequests.findIndex(request => request.id === id)
  if (index === -1) return null
  
  carRequests[index] = {
    ...carRequests[index],
    ...updateData
  }
  return carRequests[index]
}

// 차량 요청 삭제
export const deleteCarRequest = (id: string): boolean => {
  const index = carRequests.findIndex(request => request.id === id)
  if (index === -1) return false
  
  carRequests.splice(index, 1)
  return true
}

// 딜러 제안 관련 함수들
export const addDealerOffer = (offer: Omit<DealerOffer, 'id' | 'createdAt' | 'status'>): DealerOffer => {
  const newOffer: DealerOffer = {
    ...offer,
    id: Date.now().toString(),
    createdAt: new Date(),
    status: 'pending'
  }
  dealerOffers.push(newOffer)
  
  // 요청 상태를 'received_offers'로 업데이트
  const requestIndex = carRequests.findIndex(req => req.id === offer.requestId)
  if (requestIndex !== -1) {
    carRequests[requestIndex].status = 'received_offers'
  }
  
  return newOffer
}

export const getOffersByRequestId = (requestId: string): DealerOffer[] => {
  return dealerOffers
    .filter(offer => offer.requestId === requestId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const getOffersByDealerId = (dealerId: string): DealerOffer[] => {
  return dealerOffers
    .filter(offer => offer.dealerId === dealerId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export const getOfferById = (id: string): DealerOffer | undefined => {
  return dealerOffers.find(offer => offer.id === id)
}

export const updateOfferStatus = (offerId: string, status: DealerOffer['status']): boolean => {
  const index = dealerOffers.findIndex(offer => offer.id === offerId)
  if (index === -1) return false
  
  dealerOffers[index].status = status
  
  // 제안이 수락된 경우 요청 상태를 'matched'로 업데이트
  if (status === 'accepted') {
    const offer = dealerOffers[index]
    const requestIndex = carRequests.findIndex(req => req.id === offer.requestId)
    if (requestIndex !== -1) {
      carRequests[requestIndex].status = 'matched'
    }
  }
  
  return true
}