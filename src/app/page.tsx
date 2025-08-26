'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import CarRequestCard from '@/components/CarRequestCard'
import { TruckIcon, UserIcon, Cog6ToothIcon } from '@heroicons/react/24/outline'

export default function Home() {
  const { data: session, status } = useSession()
  const [requests, setRequests] = useState<any[]>([])
  const [offeredIds, setOfferedIds] = useState<string[]>([])
  const [loadingList, setLoadingList] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/car-requests')
        const json = await res.json()
        if (json.success) {
          const converted = json.data.map((item: any) => ({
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
          setRequests(converted)
        }
        if (session?.user?.role === 'DEALER') {
          const r = await fetch(`/api/bids?dealerId=${session.user.id}`)
          const j = await r.json()
          if (j.success) setOfferedIds(j.data.map((b: any) => b.request_id ?? b.requestId))
        }
      } finally {
        setLoadingList(false)
      }
    }
    load()
  }, [session?.user?.id, session?.user?.role])
  
  // 로딩 중일 때는 스켈레톤 UI 표시
  if (status === 'loading') {
    return (
      <div className="min-h-screen">
        <div className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-24 h-8 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="flex space-x-4">
                <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-b from-blue-50 to-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="w-96 h-16 bg-gray-200 rounded mx-auto mb-6 animate-pulse"></div>
            <div className="w-96 h-8 bg-gray-200 rounded mx-auto mb-8 animate-pulse"></div>
            <div className="flex justify-center space-x-4">
              <div className="w-32 h-12 bg-gray-200 rounded animate-pulse"></div>
              <div className="w-32 h-12 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    )
  }
  
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-50 via-white to-white">
      {/* Header */}
      <header className="bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/50 sticky top-0 z-20 border-b border-white/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
                <TruckIcon className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 tracking-tight">WantCar</h1>
            </div>
            <nav className="flex items-center space-x-4">
              {session ? (
                <>
                  <span className="text-sm text-gray-600">
                    안녕하세요, {session.user.name}님!
                  </span>
                  <Link href="/dashboard" className="text-sm bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 shadow-sm">
                    대시보드
                  </Link>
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
              ) : (
                <>
                  <Link href="/register" className="text-sm bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 shadow-sm">
                    회원가입
                  </Link>
                  <Link href="/login" className="text-sm text-gray-600 hover:text-gray-800 px-3 py-2">
                    로그인
                  </Link>
                </>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section (간결 헤더만 유지) */}
      <section className="relative py-10">
        <div className="pointer-events-none absolute inset-x-0 -top-20 -z-10 transform-gpu overflow-hidden blur-3xl">
          <div
            className="relative left-[50%] aspect-[1155/678] w-[36rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-blue-300 to-indigo-300 opacity-30"
            style={{ clipPath: 'polygon(74% 41%, 100% 60%, 97% 89%, 86% 100%, 54% 95%, 27% 81%, 0 57%, 18% 32%, 43% 18%, 70% 23%)' }}
          />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="absolute inset-0 -z-10">
            <div className="blob bg-blue-300 -left-20 top-10"></div>
            <div className="blob bg-indigo-300 right-10 top-32"></div>
          </div>
          {/* 카피 최소화: CTA만 노출 */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {session ? (
              <Link href="/request" className="btn-glow">
                <span className="btn-glow-inner">차량 요청하기</span>
              </Link>
            ) : (
              <Link href="/login" className="btn-glow">
                <span className="btn-glow-inner">지금 시작하기</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 대시보드 리스트 직접 렌더링 */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">이 차를 찾고 있어요</h2>
            {session && (
              <Link href="/request" className="text-sm text-blue-600 hover:underline">새 요청 등록</Link>
            )}
          </div>
          {loadingList ? (
            <div className="text-center py-24 text-gray-500">불러오는 중...</div>
          ) : requests.length > 0 ? (
            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {requests.map((req) => (
                <CarRequestCard
                  key={req.id}
                  request={req}
                  isOffered={session?.user?.role === 'DEALER' && offeredIds.includes(req.id)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-24 text-gray-500">표시할 요청이 없습니다.</div>
          )}
        </div>
      </section>

      {/* 하단 CTA 제거 */}

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TruckIcon className="h-6 w-6" />
              <span className="text-lg font-bold">WantCar</span>
            </div>
            <p className="text-gray-400">© 2024 WantCar. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}