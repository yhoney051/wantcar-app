'use client'

import { useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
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

interface MultiStepCarRequestFormProps {
  onSubmit: (data: CarRequestFormData) => void
  isLoading?: boolean
}

export default function MultiStepCarRequestForm({ onSubmit, isLoading }: MultiStepCarRequestFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const totalSteps = 5
  const [errors, setErrors] = useState<{[key: string]: string}>({})
  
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name.includes('year') || name.includes('budget') || name === 'mileageMax' 
        ? parseInt(value) || 0
        : value
    }))
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Enter 키로 인한 의도치 않은 제출 방지 (5단계 제외)
    if (e.key === 'Enter' && currentStep < totalSteps) {
      e.preventDefault()
      const errs = getStepErrors(currentStep)
      if (Object.keys(errs).length === 0) {
        handleNext()
      } else {
        setErrors(errs)
      }
    }
  }

  const handleNext = () => {
    if (currentStep < totalSteps) {
      const errs = getStepErrors(currentStep)
      if (Object.keys(errs).length === 0) {
        setCurrentStep(currentStep + 1)
        setErrors({}) // 다음 단계로 넘어갈 때 에러 초기화
      } else {
        setErrors(errs)
      }
    }
  }

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // 5단계(확인 단계)에서만 실제 제출
    if (currentStep === totalSteps) {
      onSubmit(formData)
    }
  }

  const getStepErrors = (step: number) => {
    const newErrors: {[key: string]: string} = {}
    
    switch (step) {
      case 1:
        if (!formData.brand) newErrors.brand = '브랜드를 선택해주세요'
        if (!formData.model.trim()) newErrors.model = '모델을 입력해주세요'
        break
      case 2:
        if (!formData.yearFrom) newErrors.yearFrom = '시작 연식을 입력해주세요'
        if (!formData.yearTo) newErrors.yearTo = '끝 연식을 입력해주세요'
        if (formData.yearFrom > formData.yearTo) {
          newErrors.yearTo = '끝 연식은 시작 연식보다 크거나 같아야 합니다'
        }
        if (formData.yearFrom < 2010) {
          newErrors.yearFrom = '2010년 이상이어야 합니다'
        }
        if (formData.yearTo > new Date().getFullYear()) {
          newErrors.yearTo = `${new Date().getFullYear()}년 이하여야 합니다`
        }
        break
      case 3:
        if (!formData.budgetMin) newErrors.budgetMin = '최소 예산을 입력해주세요'
        if (!formData.budgetMax) newErrors.budgetMax = '최대 예산을 입력해주세요'
        if (formData.budgetMin >= formData.budgetMax) {
          newErrors.budgetMax = '최대 예산은 최소 예산보다 커야 합니다'
        }
        if (formData.budgetMin < 100) {
          newErrors.budgetMin = '최소 예산은 100만원 이상이어야 합니다'
        }
        if (!formData.region) newErrors.region = '희망 지역을 선택해주세요'
        break
      case 4:
        if (formData.mileageMax && formData.mileageMax < 0) {
          newErrors.mileageMax = '주행거리는 0 이상이어야 합니다'
        }
        break
    }
    
    return newErrors
  }

  const stepTitles = [
    '차량 정보',
    '연식',
    '예산 & 지역',
    '추가 옵션',
    '확인'
  ]

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                브랜드 *
              </label>
              <select
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                required
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.brand ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">선택하세요</option>
                {CAR_BRANDS.map(brand => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
              {errors.brand && (
                <p className="mt-1 text-sm text-red-600">{errors.brand}</p>
              )}
            </div>
            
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.model ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.model && (
                <p className="mt-1 text-sm text-red-600">{errors.model}</p>
              )}
            </div>
          </div>
        )
      
      case 2:
        return (
          <div className="space-y-6">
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.yearFrom ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.yearFrom && (
                <p className="mt-1 text-sm text-red-600">{errors.yearFrom}</p>
              )}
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.yearTo ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.yearTo && (
                <p className="mt-1 text-sm text-red-600">{errors.yearTo}</p>
              )}
            </div>
          </div>
        )
      
      case 3:
        return (
          <div className="space-y-6">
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.budgetMin ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.budgetMin && (
                <p className="mt-1 text-sm text-red-600">{errors.budgetMin}</p>
              )}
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.budgetMax ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.budgetMax && (
                <p className="mt-1 text-sm text-red-600">{errors.budgetMax}</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                희망 지역 *
              </label>
              <select
                name="region"
                value={formData.region}
                onChange={handleChange}
                required
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.region ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              >
                {REGIONS.map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>
              {errors.region && (
                <p className="mt-1 text-sm text-red-600">{errors.region}</p>
              )}
            </div>
          </div>
        )
      
      case 4:
        return (
          <div className="space-y-6">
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
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.mileageMax ? 'border-red-300 focus:ring-red-500' : 'border-gray-300'
                }`}
              />
              {errors.mileageMax && (
                <p className="mt-1 text-sm text-red-600">{errors.mileageMax}</p>
              )}
            </div>
            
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
          </div>
        )
      
      case 5:
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <h4 className="text-lg font-medium text-blue-900 mb-4">입력하신 정보를 확인해주세요</h4>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-blue-800">차량:</span>
                    <p className="text-blue-900">{formData.brand} {formData.model}</p>
                  </div>
                  
                  <div>
                    <span className="text-sm font-medium text-blue-800">연식:</span>
                    <p className="text-blue-900">{formData.yearFrom}년 ~ {formData.yearTo}년</p>
                  </div>
                  
                  <div>
                    <span className="text-sm font-medium text-blue-800">예산:</span>
                    <p className="text-blue-900">{formData.budgetMin.toLocaleString()}만원 ~ {formData.budgetMax.toLocaleString()}만원</p>
                  </div>
                  
                  <div>
                    <span className="text-sm font-medium text-blue-800">지역:</span>
                    <p className="text-blue-900">{formData.region}</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {formData.mileageMax && (
                    <div>
                      <span className="text-sm font-medium text-blue-800">최대 주행거리:</span>
                      <p className="text-blue-900">{formData.mileageMax.toLocaleString()}km</p>
                    </div>
                  )}
                  
                  {formData.fuelType && (
                    <div>
                      <span className="text-sm font-medium text-blue-800">연료:</span>
                      <p className="text-blue-900">{formData.fuelType}</p>
                    </div>
                  )}
                  
                  {formData.transmission && (
                    <div>
                      <span className="text-sm font-medium text-blue-800">변속기:</span>
                      <p className="text-blue-900">{formData.transmission}</p>
                    </div>
                  )}
                  
                  {formData.color && (
                    <div>
                      <span className="text-sm font-medium text-blue-800">색상:</span>
                      <p className="text-blue-900">{formData.color}</p>
                    </div>
                  )}
                </div>
              </div>
              
              {formData.description && (
                <div className="mt-4 pt-4 border-t border-blue-200">
                  <span className="text-sm font-medium text-blue-800">추가 요청사항:</span>
                  <p className="text-blue-900 mt-1">{formData.description}</p>
                </div>
              )}
            </div>
            
            <div className="text-center text-gray-600">
              <p>정보가 정확한지 확인하시고 "차량 요청 등록하기" 버튼을 클릭하세요.</p>
            </div>
          </div>
        )
      
      default:
        return null
    }
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-md max-w-2xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {stepTitles.map((title, index) => (
            <div key={index} className="flex items-center flex-1">
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index + 1 <= currentStep 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-300 text-gray-700'
                }`}
              >
                {index + 1}
              </div>
              {index < stepTitles.length - 1 && (
                <div 
                  className={`flex-1 h-1 mx-4 ${
                    index + 1 < currentStep ? 'bg-blue-600' : 'bg-gray-300'
                  }`} 
                />
              )}
            </div>
          ))}
        </div>
        <h3 className="text-xl font-semibold text-center">
          {stepTitles[currentStep - 1]}
        </h3>
      </div>

      <form onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        {/* Step Content */}
        <div className="mb-8 min-h-[300px]">
          {renderStepContent()}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentStep === 1}
            className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeftIcon className="h-4 w-4 mr-2" />
            이전
          </button>
          
          {currentStep < totalSteps ? (
            <button
              type="button"
              onClick={handleNext}
              // 렌더 단계에서는 검증으로 인한 상태 변경을 막기 위해 즉시 비활성화 판단을 하지 않음
              // 버튼 클릭 시에만 검증(getStepErrors)으로 상태를 갱신
              className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              다음
              <ChevronRightIcon className="h-4 w-4 ml-2" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '등록 중...' : '차량 요청 등록하기'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}