'use client'

import { useState } from 'react'
import { CAR_BRANDS, FUEL_TYPES, TRANSMISSION_TYPES, COLORS, REGIONS } from '@/lib/constants'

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

interface CarRequestFormProps {
  onSubmit: (data: CarRequestFormData) => void
  isLoading?: boolean
}

export default function CarRequestForm({ onSubmit, isLoading }: CarRequestFormProps) {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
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

  return (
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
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
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-primary-600 text-white py-3 px-4 rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? '등록 중...' : '차량 요청 등록하기'}
      </button>
    </form>
  )
}