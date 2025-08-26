import { CarRequest } from '@/lib/data'
import Link from 'next/link'
import { CalendarIcon, MapPinIcon, CurrencyDollarIcon, TruckIcon, EyeIcon } from '@heroicons/react/24/outline'

interface CarRequestCardProps {
  request: CarRequest
  isOffered?: boolean
}

export default function CarRequestCard({ request, isOffered = false }: CarRequestCardProps) {

  const formatPrice = (price: number | undefined | null) => {
    if (!price || price === 0) return '가격 미설정'
    return `${price.toLocaleString()}만원`
  }

  const formatDate = (dateString: string | Date | null | undefined) => {
    if (!dateString) return '날짜 미설정'
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString
    if (isNaN(date.getTime())) return '유효하지 않은 날짜'
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800'
      case 'received_offers':
        return 'bg-yellow-100 text-yellow-800'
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
      case 'received_offers':
        return '제안있음'
      case 'expired':
        return '만료'
      case 'matched':
        return '매칭완료'
      default:
        return '알수없음'
    }
  }

  return (
    <div className={`rounded-lg p-6 transition-shadow ${isOffered ? 'bg-green-50 border border-green-200' : 'bg-white hover:shadow-lg shadow-md'}`}>
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">
            {request.brand} {request.model}
          </h3>
          <p className="text-gray-600">
            {request.yearFrom}년 ~ {request.yearTo}년
          </p>
        </div>
        <div className="text-right space-y-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
            {getStatusText(request.status)}
          </span>
          {isOffered && (
            <div className="text-xs inline-flex items-center px-2 py-1 rounded bg-green-100 text-green-700 font-medium">
              내 제안 있음
            </div>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center text-gray-600">
          <CurrencyDollarIcon className="h-5 w-5 mr-2" />
          <span className="text-sm">
            {formatPrice(request.budgetMin)} ~ {formatPrice(request.budgetMax)}
          </span>
        </div>
        <div className="flex items-center text-gray-600">
          <MapPinIcon className="h-5 w-5 mr-2" />
          <span className="text-sm">{request.region}</span>
        </div>
        {request.mileageMax && (
          <div className="flex items-center text-gray-600">
            <TruckIcon className="h-5 w-5 mr-2" />
            <span className="text-sm">최대 {request.mileageMax?.toLocaleString()}km</span>
          </div>
        )}
        <div className="flex items-center text-gray-600">
          <CalendarIcon className="h-5 w-5 mr-2" />
          <span className="text-sm">{formatDate(request.createdAt)}</span>
        </div>
      </div>

      {/* Additional Info */}
      {(request.fuelType || request.transmission || request.color) && (
        <div className="flex flex-wrap gap-2 mb-4">
          {request.fuelType && (
            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs">
              {request.fuelType}
            </span>
          )}
          {request.transmission && (
            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs">
              {request.transmission}
            </span>
          )}
          {request.color && (
            <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs">
              {request.color}
            </span>
          )}
        </div>
      )}

      {/* Description */}
      {request.description && (
        <div className="border-t pt-4 mb-4">
          <p className="text-gray-600 text-sm">{request.description}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex pt-4 border-t">
        <Link
          href={`/detail?id=${request.id}`}
          className="flex-1 flex items-center justify-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
        >
          <EyeIcon className="h-4 w-4 mr-1" />
          상세보기
        </Link>
      </div>
    </div>
  )
}