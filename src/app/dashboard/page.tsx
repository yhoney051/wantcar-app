'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { PlusIcon, FunnelIcon, MagnifyingGlassIcon, UserIcon } from '@heroicons/react/24/outline'
import CarRequestCard from '@/components/CarRequestCard'
import { CAR_BRANDS, REGIONS } from '@/lib/constants'
import { CarRequest } from '@/lib/data'

interface CarRequestFromAPI {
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

export default function Dashboard() {
  const [requests, setRequests] = useState<CarRequest[]>([])
  const [filteredRequests, setFilteredRequests] = useState<CarRequest[]>([])
  const [offeredRequestIds, setOfferedRequestIds] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedBrand, setSelectedBrand] = useState('')
  const [selectedRegion, setSelectedRegion] = useState('')
  const [priceRange, setPriceRange] = useState({ min: '', max: '' })
  const [isLoading, setIsLoading] = useState(true)
  const { data: session, status } = useSession()

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/car-requests')
      const result = await response.json()
      
      if (result.success) {
        // API에서 받은 데이터를 CarRequest 타입으로 변환
        const convertedData: CarRequest[] = result.data.map((item: any) => ({
          id: item.id,
          userId: item.user_id ?? item.userId,
          brand: item.brand,
          model: item.model,
          yearFrom: item.year_from ?? item.yearFrom,
          yearTo: item.year_to ?? item.yearTo,
          budgetMin: item.budget_min ?? item.budgetMin,
          budgetMax: item.budget_max ?? item.budgetMax,
          region: item.region,
          mileageMax: item.mileage_max ?? item.mileageMax,
          fuelType: item.fuel_type ?? item.fuelType,
          transmission: item.transmission,
          color: item.color,
          description: item.description,
          status: (item.status || 'ACTIVE').toString().toLowerCase(),
          createdAt: item.created_at ? new Date(item.created_at) : new Date(item.createdAt),
          updatedAt: item.updated_at ?? item.updatedAt,
        }))
        setRequests(convertedData)
        setFilteredRequests(convertedData)
      } else {
        console.error('Failed to fetch requests:', result.error)
      }
    } catch (error) {
      console.error('Error fetching requests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 딜러가 로그인한 경우, 이미 제안한 요청 ID 목록을 가져와 표시
  useEffect(() => {
    const loadMyOffered = async () => {
      if (session?.user?.role !== 'DEALER') {
        setOfferedRequestIds([])
        return
      }
      try {
        const res = await fetch(`/api/bids?dealerId=${session.user.id}`)
        const json = await res.json()
        if (json.success && Array.isArray(json.data)) {
          setOfferedRequestIds(json.data.map((b: any) => b.request_id ?? b.requestId))
        }
      } catch (e) {
        // noop
      }
    }
    loadMyOffered()
  }, [session?.user?.id, session?.user?.role])

  useEffect(() => {
    let filtered = requests

    // 검색어 필터링
    if (searchTerm) {
      filtered = filtered.filter(request =>
        request.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // 브랜드 필터링
    if (selectedBrand) {
      filtered = filtered.filter(request => request.brand === selectedBrand)
    }

    // 지역 필터링
    if (selectedRegion) {
      filtered = filtered.filter(request => request.region === selectedRegion)
    }

    // 가격 범위 필터링
    if (priceRange.min) {
      filtered = filtered.filter(request => request.budgetMax >= parseInt(priceRange.min))
    }
    if (priceRange.max) {
      filtered = filtered.filter(request => request.budgetMin <= parseInt(priceRange.max))
    }

    setFilteredRequests(filtered)
  }, [requests, searchTerm, selectedBrand, selectedRegion, priceRange])

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedBrand('')
    setSelectedRegion('')
    setPriceRange({ min: '', max: '' })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">차량 요청을 불러오는 중...</p>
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
              <Link href="/" className="text-2xl font-bold text-primary-600" target="_top">
                WantCar
              </Link>
              <h1 className="text-xl text-gray-900">차량 요청 대시보드</h1>
            </div>
            <div className="flex items-center space-x-4">
              {session ? (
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
                  <Link href="/request" className="btn-primary flex items-center space-x-2">
                    <PlusIcon className="h-5 w-5" />
                    <span>새 요청 등록</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-sm text-gray-600 hover:text-gray-800 px-3 py-2">
                    로그인
                  </Link>
                  <Link href="/register" className="btn-primary flex items-center space-x-2">
                    <PlusIcon className="h-5 w-5" />
                    <span>회원가입</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <FunnelIcon className="h-5 w-5 mr-2" />
              필터
            </h2>
            <button
              onClick={clearFilters}
              className="text-sm text-primary-600 hover:text-primary-700"
            >
              필터 초기화
            </button>
          </div>

          <div className="grid md:grid-cols-5 gap-4">
            {/* 검색 */}
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="브랜드, 모델 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* 브랜드 */}
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">모든 브랜드</option>
              {CAR_BRANDS.map(brand => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
            </select>

            {/* 지역 */}
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">모든 지역</option>
              {REGIONS.map(region => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>

            {/* 최소 가격 */}
            <input
              type="number"
              placeholder="최소 가격 (만원)"
              value={priceRange.min}
              onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />

            {/* 최대 가격 */}
            <input
              type="number"
              placeholder="최대 가격 (만원)"
              value={priceRange.max}
              onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        {/* Results Stats */}
        <div className="mb-6">
          <p className="text-gray-600">
            총 <span className="font-semibold text-gray-900">{filteredRequests.length}개</span>의 차량 요청이 있습니다.
          </p>
        </div>

        {/* Car Request Grid */}
        {filteredRequests.length > 0 ? (
          <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredRequests.map(request => (
              <CarRequestCard
                key={request.id}
                request={request}
                isOffered={session?.user?.role === 'DEALER' && offeredRequestIds.includes(request.id)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <MagnifyingGlassIcon className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              조건에 맞는 요청이 없습니다
            </h3>
            <p className="text-gray-600 mb-6">
              필터 조건을 변경하시거나 {session ? '새로운 차량 요청을 등록해보세요.' : '로그인 후 차량 요청을 등록해보세요.'}
            </p>
            {session ? (
              <Link href="/request" className="btn-primary">
                새 요청 등록하기
              </Link>
            ) : (
              <div className="space-x-3">
                <Link href="/login" className="btn-primary">
                  로그인하기
                </Link>
                <Link href="/register" className="border border-blue-600 text-blue-600 px-4 py-2 rounded-md hover:bg-blue-50">
                  회원가입하기
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}