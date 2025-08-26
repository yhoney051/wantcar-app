'use client'

export default function Error({ 
  error, 
  reset 
}: { 
  error: Error & { digest?: string }
  reset: () => void 
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-red-600 mb-4">딜러 대시보드 오류</h2>
        <div className="bg-gray-100 p-4 rounded-md mb-4">
          <code className="text-sm text-gray-800">
            {error?.message || '딜러 대시보드를 로드하는 중 오류가 발생했습니다.'}
          </code>
        </div>
        {error?.digest && (
          <p className="text-sm text-gray-500 mb-4">
            Error ID: {error.digest}
          </p>
        )}
        <div className="flex gap-2">
          <button 
            onClick={() => reset()}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            다시 시도
          </button>
          <button 
            onClick={() => window.location.href = '/'}
            className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
          >
            홈으로 이동
          </button>
        </div>
      </div>
    </div>
  )
}