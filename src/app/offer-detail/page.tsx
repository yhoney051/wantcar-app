'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { 
  ArrowLeftIcon, 
  CheckIcon, 
  XMarkIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  TruckIcon,
  MapPinIcon,
  UserIcon,
  PhoneIcon,
  EnvelopeIcon
} from '@heroicons/react/24/outline'
import { 
  getOfferById, 
  getCarRequestById,
  getUserById,
  updateOfferStatus,
  DealerOffer, 
  CarRequest,
  User
} from '@/lib/data'

// 편집 폼 컴포넌트
function EditOfferForm({ offer, onUpdate, onCancel }: {
  offer: any
  onUpdate: (data: any) => void
  onCancel: () => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    price: offer.offerPrice || offer.vehicleInfo.price || 0,
    brand: offer.vehicleInfo.brand || '',
    model: offer.vehicleInfo.model || '',
    year: offer.vehicleInfo.year || new Date().getFullYear(),
    mileage: offer.vehicleInfo.mileage || 0,
    fuelType: offer.vehicleInfo.fuelType || '가솔린',
    transmission: offer.vehicleInfo.transmission || '자동',
    color: offer.vehicleInfo.color || '',
    condition: offer.condition || '양호',
    dealerComment: offer.dealerComment || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // 유효성 검사
    if (!formData.brand.trim()) {
      alert('브랜드를 입력해주세요.')
      return
    }
    if (!formData.model.trim()) {
      alert('모델을 입력해주세요.')
      return
    }
    if (formData.price <= 0) {
      alert('올바른 가격을 입력해주세요.')
      return
    }
    if (formData.year < 2000 || formData.year > new Date().getFullYear() + 1) {
      alert('올바른 연식을 입력해주세요.')
      return
    }
    if (formData.mileage < 0) {
      alert('올바른 주행거리를 입력해주세요.')
      return
    }

    onUpdate(formData)
    setIsEditing(false)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: ['price', 'year', 'mileage'].includes(name) ? parseInt(value) || 0 : value
    }))
  }

  if (!isEditing) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">제안 수정</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setIsEditing(true)}
            className="flex-1 flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700"
          >
            전체 수정
          </button>
          <button
            onClick={onCancel}
            className="flex-1 flex items-center justify-center px-4 py-3 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            제안 취소
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">제안 수정</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* 차량 기본 정보 */}
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">브랜드 *</label>
            <input
              type="text"
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">모델 *</label>
            <input
              type="text"
              name="model"
              value={formData.model}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">연식 *</label>
            <input
              type="number"
              name="year"
              value={formData.year}
              onChange={handleChange}
              min="2000"
              max={new Date().getFullYear() + 1}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">주행거리 (km) *</label>
            <input
              type="number"
              name="mileage"
              value={formData.mileage}
              onChange={handleChange}
              min="0"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">제안 가격 (만원) *</label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              min="1"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">연료 타입</label>
            <select
              name="fuelType"
              value={formData.fuelType}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="가솔린">가솔린</option>
              <option value="디젤">디젤</option>
              <option value="하이브리드">하이브리드</option>
              <option value="전기">전기</option>
              <option value="LPG">LPG</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">변속기</label>
            <select
              name="transmission"
              value={formData.transmission}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="자동">자동</option>
              <option value="수동">수동</option>
              <option value="CVT">CVT</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">색상</label>
            <input
              type="text"
              name="color"
              value={formData.color}
              onChange={handleChange}
              placeholder="예: 화이트, 블랙"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">차량 상태</label>
          <select
            name="condition"
            value={formData.condition}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="최상">최상</option>
            <option value="상">상</option>
            <option value="양호">양호</option>
            <option value="보통">보통</option>
            <option value="하">하</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">딜러 메시지</label>
          <textarea
            name="dealerComment"
            value={formData.dealerComment}
            onChange={handleChange}
            rows={3}
            placeholder="차량에 대한 추가 설명이나 특이사항을 입력해주세요."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex space-x-4 pt-4">
          <button
            type="submit"
            className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-md hover:bg-blue-700"
          >
            수정 완료
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false)
              // 원래 값으로 리셋
              setFormData({
                price: offer.offerPrice || offer.vehicleInfo.price || 0,
                brand: offer.vehicleInfo.brand || '',
                model: offer.vehicleInfo.model || '',
                year: offer.vehicleInfo.year || new Date().getFullYear(),
                mileage: offer.vehicleInfo.mileage || 0,
                fuelType: offer.vehicleInfo.fuelType || '가솔린',
                transmission: offer.vehicleInfo.transmission || '자동',
                color: offer.vehicleInfo.color || '',
                condition: offer.condition || '양호',
                dealerComment: offer.dealerComment || ''
              })
            }}
            className="flex-1 bg-gray-600 text-white px-4 py-3 rounded-md hover:bg-gray-700"
          >
            취소
          </button>
        </div>
      </form>
    </div>
  )
}

