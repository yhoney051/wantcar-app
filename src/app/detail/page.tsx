'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { ArrowLeftIcon, CalendarIcon, MapPinIcon, CurrencyDollarIcon, TruckIcon, CheckIcon, XMarkIcon, UserIcon } from '@heroicons/react/24/outline'

interface CarRequest {
  id: string
  user_id: string
  brand: string
  model: string
  year_from: number
  year_to: number
  budget_min: number
  budget_max: number
  region: string
  mileage_max?: number
  fuel_type?: string
  transmission?: string
  color?: string
  description?: string
  status: 'ACTIVE' | 'EXPIRED' | 'MATCHED' | 'CANCELLED'
  expires_at: string
  created_at: string
  updated_at: string
  users?: {
    id: string
    name: string
    email: string
    phone: string
  }
}

interface Bid {
  id: string
  requestId: string
  dealerId: string
  vehicleData: any
  offerPrice: number
  description: string
  status: 'pending' | 'accepted' | 'rejected'
  createdAt: string
  updatedAt: string
}

function DetailPageContent() {
  const [request, setRequest] = useState<CarRequest | null>(null)
  const [bids, setBids] = useState<Bid[]>([])
  const [myOfferId, setMyOfferId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<'latest' | 'price_desc' | 'price_asc' | 'mileage_desc' | 'mileage_asc' | 'year_desc' | 'year_asc'>('latest')
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const id = searchParams?.get('id')

  useEffect(() => {
    if (id) {
      fetchRequestAndBids()
    } else {
      setIsLoading(false)
    }
  }, [id])

  const fetchRequestAndBids = async () => {
    try {
      // 차량 요청 정보 가져오기
      const requestResponse = await fetch(`/api/car-requests/${id}`)
      const requestResult = await requestResponse.json()
      
      if (requestResult.success) {
        setRequest(requestResult.data)
        
        // 입찰 정보 가져오기
        const bidsResponse = await fetch(`/api/bids?requestId=${id}`)
        const bidsResult = await bidsResponse.json()
        
        if (bidsResult.success) {
          const normalized: Bid[] = (bidsResult.data as any[]).map((b: any) => ({
            id: b.id,
            requestId: b.request_id ?? b.requestId,
            dealerId: b.dealer_id ?? b.dealerId,
            vehicleData: b.vehicles ? {
              brand: b.vehicles.brand,
              model: b.vehicles.model,
              year: b.vehicles.year,
              mileage: b.vehicles.mileage,
              fuelType: b.vehicles.fuel_type,
              transmission: b.vehicles.transmission,
              color: b.vehicles.color,
            } : (b.vehicleData ?? null),
            offerPrice: (b.offer_price ?? b.offerPrice ?? b.vehicles?.price) ?? 0,
            description: b.description ?? '',
            status: String(b.status ?? '').toLowerCase(),
            createdAt: b.created_at ?? b.createdAt,
            updatedAt: b.updated_at ?? b.updatedAt,
          }))

          // 최신순으로 정렬
          normalized.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

          setBids(normalized)
          if (session?.user?.role === 'DEALER') {
            const mine = normalized.find(b => b.dealerId === session.user.id)
            setMyOfferId(mine?.id || null)
          }
        }
      }
    } catch (error) {
      console.error('Error loading request:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatPrice = (price?: number) => {
    if (!price || typeof price !== 'number') return '가격 정보 없음'
    return `${price.toLocaleString()}만원`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const handleBidAction = async (bidId: string, action: 'accepted' | 'rejected') => {
    if (!session || session.user.id !== request?.user_id) {
      alert('권한이 없습니다.')
      return
    }

    const confirmMessage = action === 'accepted' 
      ? '이 입찰을 승인하시겠습니까?' 
      : '이 입찰을 거절하시겠습니까?'
    
    if (!confirm(confirmMessage)) return

    try {
      const response = await fetch(`/api/bids/${bidId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: action }),
      })

      const result = await response.json()

      if (result.success) {
        alert(action === 'accepted' ? '입찰을 승인했습니다!' : '입찰을 거절했습니다.')
        fetchRequestAndBids() // 데이터 새로고침
      } else {
        alert('오류가 발생했습니다: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating bid:', error)
      alert('오류가 발생했습니다.')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'expired':
        return 'bg-gray-100 text-gray-800'
      case 'matched':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return '활성'
      case 'expired':
        return '만료'
      case 'matched':
        return '매칭완료'
      default:
        return '알수없음'
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">차량 정보를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!request || !id) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <TruckIcon className="h-12 w-12 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">차량 요청을 찾을 수 없습니다</h2>
          <p className="text-gray-600 mb-6">요청된 차량 정보가 존재하지 않거나 삭제되었습니다.</p>
          <Link href="/dashboard" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
            목록으로 돌아가기
          </Link>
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
              <Link href="/dashboard" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                목록으로
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">차량 요청 상세</h1>
            </div>
            <div className="flex items-center space-x-4">
              {session && (
                <>
                  <span className="text-sm text-gray-600">
                    안녕하세요, {session.user.name}님!
                  </span>
                  <Link href="/my-requests" className="text-sm text-gray-600 hover:text-gray-800 px-3 py-2">
                    내 요청
                  </Link>
                  <Link href="/profile" className="text-sm text-gray-600 hover:text-gray-800 px-3 py-2">
                    <UserIcon className="h-4 w-4 inline mr-1" />
                    내 정보
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="text-sm text-gray-600 hover:text-gray-800 px-3 py-2"
                  >
                    로그아웃
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          {/* Header Section */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {request.brand} {request.model}
              </h2>
              <p className="text-lg text-gray-600">
                {request.year_from}년 ~ {request.year_to}년
              </p>
            </div>
            <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
              {getStatusText(request.status)}
            </span>
          </div>

          {/* Details Grid */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">기본 정보</h3>
              
              <div className="flex items-center">
                <CurrencyDollarIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">예산 범위</p>
                  <p className="font-medium">{formatPrice(request.budget_min)} ~ {formatPrice(request.budget_max)}</p>
                </div>
              </div>
              
              <div className="flex items-center">
                <MapPinIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">희망 지역</p>
                  <p className="font-medium">{request.region}</p>
                </div>
              </div>

              {request.mileage_max && (
                <div className="flex items-center">
                  <TruckIcon className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm text-gray-500">최대 주행거리</p>
                    <p className="font-medium">{request.mileage_max.toLocaleString()}km</p>
                  </div>
                </div>
              )}

              <div className="flex items-center">
                <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm text-gray-500">등록일</p>
                  <p className="font-medium">{formatDate(request.created_at)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">추가 옵션</h3>
              
              {request.fuel_type && (
                <div>
                  <p className="text-sm text-gray-500">연료 타입</p>
                  <p className="font-medium">{request.fuel_type}</p>
                </div>
              )}

              {request.transmission && (
                <div>
                  <p className="text-sm text-gray-500">변속기</p>
                  <p className="font-medium">{request.transmission}</p>
                </div>
              )}

              {request.color && (
                <div>
                  <p className="text-sm text-gray-500">선호 색상</p>
                  <p className="font-medium">{request.color}</p>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {request.description && (
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">추가 요청사항</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">{request.description}</p>
              </div>
            </div>
          )}

          {/* Bids Section */}
          {session && session.user.id === request.user_id && bids.length > 0 && (
            <div className="border-t pt-6">
              <div className="flex items-end justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  받은 입찰 ({bids.length}개)
                </h3>
                <div className="flex items-center space-x-2">
                  <label className="text-sm text-gray-600">정렬</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="border rounded px-2 py-1 text-sm"
                  >
                    <option value="latest">최신순</option>
                    <option value="price_desc">가격 높은순</option>
                    <option value="price_asc">가격 낮은순</option>
                    <option value="mileage_desc">주행거리 많은순</option>
                    <option value="mileage_asc">주행거리 적은순</option>
                    <option value="year_desc">연식 최신순</option>
                    <option value="year_asc">연식 오래된순</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                {[...bids]
                  .sort((a, b) => {
                    if (sortBy === 'latest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                    if (sortBy === 'price_desc') return (b.offerPrice ?? 0) - (a.offerPrice ?? 0)
                    if (sortBy === 'price_asc') return (a.offerPrice ?? 0) - (b.offerPrice ?? 0)
                    if (sortBy === 'mileage_desc') return (b.vehicleData?.mileage ?? 0) - (a.vehicleData?.mileage ?? 0)
                    if (sortBy === 'mileage_asc') return (a.vehicleData?.mileage ?? 0) - (b.vehicleData?.mileage ?? 0)
                    if (sortBy === 'year_desc') return (b.vehicleData?.year ?? 0) - (a.vehicleData?.year ?? 0)
                    if (sortBy === 'year_asc') return (a.vehicleData?.year ?? 0) - (b.vehicleData?.year ?? 0)
                    return 0
                  })
                  .map(bid => (
                  <div key={bid.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <h4 className="font-semibold text-lg text-blue-600">
                            {formatPrice(bid.offerPrice)}
                          </h4>
                        </div>
                        
                        {bid.vehicleData && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3 text-sm">
                            <div>
                              <span className="text-gray-500">차량:</span>
                              <span className="ml-1 font-medium">
                                {bid.vehicleData.brand} {bid.vehicleData.model}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500">연식:</span>
                              <span className="ml-1">{bid.vehicleData.year}년</span>
                            </div>
                            <div>
                              <span className="text-gray-500">주행거리:</span>
                              <span className="ml-1">{bid.vehicleData.mileage?.toLocaleString()}km</span>
                            </div>
                            <div>
                              <span className="text-gray-500">연료:</span>
                              <span className="ml-1">{bid.vehicleData.fuelType}</span>
                            </div>
                          </div>
                        )}
                        
                        {bid.description && (
                          <p className="text-gray-600 text-sm mb-3">{bid.description}</p>
                        )}

                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>입찰일: {new Date(bid.createdAt).toString() !== 'Invalid Date' ? formatDate(bid.createdAt) : '-'}</span>
                          <Link href={`/offer-detail?id=${bid.id}`} className="text-blue-600 hover:underline">
                            상세보기
                          </Link>
                        </div>
                      </div>
                      
                      {/* 구매자 승인/거절 UI 제거 */}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-4 mt-8">
            {session ? (
              <>
                {session.user.role === 'DEALER' && (
                  myOfferId ? (
                    <Link
                      href={`/offer-detail?id=${myOfferId}`}
                      className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
                    >
                      입찰 수정하기
                    </Link>
                  ) : (
                    <Link 
                      href={`/make-offer?requestId=${request.id}`}
                      className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
                    >
                      입찰하기
                    </Link>
                  )
                )}
                <Link 
                  href="/dashboard" 
                  className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200"
                >
                  목록으로 돌아가기
                </Link>
              </>
            ) : (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex-1">
                  <p className="text-blue-800 text-sm mb-3">
                    딜러이신가요? 로그인하시면 이 요청에 입찰할 수 있습니다.
                  </p>
                  <div className="space-x-3">
                    <Link 
                      href="/login"
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 text-sm"
                    >
                      로그인하기
                    </Link>
                    <Link 
                      href="/register"
                      className="border border-blue-600 text-blue-600 px-4 py-2 rounded-md hover:bg-blue-50 text-sm"
                    >
                      회원가입하기
                    </Link>
                  </div>
                </div>
                <Link 
                  href="/dashboard" 
                  className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-200"
                >
                  목록으로 돌아가기
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default function DetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <DetailPageContent />
    </Suspense>
  )
}