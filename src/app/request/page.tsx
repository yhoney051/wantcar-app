'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { ArrowLeftIcon, UserIcon } from '@heroicons/react/24/outline'
import MultiStepCarRequestForm from '@/components/MultiStepCarRequestForm'
import { useToast } from '@/hooks/useToast'

export default function RequestPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const { data: session, status } = useSession()
  const router = useRouter()
  const { showSuccess, showError } = useToast()

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md w-full mx-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">로그인이 필요합니다</h2>
          <p className="text-gray-600 mb-6">차량 요청을 등록하려면 로그인해주세요.</p>
          <div className="space-y-3">
            <Link href="/login" className="block w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
              로그인하기
            </Link>
            <Link href="/register" className="block w-full bg-gray-100 text-gray-700 px-4 py-2 rounded hover:bg-gray-200">
              회원가입하기
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // 딜러 접근 차단
  if (session.user.role === 'DEALER') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md w-full mx-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">구매자 전용 페이지</h2>
          <p className="text-gray-600 mb-6">딜러 계정은 차량 요청을 등록할 수 없습니다.</p>
          <Link href="/dealer-dashboard" className="block w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">딜러 대시보드로 이동</Link>
        </div>
      </div>
    )
  }

  const handleSubmit = async (formData: any) => {
    setIsLoading(true)
    
    try {
      if (!session) {
        router.push('/login')
        return
      }
      
      // 필드명을 API 스키마에 맞게 변환
      const apiData = {
        user_id: session.user.id,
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

      // API로 차량 요청 등록
      const response = await fetch('/api/car-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(apiData)
      })
      
      const result = await response.json()
      
      if (result.success) {
        setIsLoading(false)
        setIsSuccess(true)
        
        // 성공 토스트 메시지 표시
        showSuccess(
          '등록 완료!', 
          '차량 요청이 성공적으로 등록되었습니다. 곧 딜러들로부터 제안을 받으실 수 있습니다.',
          4000
        )
        
        // 3초 후 대시보드로 이동
        setTimeout(() => {
          router.push('/dashboard')
        }, 3000)
      } else {
        setIsLoading(false)
        console.error('등록 실패:', result.error)
        console.error('전송된 데이터:', apiData)
        
        showError(
          '등록 실패',
          result.error || '차량 요청 등록 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
          6000
        )
      }
      
    } catch (error) {
      setIsLoading(false)
      console.error('등록 실패:', error)
      
      showError(
        '네트워크 오류',
        '네트워크 연결을 확인하고 다시 시도해주세요.',
        6000
      )
    }
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md w-full mx-4">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">등록 완료!</h2>
          <p className="text-gray-600 mb-6">
            차량 요청이 성공적으로 등록되었습니다.<br />
            곧 대시보드로 이동합니다.
          </p>
          <Link href="/dashboard" className="btn-primary">
            대시보드 보기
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
              <h1 className="text-2xl font-bold text-gray-900">차량 요청 등록</h1>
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
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            차량 요청하기
          </h2>
          <p className="text-gray-600">
            단계별로 차량 정보를 입력해주세요
          </p>
        </div>

        <MultiStepCarRequestForm onSubmit={handleSubmit} isLoading={isLoading} />
      </main>
    </div>
  )
}