function OfferDetailPageContent() {
  const [isLoading, setIsLoading] = useState(true)
  const [offer, setOffer] = useState<DealerOffer | null>(null)
  const [request, setRequest] = useState<CarRequest | null>(null)
  const [dealer, setDealer] = useState<User | null>(null)
  const [buyer, setBuyer] = useState<User | null>(null)
  const { data: session, status } = useSession()
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const offerId = searchParams?.get('id')

  useEffect(() => {
    if (!offerId) {
      router.push('/dashboard')
      return
    }
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }

    const load = async () => {
      try {
        const res = await fetch(`/api/bids/${offerId}`)
        const json = await res.json()
        if (!res.ok || !json.success) throw new Error(json.error || '제안을 찾을 수 없습니다.')

        const bid = json.data
        // 접근 권한: 딜러는 본인 입찰만, 구매자는 본인 요청의 입찰만
        const role = session.user.role
        const me = session.user.id
        if (role === 'DEALER' && bid.dealer_id !== me) {
          alert('접근 권한이 없습니다.')
          router.push('/dealer-dashboard')
          return
        }
        if (role === 'BUYER' && bid.car_requests?.user_id && bid.car_requests.user_id !== me) {
          alert('접근 권한이 없습니다.')
          router.push('/dashboard')
          return
        }

        // UI용 포맷팅
        const mappedOffer: any = {
          id: bid.id,
          dealerId: bid.dealer_id,
          requestId: bid.request_id,
          status: String(bid.status).toLowerCase(),
          createdAt: new Date(bid.created_at),
          validUntil: new Date(bid.updated_at || bid.created_at),
          vehicleInfo: {
            brand: bid.vehicles?.brand ?? '',
            model: bid.vehicles?.model ?? '',
            year: bid.vehicles?.year ?? 0,
            mileage: bid.vehicles?.mileage ?? 0,
            fuelType: bid.vehicles?.fuel_type ?? '',
            transmission: bid.vehicles?.transmission ?? '',
            color: bid.vehicles?.color ?? '',
            price: bid.offer_price ?? bid.vehicles?.price ?? 0,
            location: '',
          },
          condition: bid.vehicles?.condition ?? '양호',
          dealerComment: bid.description ?? '',
          offerPrice: bid.offer_price ?? bid.vehicles?.price ?? 0,
        }
        setOffer(mappedOffer)

        if (bid.car_requests) {
          const mappedReq: any = {
            id: bid.car_requests.id,
            brand: bid.car_requests.brand,
            model: bid.car_requests.model,
            yearFrom: bid.car_requests.year_from,
            yearTo: bid.car_requests.year_to,
            budgetMin: bid.car_requests.budget_min,
            budgetMax: bid.car_requests.budget_max,
            region: bid.car_requests.region,
            mileageMax: bid.car_requests.mileage_max,
            description: bid.car_requests.description,
          }
          setRequest(mappedReq)
        }

        // 딜러/구매자 정보 매핑
        if (bid.users) {
          setDealer({ id: bid.users.id, name: bid.users.name, email: bid.users.email, phone: bid.users.phone } as any)
        }
        if (bid.car_requests?.user_id) {
          setBuyer({ id: bid.car_requests.user_id } as any)
        }

        setIsLoading(false)
      } catch (e) {
        alert(e instanceof Error ? e.message : '오류가 발생했습니다.')
        router.push('/dashboard')
      }
    }
    load()
  }, [offerId, status, session, router])

  const handleOfferAction = async (action: 'accepted' | 'rejected') => {
    if (!offer || !session) return

    if (!confirm(`정말로 이 제안을 ${action === 'accepted' ? '수락' : '거절'}하시겠습니까?`)) {
      return
    }

    try {
      const res = await fetch(`/api/bids/${offer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: action }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '처리 실패')
      setOffer({ ...offer, status: action })
      alert(`제안이 ${action === 'accepted' ? '수락' : '거절'}되었습니다.`)
    } catch (e: any) {
      alert(e.message || '처리 중 오류가 발생했습니다.')
    }
  }

  const handleEditOffer = async (updated: any) => {
    if (!offer || !session) return
    if (offer.status !== 'pending') {
      alert('대기중 상태에서만 수정할 수 있습니다.')
      return
    }
    try {
      const payload: any = { 
        dealer_id: session.user.id,
        offer_price: updated.price,
        description: updated.dealerComment || '',
        vehicle: {
          brand: updated.brand,
          model: updated.model,
          year: updated.year,
          mileage: updated.mileage,
          fuel_type: updated.fuelType,
          transmission: updated.transmission,
          color: updated.color,
          condition: updated.condition
        }
      }
      
      const res = await fetch(`/api/bids/${offer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || '수정 실패')
      alert('제안이 수정되었습니다.')
      location.reload() // 페이지 새로고침으로 업데이트된 데이터 반영
    } catch (e: any) {
      alert(e.message || '수정 중 오류가 발생했습니다.')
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
          <p className="text-gray-600">제안 정보를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!offer || !request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">제안을 찾을 수 없습니다</h2>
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
              <Link 
                href={session?.user.role === 'DEALER' ? '/dealer-dashboard' : '/dashboard'} 
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                {session?.user.role === 'DEALER' ? '딜러 대시보드' : '대시보드'}
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">제안 상세</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">환영합니다, {session?.user.name}님</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 제안 정보 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900">제안 차량</h2>
                <h3 className="text-xl text-gray-700">{offer.vehicleInfo.brand} {offer.vehicleInfo.model}</h3>
                <p className="text-gray-600">{offer.vehicleInfo.year}년형</p>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(offer.status)}`}>
                {getStatusText(offer.status)}
              </span>
            </div>

            {/* 차량 상세 정보 */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">제안 가격</p>
                <p className="text-2xl font-bold text-blue-600">{formatPrice(offer.vehicleInfo.price)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">주행거리</p>
                <p className="text-xl font-semibold">{offer.vehicleInfo.mileage.toLocaleString()}km</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">연료</p>
                <p className="text-lg font-medium">{offer.vehicleInfo.fuelType}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">변속기</p>
                <p className="text-lg font-medium">{offer.vehicleInfo.transmission}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">색상</p>
                <p className="text-lg font-medium">{offer.vehicleInfo.color}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">위치</p>
                <p className="text-lg font-medium">{offer.vehicleInfo.location}</p>
              </div>
            </div>

            {/* 차량 상태 */}
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-3">차량 상태</h4>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-gray-700">{offer.condition}</p>
              </div>
            </div>

            {/* 딜러 메시지 */}
            {offer.dealerComment && (
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">딜러 메시지</h4>
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-gray-700">{offer.dealerComment}</p>
                </div>
              </div>
            )}

            {/* 제안 정보 */}
            <div className="border-t pt-4">
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <p>제안일: {formatDate(offer.createdAt)}</p>
                </div>
                <div>
                  <p>유효기간: {formatDate(offer.validUntil)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* 원래 요청 정보 & 연락처 */}
          <div className="space-y-6">
            {/* 원래 요청 정보 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">원래 요청 정보</h2>
              
              <div className="space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-700">
                    {request.brand} {request.model}
                  </h3>
                  <p className="text-gray-600">{request.yearFrom}년 ~ {request.yearTo}년</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">예산</p>
                    <p className="font-medium">{formatPrice(request.budgetMin)} ~ {formatPrice(request.budgetMax)}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">희망 지역</p>
                    <p className="font-medium">{request.region}</p>
                  </div>
                  {request.mileageMax && (
                    <div>
                      <p className="text-gray-600">최대 주행거리</p>
                      <p className="font-medium">{request.mileageMax.toLocaleString()}km</p>
                    </div>
                  )}
                </div>

                {request.description && (
                  <div className="mt-4">
                    <p className="text-sm text-gray-600">추가 요청사항</p>
                    <div className="bg-gray-50 p-3 rounded mt-2">
                      <p className="text-sm text-gray-700">{request.description}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 연락처 정보: 구매자가 상세 열면 항상 표시 */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">딜러 연락처</h2>
              {dealer ? (
                  <div className="space-y-3">
                    <h3 className="text-lg font-medium text-gray-700">담당 딜러</h3>
                    <div className="bg-green-50 p-4 rounded-lg space-y-2">
                      <div className="flex items-center">
                        <UserIcon className="h-5 w-5 text-gray-600 mr-2" />
                        <span className="font-medium">{dealer.name}</span>
                      </div>
                      <div className="flex items-center">
                        <PhoneIcon className="h-5 w-5 text-gray-600 mr-2" />
                        <span>{dealer.phone}</span>
                      </div>
                      <div className="flex items-center">
                        <EnvelopeIcon className="h-5 w-5 text-gray-600 mr-2" />
                        <span>{dealer.email}</span>
                      </div>
                    </div>
                  </div>
              ) : (
                <p className="text-gray-600">딜러 정보를 불러오는 중이거나 제공되지 않았습니다.</p>
              )}
            </div>

            {/* 구매자 액션 UI 제거: 대신 딜러 연락처 CTA 고정 표기 */}

            {session?.user.role === 'DEALER' && offer.status === 'pending' && (
              <EditOfferForm offer={offer} onUpdate={handleEditOffer} onCancel={async () => {
                if (!confirm('정말 이 제안을 취소하시겠습니까? 삭제 후 되돌릴 수 없습니다.')) return
                try {
                  const res = await fetch(`/api/bids/${offer.id}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ dealer_id: session.user.id })
                  })
                  const json = await res.json().catch(() => ({ success: res.ok }))
                  if (!res.ok || !json.success) throw new Error(json.error || '삭제 실패')
                  alert('제안이 취소되었습니다.')
                  router.push('/dealer-dashboard')
                } catch (e: any) {
                  alert(e.message || '삭제 중 오류가 발생했습니다.')
                }
              }} />
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default function OfferDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <OfferDetailPageContent />
    </Suspense>
  )
}