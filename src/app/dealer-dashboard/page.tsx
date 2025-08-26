'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { 
  TruckIcon, 
  CurrencyDollarIcon, 
  CalendarIcon, 
  MapPinIcon,
  EyeIcon,
  PlusIcon,
  FunnelIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'

interface CarRequest {
  id: string
  userId: string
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
  status: 'active' | 'expired' | 'matched' | 'received_offers'
  createdAt: string
  updatedAt: string
}

interface DealerOffer {
  id: string
  requestId: string
  dealerId: string
  offerPrice: number
  vehicleInfo: {
    brand: string
    model: string
    year: number
    price: number
    mileage: number
    location: string
  }
  status: 'pending' | 'accepted' | 'rejected'
  createdAt: string
  updatedAt: string
}

export default function DealerDashboard() {
  const [requests, setRequests] = useState<CarRequest[]>([])
  const [myOffers, setMyOffers] = useState<DealerOffer[]>([])
  const [filteredRequests, setFilteredRequests] = useState<CarRequest[]>([])
  const [offeredRequestIds, setOfferedRequestIds] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('')
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [activeTab, setActiveTab] = useState<'available' | 'my-offers'>('available')
  const [isLoading, setIsLoading] = useState(true)
  const [requestIdToOfferId, setRequestIdToOfferId] = useState<Record<string, string>>({})
  const { data: session, status } = useSession()
  const router = useRouter()
  
  // 원시값으로 추출
  const userId = session?.user?.id ?? ''
  const userRole = session?.user?.role ?? ''

  useEffect(() => {
    if (status === 'loading') return

    if (!session) {
      router.push('/login')
      return
    }

    if (userRole !== 'DEALER') {
      alert('딜러 계정만 접근 가능합니다.')
      router.push('/dashboard')
      return
    }

    // 딜러이고 로딩 상태일 때만 fetch (중복 호출 방지)
    if (userId && userRole === 'DEALER' && isLoading) {
      fetchData()
    }
  }, [status, userId, userRole, isLoading]) // 원시값만 deps, 로딩 상태로 중복 방지

  const fetchData = async () => {
    try {
      // 활성 상태인 차량 요청 가져오기 (DB enum은 대문자)
      const response = await fetch('/api/car-requests?status=ACTIVE')
      const result = await response.json()
      
      if (result.success && Array.isArray(result.data)) {
        const normalizedRequests: CarRequest[] = result.data.map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          brand: r.brand,
          model: r.model,
          yearFrom: r.year_from,
          yearTo: r.year_to,
          budgetMin: r.budget_min,
          budgetMax: r.budget_max,
          region: r.region,
          mileageMax: r.mileage_max,
          fuelType: r.fuel_type,
          transmission: r.transmission,
          color: r.color,
          description: r.description,
          status: (r.status || 'ACTIVE').toString().toLowerCase() as any,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        }))
        setRequests(normalizedRequests)
        setFilteredRequests(normalizedRequests)
      }

      // 내 입찰 가져오기 → UI에 맞게 정규화
      const bidsResponse = await fetch(`/api/bids?dealerId=${session?.user?.id}`)
      const bidsResult = await bidsResponse.json()
      
      if (bidsResult.success && Array.isArray(bidsResult.data)) {
        const normalizedOffers: DealerOffer[] = bidsResult.data.map((b: any) => ({
          id: b.id,
          requestId: b.request_id,
          dealerId: b.dealer_id,
          offerPrice: b.offer_price,
          vehicleInfo: {
            brand: b.vehicles?.brand || '(브랜드 없음)',
            model: b.vehicles?.model || '',
            year: b.vehicles?.year || 0,
            price: b.vehicles?.price || b.offer_price || 0,
            mileage: b.vehicles?.mileage || 0,
            location: b.car_requests?.region || '',
          },
          status: (b.status || 'PENDING').toString().toLowerCase(),
          createdAt: b.created_at,
          updatedAt: b.updated_at,
        }))
        setMyOffers(normalizedOffers)
        setOfferedRequestIds(normalizedOffers.map(o => o.requestId))
        const map: Record<string, string> = {}
        normalizedOffers.forEach(o => { map[o.requestId] = o.id })
        setRequestIdToOfferId(map)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 필터링
  useEffect(() => {
    let filtered = requests

    if (searchTerm) {
      filtered = filtered.filter(req => 
        req.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.region.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedBrand) {
      filtered = filtered.filter(req => req.brand === selectedBrand)
    }

    if (priceRange.min) {
      filtered = filtered.filter(req => req.budgetMax >= parseInt(priceRange.min))
    }

    if (priceRange.max) {
      filtered = filtered.filter(req => req.budgetMin <= parseInt(priceRange.max))
    }

    setFilteredRequests(filtered)
  }, [searchTerm, selectedBrand, priceRange, requests])

  const formatPrice = (price: number) => {
    return `${price.toLocaleString()}만원`
  }

  const formatDate = (dateString: string | Date) => {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString
    if (isNaN(date.getTime())) return '유효하지 않은 날짜'
    return date.toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'received_offers':
        return 'bg-yellow-100 text-yellow-800'
      case 'pending':
        return 'bg-blue-100 text-blue-800'
      case 'accepted':
        return 'bg-green-100 text-green-800'
      case 'rejected':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return '신규'
      case 'received_offers':
        return '제안있음'
      case 'pending':
        return '대기중'
      case 'accepted':
        return '수락됨'
      case 'rejected':
        return '거절됨'
      default:
        return status
    }
  }

  const brands = [...new Set(requests.map(req => req.brand))]

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-4">
              <Link href="/" className="flex items-center text-gray-600 hover:text-gray-900">
                <TruckIcon className="h-6 w-6 mr-2" />
                WantCar
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">딜러 대시보드</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">환영합니다, {session?.user?.name}님</span>
              <button
                onClick={async () => {
                  const { signOut } = await import('next-auth/react')
                  signOut({ callbackUrl: '/' })
                }}
                className="text-sm text-gray-600 hover:text-gray-800"
              >
                로그아웃
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TruckIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">활성 요청</p>
                <p className="text-2xl font-semibold text-gray-900">{requests.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CurrencyDollarIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">내 제안</p>
                <p className="text-2xl font-semibold text-gray-900">{myOffers.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <CalendarIcon className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">성사된 거래</p>
                <p className="text-2xl font-semibold text-gray-900">{myOffers.filter(o => o.status === 'accepted').length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('available')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'available'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                제안 가능한 요청 ({filteredRequests.length})
              </button>
              <button
                onClick={() => setActiveTab('my-offers')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'my-offers'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                내 제안 ({myOffers.length})
              </button>
            </nav>
          </div>
        </div>

        {activeTab === 'available' && (
          <>
            {/* Filters */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="flex flex-col md:flex-row md:items-center md:space-x-4 space-y-4 md:space-y-0">
                <div className="flex-1">
                  <div className="relative">
                    <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="브랜드, 모델, 지역으로 검색..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                
                <div className="flex space-x-4">
                  <select
                    className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                  >
                    <option value="">모든 브랜드</option>
                    {brands.map(brand => (
                      <option key={brand} value={brand}>{brand}</option>
                    ))}
                  </select>
                  
                  <input
                    type="number"
                    placeholder="최소가격"
                    className="w-24 border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={priceRange.min}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                  />
                  
                  <input
                    type="number"
                    placeholder="최대가격"
                    className="w-24 border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={priceRange.max}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Requests Grid */}
            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredRequests.map(request => {
                const hasOffered = offeredRequestIds.includes(request.id)
                return (
                <div key={request.id} className={`rounded-lg p-6 transition-shadow shadow-md ${hasOffered ? 'bg-green-50 border border-green-200' : 'bg-white hover:shadow-lg'}`}>
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        {request.brand} {request.model}
                      </h3>
                      <p className="text-gray-600">
                        {request.yearFrom}년 ~ {request.yearTo}년
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                      {getStatusText(request.status)}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <CurrencyDollarIcon className="h-4 w-4 mr-2" />
                      {formatPrice(request.budgetMin)} ~ {formatPrice(request.budgetMax)}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPinIcon className="h-4 w-4 mr-2" />
                      {request.region}
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <CalendarIcon className="h-4 w-4 mr-2" />
                      {formatDate(request.createdAt)}
                    </div>
                    {hasOffered && (
                      <div className="text-xs inline-flex items-center px-2 py-1 rounded bg-green-100 text-green-700 font-medium">
                        이미 제안함
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 pt-4 border-t">
                    <Link
                      href={`/detail?id=${request.id}`}
                      className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      <EyeIcon className="h-4 w-4 mr-1" />
                      상세보기
                    </Link>
                    {hasOffered ? (
                      <Link
                        href={`/offer-detail?id=${requestIdToOfferId[request.id]}`}
                        className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        제안 수정하기
                      </Link>
                    ) : (
                      <Link
                        href={`/make-offer?requestId=${request.id}`}
                        className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        <PlusIcon className="h-4 w-4 mr-1" />
                        제안하기
                      </Link>
                    )}
                  </div>
                </div>
              )})}
            </div>

            {filteredRequests.length === 0 && (
              <div className="text-center py-12">
                <TruckIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">조건에 맞는 요청이 없습니다</h3>
                <p className="text-gray-500">다른 검색 조건을 시도해보세요.</p>
              </div>
            )}
          </>
        )}

        {activeTab === 'my-offers' && (
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {myOffers.map(offer => (
              <div key={offer.id} className="bg-white rounded-lg shadow-md p-6">
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {(offer.vehicleInfo?.brand) || '(브랜드 없음)'} {offer.vehicleInfo?.model || ''}
                    </h3>
                    {offer.vehicleInfo?.year ? (
                      <p className="text-gray-600">{offer.vehicleInfo.year}년형</p>
                    ) : null}
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(offer.status)}`}>
                    {getStatusText(offer.status)}
                  </span>
                </div>

                {/* Details */}
                <div className="space-y-2 mb-4">
                  {typeof offer.vehicleInfo?.price === 'number' && (
                    <p className="text-sm"><strong>가격:</strong> {formatPrice(offer.vehicleInfo.price)}</p>
                  )}
                  {typeof offer.vehicleInfo?.mileage === 'number' && (
                    <p className="text-sm"><strong>주행거리:</strong> {offer.vehicleInfo.mileage.toLocaleString()}km</p>
                  )}
                  {offer.vehicleInfo?.location && (
                    <p className="text-sm"><strong>위치:</strong> {offer.vehicleInfo.location}</p>
                  )}
                  <p className="text-sm"><strong>제안일:</strong> {formatDate(offer.createdAt)}</p>
                </div>

                {/* Actions */}
                <Link
                  href={`/offer-detail?id=${offer.id}`}
                  className="w-full flex items-center justify-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  상세보기
                </Link>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'my-offers' && myOffers.length === 0 && (
          <div className="text-center py-12">
            <CurrencyDollarIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">제출한 제안이 없습니다</h3>
            <p className="text-gray-500">차량 요청에 제안을 해보세요!</p>
          </div>
        )}
      </div>
    </div>
  )
}