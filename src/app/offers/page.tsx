'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeftIcon, 
  CheckIcon, 
  XMarkIcon, 
  EyeIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  TruckIcon,
  MapPinIcon
} from '@heroicons/react/24/outline'
import { 
  getCarRequestById, 
  getOffersByRequestId, 
  updateOfferStatus,
  CarRequest, 
  DealerOffer, 
  User,
  getUserById
} from '@/lib/data'

function OffersPageContent() {
  const [isLoading, setIsLoading] = useState(true)
  const [request, setRequest] = useState<CarRequest | null>(null)
  const [offers, setOffers] = useState<DealerOffer[]>([])
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [dealers, setDealers] = useState<{ [key: string]: User }>({})
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = searchParams?.get('requestId') ?? ''

  useEffect(() => {
    if (!requestId) {
      router.push('/dashboard')
      return
    }

    // 사용자 인증 확인
    const userData = localStorage.getItem('currentUser')
    if (!userData) {
      router.push('/login')
      return
    }

    const user = JSON.parse(userData)
    setCurrentUser(user)
    
    // 차량 요청 정보 가져오기
    const requestData = getCarRequestById(requestId)
    if (!requestData) {
      alert('차량 요청을 찾을 수 없습니다.')
      router.push('/dashboard')
      return
    }

    // 본인의 요청인지 확인 (구매자만)
    if (user.role === 'BUYER' && requestData.userId !== user.id) {
      alert('접근 권한이 없습니다.')
      router.push('/dashboard')
      return
    }

    setRequest(requestData)
    
    // 제안들 가져오기
    const requestOffers = getOffersByRequestId(requestId)
    setOffers(requestOffers)

    // 딜러 정보 가져오기
    const dealerData: { [key: string]: User } = {}
    requestOffers.forEach(offer => {
      const dealer = getUserById(offer.dealerId)
      if (dealer) {
        dealerData[offer.dealerId] = dealer
      }
    })
    setDealers(dealerData)

    setIsLoading(false)
  }, [requestId, router])

  const handleOfferAction = async (offerId: string, action: 'accepted' | 'rejected') => {
    if (!confirm(`정말로 이 제안을 ${action === 'accepted' ? '수락' : '거절'}하시겠습니까?`)) {
      return
    }

    const success = updateOfferStatus(offerId, action)
    if (success) {
      // 상태 업데이트
      setOffers(offers.map(offer => 
        offer.id === offerId ? { ...offer, status: action } : offer
      ))
      alert(`제안이 ${action === 'accepted' ? '수락' : '거절'}되었습니다.`)
      
      // 수락된 경우 다른 제안들을 거절 상태로 변경할지 물어보기
      if (action === 'accepted') {
        const shouldRejectOthers = confirm('다른 제안들을 자동으로 거절하시겠습니까?')
        if (shouldRejectOthers) {
          const otherOffers = offers.filter(offer => offer.id !== offerId && offer.status === 'pending')
          otherOffers.forEach(offer => {
            updateOfferStatus(offer.id, 'rejected')
          })
          setOffers(offers.map(offer => 
            offer.id === offerId 
              ? { ...offer, status: 'accepted' }
              : offer.status === 'pending' 
                ? { ...offer, status: 'rejected' }
                : offer
          ))
        }
      }
    } else {
      alert('처리 중 오류가 발생했습니다.')
    }
  }

  const formatPrice = (price: number) => {
    return `${price.toLocaleString()}만원`
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'accepted':
        return 'bg-green-100 text-green-800'
      case 'rejected':
        return 'bg-red-100 text-red-800'
      case 'expired':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '대기중'
      case 'accepted':
        return '수락됨'
      case 'rejected':
        return '거절됨'
      case 'expired':
        return '만료됨'
      default:
        return status
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">제안을 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">요청을 찾을 수 없습니다</h2>
          <Link href="/dashboard" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
            대시보드로 돌아가기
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
                대시보드
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">받은 제안</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">환영합니다, {currentUser?.name}님</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 요청 정보 요약 */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                {request.brand} {request.model}
              </h2>
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center">
                  <CalendarIcon className="h-4 w-4 mr-1" />
                  {request.yearFrom}년 ~ {request.yearTo}년
                </div>
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                  {formatPrice(request.budgetMin)} ~ {formatPrice(request.budgetMax)}
                </div>
                <div className="flex items-center">
                  <MapPinIcon className="h-4 w-4 mr-1" />
                  {request.region}
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">등록일: {formatDate(request.createdAt)}</p>
              <p className="text-lg font-semibold text-blue-600">{offers.length}개의 제안</p>
            </div>
          </div>
        </div>

        {/* 제안 목록 */}
        {offers.length === 0 ? (
          <div className="text-center py-12">
            <TruckIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">아직 받은 제안이 없습니다</h3>
            <p className="text-gray-500">딜러들의 제안을 기다려보세요!</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">
                총 {offers.length}개의 제안
              </h2>
              <div className="flex space-x-4 text-sm text-gray-600">
                <span>대기중: {offers.filter(o => o.status === 'pending').length}</span>
                <span>수락됨: {offers.filter(o => o.status === 'accepted').length}</span>
                <span>거절됨: {offers.filter(o => o.status === 'rejected').length}</span>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {offers.map(offer => (
                <div key={offer.id} className="bg-white rounded-lg shadow-md p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        {offer.vehicleInfo.brand} {offer.vehicleInfo.model}
                      </h3>
                      <p className="text-gray-600">{offer.vehicleInfo.year}년형</p>
                      <p className="text-sm text-gray-500">
                        딜러: {dealers[offer.dealerId]?.name || '알수없음'}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(offer.status)}`}>
                      {getStatusText(offer.status)}
                    </span>
                  </div>

                  {/* 차량 정보 */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-600">가격</p>
                      <p className="font-semibold text-lg text-blue-600">{formatPrice(offer.vehicleInfo.price)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">주행거리</p>
                      <p className="font-medium">{offer.vehicleInfo.mileage.toLocaleString()}km</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">위치</p>
                      <p className="font-medium">{offer.vehicleInfo.location}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">유효기간</p>
                      <p className="font-medium">{formatDate(offer.validUntil)}</p>
                    </div>
                  </div>

                  {/* 추가 정보 */}
                  <div className="space-y-2 mb-4">
                    <div>
                      <p className="text-sm font-medium text-gray-700">차량 상태</p>
                      <p className="text-sm text-gray-600 bg-gray-50 p-2 rounded">{offer.condition}</p>
                    </div>
                    
                    {offer.dealerComment && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">딜러 메시지</p>
                        <p className="text-sm text-gray-600 bg-blue-50 p-2 rounded">{offer.dealerComment}</p>
                      </div>
                    )}
                  </div>

                  {/* 액션 버튼 */}
                  <div className="flex space-x-2 pt-4 border-t">
                    <Link
                      href={`/offer-detail?id=${offer.id}`}
                      className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      <EyeIcon className="h-4 w-4 mr-1" />
                      상세보기
                    </Link>
                    
                    {offer.status === 'pending' && currentUser?.role === 'BUYER' && (
                      <>
                        <button
                          onClick={() => handleOfferAction(offer.id, 'accepted')}
                          className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          <CheckIcon className="h-4 w-4 mr-1" />
                          수락
                        </button>
                        
                        <button
                          onClick={() => handleOfferAction(offer.id, 'rejected')}
                          className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                        >
                          <XMarkIcon className="h-4 w-4 mr-1" />
                          거절
                        </button>
                      </>
                    )}
                    
                    {offer.status === 'accepted' && (
                      <div className="flex-1 text-center px-3 py-2 text-sm bg-green-100 text-green-700 rounded font-medium">
                        거래 성사! 연락처를 확인하세요.
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function OffersPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <OffersPageContent />
    </Suspense>
  )
}