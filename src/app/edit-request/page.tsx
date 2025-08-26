'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { useSession } from 'next-auth/react'
import { CAR_BRANDS, FUEL_TYPES, TRANSMISSION_TYPES, COLORS, REGIONS } from '@/lib/constants'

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
}

interface CarRequestFormData {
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
}

function EditRequestPageContent() {
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [request, setRequest] = useState<CarRequest | null>(null)
  const [formData, setFormData] = useState<CarRequestFormData>({
    brand: '',
    model: '',
    yearFrom: 2020,
    yearTo: 2024,
    budgetMin: 1000,
    budgetMax: 3000,
    region: '서울',
    mileageMax: 50000,
    fuelType: '가솔린',
    transmission: '자동',
    color: '',
    description: ''
  })
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams?.get('id')
  const { data: session, status } = useSession()

  useEffect(() => {
    if (status === 'loading') return

    if (!session) {
      router.push('/login')
      return
    }

    if (session.user.role === 'DEALER') {
      router.push('/dealer-dashboard')
      return
    }

    if (!id) {
      router.push('/my-requests')
      return
    }

    fetchCarRequest()
  }, [id, session, status, router])

  const fetchCarRequest = async () => {
    try {
      const response = await fetch(`/api/car-requests/${id}`)
      const result = await response.json()

      if (!result.success) {
        alert('요청을 찾을 수 없습니다.')
        router.push('/my-requests')
        return
      }

      const requestData = result.data

      // 본인의 요청인지 확인
      if (requestData.user_id !== session?.user?.id) {
        alert('수정 권한이 없습니다.')
        router.push('/my-requests')
        return
      }

      setRequest(requestData)
      setFormData({
        brand: requestData.brand,
        model: requestData.model,
        yearFrom: requestData.year_from,
        yearTo: requestData.year_to,
        budgetMin: requestData.budget_min,
        budgetMax: requestData.budget_max,
        region: requestData.region,
        mileageMax: requestData.mileage_max,
        fuelType: requestData.fuel_type,
        transmission: requestData.transmission,
        color: requestData.color,
        description: requestData.description
      })
    } catch (error) {
      console.error('Error fetching car request:', error)
      alert('요청을 불러오는 중 오류가 발생했습니다.')
      router.push('/my-requests')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name.includes('year') || name.includes('budget') || name === 'mileageMax' 
        ? parseInt(value) || 0
        : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!request) return

    setIsSaving(true)
    
    try {
      // API에서 기대하는 snake_case 형식으로 변환
      const apiData = {
        brand: formData.brand,
        model: formData.model,
        year_from: formData.yearFrom,
        year_to: formData.yearTo,
        budget_min: formData.budgetMin,
        budget_max: formData.budgetMax,
        region: formData.region,
        mileage_max: formData.mileageMax,
        fuel_type: formData.fuelType,
        transmission: formData.transmission,
        color: formData.color,
        description: formData.description
      }

      const response = await fetch(`/api/car-requests/${request.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData),
      })

      const result = await response.json()

      if (result.success) {
        alert('차량 요청이 수정되었습니다.')
        router.push('/my-requests')
      } else {
        alert('수정 중 오류가 발생했습니다: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating car request:', error)
      alert('수정 중 오류가 발생했습니다.')
    } finally {
      setIsSaving(false)
    }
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
          <Link href="/my-requests" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
            내 요청 목록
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
              <Link href="/my-requests" className="flex items-center text-gray-600 hover:text-gray-900">
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                내 요청 목록
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">차량 요청 수정</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            차량 요청 수정하기
          </h2>
          <p className="text-gray-600">
            수정할 정보를 입력해주세요
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-lg shadow-md">
          <div className="grid md:grid-cols-2 gap-6">
            {/* 브랜드 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                브랜드 *
              </label>
              <select
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">선택하세요</option>
                {CAR_BRANDS.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>

            {/* 모델 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                모델 *
              </label>
              <input
                type="text"
                name="model"
                value={formData.model}
                onChange={handleChange}
                placeholder="예: 소나타, K5, 320i"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 연식 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                연식 (부터) *
              </label>
              <input
                type="number"
                name="yearFrom"
                value={formData.yearFrom}
                onChange={handleChange}
                min="2010"
                max="2024"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                연식 (까지) *
              </label>
              <input
                type="number"
                name="yearTo"
                value={formData.yearTo}
                onChange={handleChange}
                min="2010"
                max="2024"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 예산 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                최소 예산 (만원) *
              </label>
              <input
                type="number"
                name="budgetMin"
                value={formData.budgetMin}
                onChange={handleChange}
                min="100"
                step="100"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                최대 예산 (만원) *
              </label>
              <input
                type="number"
                name="budgetMax"
                value={formData.budgetMax}
                onChange={handleChange}
                min="100"
                step="100"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 지역 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                희망 지역 *
              </label>
              <select
                name="region"
                value={formData.region}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {REGIONS.map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
            </div>

            {/* 최대 주행거리 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                최대 주행거리 (km)
              </label>
              <input
                type="number"
                name="mileageMax"
                value={formData.mileageMax || ''}
                onChange={handleChange}
                min="0"
                step="1000"
                placeholder="예: 50000"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* 연료 타입 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                연료 타입
              </label>
              <select
                name="fuelType"
                value={formData.fuelType || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">상관없음</option>
                {FUEL_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* 변속기 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                변속기
              </label>
              <select
                name="transmission"
                value={formData.transmission || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">상관없음</option>
                {TRANSMISSION_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* 색상 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                색상
              </label>
              <select
                name="color"
                value={formData.color || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">상관없음</option>
                {COLORS.map(color => (
                  <option key={color} value={color}>{color}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 추가 요청사항 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              추가 요청사항
            </label>
            <textarea
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows={4}
              placeholder="무사고 차량, 특정 옵션 필요 등 추가 요청사항을 입력하세요"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? '수정 중...' : '수정 완료'}
            </button>
            
            <Link
              href="/my-requests"
              className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 text-center"
            >
              취소
            </Link>
          </div>
        </form>
      </main>
    </div>
  )
}

export default function EditRequestPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    }>
      <EditRequestPageContent />
    </Suspense>
  )
}