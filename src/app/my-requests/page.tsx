'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { ArrowLeftIcon, PencilIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline'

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

export default function MyRequestsPage() {
  const [requests, setRequests] = useState<CarRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { data: session, status } = useSession()
  const router = useRouter()
  
  // 원시값으로 추출
  const userId = session?.user?.id ?? ''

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

    // userId가 있고 로딩 상태일 때만 fetch (중복 호출 방지)
    if (userId && isLoading) {
      fetchMyRequests()
    }
  }, [status, userId, isLoading]) // 로딩 상태도 포함하여 중복 방지

  const fetchMyRequests = async () => {
    try {
      const response = await fetch(`/api/car-requests?userId=${userId}`)
      const result = await response.json()
      
      if (result.success) {
        setRequests(prev => {
          // 데이터가 같으면 상태 업데이트 안 함 (리렌더 방지)
          if (JSON.stringify(prev) === JSON.stringify(result.data)) {
            return prev
          }
          return result.data
        })
      } else {
        console.error('Failed to fetch requests:', result.error)
      }
    } catch (error) {
      console.error('Error fetching requests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('정말로 이 차량 요청을 삭제하시겠습니까?')) {
      return
    }

    try {
      const response = await fetch(`/api/car-requests/${id}`, {
        method: 'DELETE'
      })
      
      const result = await response.json()
      
      if (result.success) {
        setRequests(requests.filter(req => req.id !== id))
        alert('차량 요청이 삭제되었습니다.')
      } else {
        alert('삭제 중 오류가 발생했습니다: ' + result.error)
      }
    } catch (error) {
      console.error('Delete error:', error)
      alert('삭제 중 오류가 발생했습니다.')
    }
  }

  const formatPrice = (price: number) => {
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-green-100 text-green-800'
      case 'EXPIRED':
        return 'bg-gray-100 text-gray-800'
      case 'MATCHED':
        return 'bg-blue-100 text-blue-800'
      case 'CANCELLED':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return '활성'
      case 'EXPIRED':
        return '만료'
      case 'MATCHED':
        return '매칭완료'
      case 'CANCELLED':
        return '취소됨'
      default:
        return '알수없음'
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">내 요청을 불러오는 중...</p>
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
              <h1 className="text-2xl font-bold text-gray-900">내 차량 요청</h1>
            </div>
            <Link href="/request" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
              새 요청 등록
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {requests.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <PencilIcon className="h-12 w-12 text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">아직 등록한 요청이 없습니다</h2>
            <p className="text-gray-600 mb-6">첫 번째 차량 요청을 등록해보세요!</p>
            <Link href="/request" className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700">
              차량 요청 등록하기
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-900">
                총 {requests.length}개의 요청
              </h2>
            </div>

            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {requests.map(request => (
                <div key={request.id} className="bg-white rounded-lg shadow-md p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900">
                        {request.brand} {request.model}
                      </h3>
                      <p className="text-gray-600">
                        {request.year_from}년 ~ {request.year_to}년
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                      {getStatusText(request.status)}
                    </span>
                  </div>

                  {/* Details */}
                  <div className="space-y-2 mb-4">
                    <p className="text-sm text-gray-600">
                      <strong>예산:</strong> {formatPrice(request.budget_min)} ~ {formatPrice(request.budget_max)}
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>지역:</strong> {request.region}
                    </p>
                    <p className="text-sm text-gray-600">
                      <strong>등록일:</strong> {formatDate(request.created_at)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-2 pt-4 border-t">
                    <Link
                      href={`/detail?id=${request.id}`}
                      className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                    >
                      <EyeIcon className="h-4 w-4 mr-1" />
                      보기
                    </Link>
                    
                    <Link
                      href={`/edit-request?id=${request.id}`}
                      className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      <PencilIcon className="h-4 w-4 mr-1" />
                      수정
                    </Link>
                    
                    <button
                      onClick={() => handleDelete(request.id)}
                      className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      <TrashIcon className="h-4 w-4 mr-1" />
                      삭제
                    </button>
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