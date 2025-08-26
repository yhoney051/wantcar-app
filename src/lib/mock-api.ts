// 메모리 기반 Mock API (실제 데이터베이스 연결 전까지 사용)
import { 
  getCarRequests, 
  addCarRequest, 
  getCarRequestById, 
  updateCarRequest, 
  deleteCarRequest,
  getCarRequestsByUserId,
  authenticateUser,
  registerUser,
  getUserById,
  addDealerOffer,
  getOffersByRequestId,
  getOffersByDealerId,
  getOfferById,
  updateOfferStatus,
  type CarRequest,
  type User,
  type DealerOffer
} from '@/lib/data'

// 사용자 관련 Mock API
export const mockUserApi = {
  async create(userData: Omit<User, 'id' | 'createdAt'>) {
    try {
      const newUser = registerUser(userData)
      return { success: true, data: newUser }
    } catch (error: any) {
      throw new Error(error.message || '사용자 생성 실패')
    }
  },

  async authenticate(email: string, password: string) {
    const user = authenticateUser(email, password)
    if (!user) {
      throw new Error('Invalid credentials')
    }
    return { success: true, data: user }
  },

  async getById(id: string) {
    const user = getUserById(id)
    if (!user) {
      throw new Error('User not found')
    }
    return { success: true, data: user }
  }
}

// 차량 요청 관련 Mock API
export const mockCarRequestApi = {
  async getAll(params?: { userId?: string; status?: string; page?: number; limit?: number }) {
    let requests = getCarRequests()
    
    if (params?.userId) {
      requests = getCarRequestsByUserId(params.userId)
    }
    
    if (params?.status) {
      const statusArray = params.status.split(',').map(s => s.trim())
      requests = requests.filter(req => statusArray.includes(req.status))
    }

    const page = params?.page || 1
    const limit = params?.limit || 10
    const offset = (page - 1) * limit
    const paginatedRequests = requests.slice(offset, offset + limit)

    return {
      success: true,
      data: paginatedRequests,
      pagination: {
        page,
        limit,
        total: requests.length,
        pages: Math.ceil(requests.length / limit)
      }
    }
  },

  async getById(id: string) {
    const request = getCarRequestById(id)
    if (!request) {
      throw new Error('Car request not found')
    }
    
    // 관련 입찰도 함께 반환
    const offers = getOffersByRequestId(id)
    
    return {
      success: true,
      data: {
        ...request,
        bids: offers.map(offer => ({
          id: offer.id,
          dealerId: offer.dealerId,
          offerPrice: offer.vehicleInfo.price,
          status: offer.status,
          createdAt: offer.createdAt,
          vehicle: offer.vehicleInfo,
          dealerComment: offer.dealerComment
        }))
      }
    }
  },

  async create(requestData: Omit<CarRequest, 'id' | 'createdAt' | 'status'>) {
    try {
      const newRequest = addCarRequest(requestData)
      return { success: true, data: newRequest }
    } catch (error: any) {
      throw new Error(error.message || '차량 요청 생성 실패')
    }
  },

  async update(id: string, updateData: Partial<CarRequest>) {
    const updatedRequest = updateCarRequest(id, updateData)
    if (!updatedRequest) {
      throw new Error('Car request not found')
    }
    return { success: true, data: updatedRequest }
  },

  async delete(id: string) {
    const deleted = deleteCarRequest(id)
    if (!deleted) {
      throw new Error('Car request not found')
    }
    return { success: true, message: 'Car request deleted successfully' }
  }
}

// 입찰 관련 Mock API
export const mockBidApi = {
  async getAll(params?: { requestId?: string; dealerId?: string; status?: string }) {
    let offers = [] as DealerOffer[]
    
    if (params?.requestId) {
      offers = getOffersByRequestId(params.requestId)
    } else if (params?.dealerId) {
      offers = getOffersByDealerId(params.dealerId)
    }
    
    if (params?.status) {
      offers = offers.filter(offer => offer.status === params.status)
    }

    return {
      success: true,
      data: offers.map(offer => ({
        id: offer.id,
        requestId: offer.requestId,
        dealerId: offer.dealerId,
        offerPrice: offer.vehicleInfo.price,
        description: offer.dealerComment,
        status: offer.status,
        createdAt: offer.createdAt,
        updatedAt: offer.createdAt,
        vehicleData: offer.vehicleInfo
      }))
    }
  },

  async getById(id: string) {
    const offer = getOfferById(id)
    if (!offer) {
      throw new Error('Bid not found')
    }
    
    // 관련 요청 정보도 함께 반환
    const request = getCarRequestById(offer.requestId)
    const dealer = getUserById(offer.dealerId)

    return {
      success: true,
      data: {
        id: offer.id,
        requestId: offer.requestId,
        dealerId: offer.dealerId,
        offerPrice: offer.vehicleInfo.price,
        description: offer.dealerComment,
        status: offer.status,
        createdAt: offer.createdAt,
        vehicle: offer.vehicleInfo,
        request,
        dealer: dealer ? { 
          id: dealer.id, 
          name: dealer.name, 
          email: dealer.email,
          phone: dealer.phone 
        } : null
      }
    }
  },

  async create(bidData: {
    requestId: string;
    dealerId: string;
    vehicleData: any;
    offerPrice: number;
    description: string;
  }) {
    try {
      const newOffer = addDealerOffer({
        requestId: bidData.requestId,
        dealerId: bidData.dealerId,
        vehicleInfo: {
          ...bidData.vehicleData,
          price: bidData.offerPrice
        },
        condition: bidData.vehicleData.condition || '양호',
        dealerComment: bidData.description,
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7일 후
      })
      
      return { success: true, data: newOffer }
    } catch (error: any) {
      throw new Error(error.message || '입찰 생성 실패')
    }
  },

  async updateStatus(id: string, status: 'accepted' | 'rejected') {
    const updated = updateOfferStatus(id, status)
    if (!updated) {
      throw new Error('Bid not found')
    }
    
    // 입찰이 승인되면 관련 차량 요청의 상태를 'matched'로 변경
    if (status === 'accepted') {
      const offer = getOfferById(id)
      if (offer) {
        updateCarRequest(offer.requestId, { status: 'matched' })
      }
    }
    
    const offer = getOfferById(id)
    return { success: true, data: offer }
  }
}