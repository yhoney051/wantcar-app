'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { ArrowLeftIcon, TruckIcon, UserIcon } from '@heroicons/react/24/outline'
import { CAR_BRANDS, FUEL_TYPES, TRANSMISSION_TYPES, COLORS, REGIONS } from '@/lib/constants'

interface OfferFormData {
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
  condition: string
  dealerComment: string
  validUntil: string
}

function MakeOfferPageContent() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [request, setRequest] = useState<any | null>(null)
  const { data: session, status } = useSession()
  const [formData, setFormData] = useState<OfferFormData>({
    vehicleInfo: {
      brand: '',
      model: '',
      year: 2020,
      mileage: 50000,
      price: 2000,
      fuelType: '가솔린',
      transmission: '자동',
      color: '흰색',
      location: '서울'
    },
    condition: '',
    dealerComment: '',
    validUntil: ''
  })
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestId = searchParams?.get('requestId')

  useEffect(() => {
    if (!requestId) {
      router.push('/dealer-dashboard')
      return
    }

    // 인증 확인
    if (status === 'loading') return
    
    if (status === 'unauthenticated') {
      router.push('/login')
      return
    }

    if (session?.user.role !== 'DEALER') {
      alert('딜러 계정만 접근 가능합니다.')
      router.push('/dashboard')
      return
    }
    
    // 차량 요청 정보 가져오기
    fetchCarRequest()
  }, [requestId, session, status, router])

  const fetchCarRequest = async () => {
    try {
      const response = await fetch(`/api/car-requests/${requestId}`)
      const result = await response.json()
      
      if (!response.ok || !result.success) {
        alert('차량 요청을 찾을 수 없습니다.')
        router.push('/dealer-dashboard')
        return
      }

      const apiData = result.data
      // API 응답(snake_case)과 기존 코드(camelCase) 혼용으로 인한 NaN 방지: 정규화
      const normalized = {
        ...apiData,
        yearFrom: apiData.yearFrom ?? apiData.year_from ?? null,
        yearTo: apiData.yearTo ?? apiData.year_to ?? null,
        budgetMin: apiData.budgetMin ?? apiData.budget_min ?? null,
        budgetMax: apiData.budgetMax ?? apiData.budget_max ?? null,
      }

      setRequest(normalized)
      
      // 폼 초기값 설정 (요청된 차량 정보로)
      setFormData(prev => {
        const yFrom = Number(normalized.yearFrom)
        const yTo = Number(normalized.yearTo)
        const avgYear = Number.isFinite(yFrom) && Number.isFinite(yTo)
          ? Math.floor((yFrom + yTo) / 2)
          : prev.vehicleInfo.year

        const bMin = Number(normalized.budgetMin)
        const bMax = Number(normalized.budgetMax)
        const avgPrice = Number.isFinite(bMin) && Number.isFinite(bMax)
          ? Math.floor((bMin + bMax) / 2)
          : prev.vehicleInfo.price

        return ({
          ...prev,
          vehicleInfo: {
            ...prev.vehicleInfo,
            brand: apiData.brand || prev.vehicleInfo.brand,
            model: apiData.model || prev.vehicleInfo.model,
            year: avgYear,
            price: avgPrice
          }
        })
      })
      
      // 유효 기간을 7일 후로 설정
      const validDate = new Date()
      validDate.setDate(validDate.getDate() + 7)
      setFormData(prev => ({
        ...prev,
        validUntil: validDate.toISOString().split('T')[0]
      }))

      setIsLoading(false)
    } catch (error) {
      console.error('Error fetching car request:', error)
      alert('요청 정보를 가져오는 중 오류가 발생했습니다.')
      router.push('/dealer-dashboard')
    }
  }

  const handleVehicleInfoChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      vehicleInfo: {
        ...prev.vehicleInfo,
        [name]: ['year', 'mileage', 'price'].includes(name) ? parseInt(value) || 0 : value
      }
    }))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!request || !session) return

    // 기본 유효성 검사
    if (!formData.vehicleInfo.brand || !formData.vehicleInfo.model) {
      alert('차량 브랜드와 모델을 입력해주세요.')
      return
    }

    const rMin = (request as any).budgetMin ?? (request as any).budget_min
    const rMax = (request as any).budgetMax ?? (request as any).budget_max
    if (
      typeof rMin === 'number' && typeof rMax === 'number' &&
      (formData.vehicleInfo.price < rMin || formData.vehicleInfo.price > rMax)
    ) {
      alert(`제안 가격은 ${rMin}만원 ~ ${rMax}만원 사이여야 합니다.`)
      return
    }

    const yFrom = (request as any).yearFrom ?? (request as any).year_from
    const yTo = (request as any).yearTo ?? (request as any).year_to
    if (
      typeof yFrom === 'number' && typeof yTo === 'number' &&
      (formData.vehicleInfo.year < yFrom || formData.vehicleInfo.year > yTo)
    ) {
      alert(`차량 연식은 ${yFrom}년 ~ ${yTo}년 사이여야 합니다.`)
      return
    }

    setIsSubmitting(true)
    
    try {
      // 기존 입찰 존재 여부 사전 체크
      const exist = await fetch(`/api/bids?requestId=${request.id}&dealerId=${session.user.id}`)
      const existJson = await exist.json()
      if (existJson.success && Array.isArray(existJson.data) && existJson.data.length > 0) {
        alert('이미 이 요청에 대해 제출한 제안이 있습니다.')
        router.push('/dealer-dashboard')
        return
      }

      const bidData = {
        request_id: request.id,
        dealer_id: session.user.id,
        vehicle_data: {
          brand: formData.vehicleInfo.brand,
          model: formData.vehicleInfo.model,
          year: formData.vehicleInfo.year,
          mileage: formData.vehicleInfo.mileage,
          fuel_type: formData.vehicleInfo.fuelType,
          transmission: formData.vehicleInfo.transmission,
          color: formData.vehicleInfo.color,
          condition: formData.condition,
          engine: null,
          displacement: null,
          options: [],
          accident_history: null,
          images: [],
          inspection_date: null
        },
        offer_price: formData.vehicleInfo.price,
        description: formData.dealerComment
      }

      const response = await fetch('/api/bids', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bidData),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        alert('차량 제안이 성공적으로 등록되었습니다!')
        router.push('/dealer-dashboard')
      } else {
        alert(result.error || '제안 등록 중 오류가 발생했습니다.')
      }
    } catch (error) {
      console.error('Error submitting bid:', error)
      alert('제안 등록 중 오류가 발생했습니다.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatPrice = (price?: number) => {
    if (!price || typeof price !== 'number') return '가격 정보 없음'
    return `${price.toLocaleString()}만원`
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">요청 정보를 불러오는 중...</p>
        </div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">요청을 찾을 수 없습니다</h2>
          <Link href="/dealer-dashboard" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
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
              <Link href="/dealer-dashboard" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                대시보드
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">차량 제안하기</h1>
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
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 요청 정보 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">구매자 요청 정보</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {request.brand} {request.model}
                  </h3>
                  <p className="text-gray-600">{(request as any).yearFrom ?? (request as any).year_from}년 ~ {(request as any).yearTo ?? (request as any).year_to}년</p>
                </div>
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
                  {request.status === 'active' ? '활성' : '제안받음'}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">예산</span>
                  <span className="font-medium">{formatPrice((request as any).budgetMin ?? (request as any).budget_min)} ~ {formatPrice((request as any).budgetMax ?? (request as any).budget_max)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">희망 지역</span>
                  <span className="font-medium">{request.region}</span>
                </div>
                {request.mileage_max && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">최대 주행거리</span>
                    <span className="font-medium">{request.mileage_max.toLocaleString()}km</span>
                  </div>
                )}
                {request.fuel_type && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">연료</span>
                    <span className="font-medium">{request.fuel_type}</span>
                  </div>
                )}
                {request.transmission && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">변속기</span>
                    <span className="font-medium">{request.transmission}</span>
                  </div>
                )}
              </div>

              {request.description && (
                <div className="mt-4">
                  <h4 className="font-medium text-gray-900 mb-2">추가 요청사항</h4>
                  <p className="text-gray-600 bg-gray-50 p-3 rounded-lg">{request.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* 제안 입력 폼 */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">차량 제안 정보</h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* 차량 기본 정보 */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    브랜드 *
                  </label>
                  <select
                    name="brand"
                    value={formData.vehicleInfo.brand}
                    onChange={handleVehicleInfoChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">선택하세요</option>
                    {CAR_BRANDS.map(brand => (
                      <option key={brand} value={brand}>{brand}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    모델 *
                  </label>
                  <input
                    type="text"
                    name="model"
                    value={formData.vehicleInfo.model}
                    onChange={handleVehicleInfoChange}
                    placeholder="예: 소나타, K5, 320i"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    연식 *
                  </label>
                  <input
                    type="number"
                    name="year"
                    value={formData.vehicleInfo.year}
                    onChange={handleVehicleInfoChange}
                    min="2010"
                    max="2024"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    주행거리 (km) *
                  </label>
                  <input
                    type="number"
                    name="mileage"
                    value={formData.vehicleInfo.mileage}
                    onChange={handleVehicleInfoChange}
                    min="0"
                    step="1000"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    제안 가격 (만원) *
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.vehicleInfo.price}
                    onChange={handleVehicleInfoChange}
                    min="100"
                    step="100"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    요청 범위: {formatPrice((request as any).budgetMin ?? (request as any).budget_min)} ~ {formatPrice((request as any).budgetMax ?? (request as any).budget_max)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    차량 위치 *
                  </label>
                  <select
                    name="location"
                    value={formData.vehicleInfo.location}
                    onChange={handleVehicleInfoChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {REGIONS.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    연료 타입 *
                  </label>
                  <select
                    name="fuelType"
                    value={formData.vehicleInfo.fuelType}
                    onChange={handleVehicleInfoChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {FUEL_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    변속기 *
                  </label>
                  <select
                    name="transmission"
                    value={formData.vehicleInfo.transmission}
                    onChange={handleVehicleInfoChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {TRANSMISSION_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    색상 *
                  </label>
                  <select
                    name="color"
                    value={formData.vehicleInfo.color}
                    onChange={handleVehicleInfoChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {COLORS.map(color => (
                      <option key={color} value={color}>{color}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    제안 유효기간 *
                  </label>
                  <input
                    type="date"
                    name="validUntil"
                    value={formData.validUntil}
                    onChange={handleChange}
                    min={new Date().toISOString().split('T')[0]}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* 차량 상태 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  차량 상태 설명 *
                </label>
                <textarea
                  name="condition"
                  value={formData.condition}
                  onChange={handleChange}
                  rows={3}
                  placeholder="무사고, 금연차량, 정기점검 완료 등 차량 상태를 자세히 설명해주세요"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* 딜러 코멘트 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  추가 메시지
                </label>
                <textarea
                  name="dealerComment"
                  value={formData.dealerComment}
                  onChange={handleChange}
                  rows={3}
                  placeholder="구매자에게 전달할 메시지나 특별한 제안사항을 입력하세요"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? '제안 제출 중...' : '차량 제안 제출'}
                </button>
                
                <Link
                  href="/dealer-dashboard"
                  className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 text-center"
                >
                  취소
                </Link>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function MakeOfferPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <MakeOfferPageContent />
    </Suspense>
  )
}