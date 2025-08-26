// 데이터 검증 유틸리티
import { z } from 'zod'

// 차량 요청 검증 스키마
export const carRequestSchema = z.object({
  user_id: z.string().uuid('유효한 사용자 ID가 필요합니다.'),
  brand: z.string()
    .min(1, '브랜드는 필수입니다.')
    .max(50, '브랜드명이 너무 깁니다.')
    .regex(/^[a-zA-Z가-힣\s\-_]+$/, '브랜드명에 특수문자를 사용할 수 없습니다.'),
  model: z.string()
    .min(1, '모델은 필수입니다.')
    .max(100, '모델명이 너무 깁니다.'),
  year_from: z.number()
    .int('연도는 정수여야 합니다.')
    .min(1990, '1990년 이후 차량만 가능합니다.')
    .max(new Date().getFullYear() + 1, '미래 연도는 설정할 수 없습니다.'),
  year_to: z.number()
    .int('연도는 정수여야 합니다.')
    .min(1990, '1990년 이후 차량만 가능합니다.')
    .max(new Date().getFullYear() + 1, '미래 연도는 설정할 수 없습니다.'),
  budget_min: z.number()
    .int('예산은 정수여야 합니다.')
    .min(10, '최소 예산은 10만원입니다.')
    .max(100000, '최대 예산은 10억원입니다.'),
  budget_max: z.number()
    .int('예산은 정수여야 합니다.')
    .min(10, '최소 예산은 10만원입니다.')
    .max(100000, '최대 예산은 10억원입니다.'),
  region: z.string()
    .min(1, '지역은 필수입니다.')
    .max(50, '지역명이 너무 깁니다.'),
  mileage_max: z.number()
    .int('주행거리는 정수여야 합니다.')
    .min(0, '주행거리는 0 이상이어야 합니다.')
    .max(1000000, '주행거리가 너무 큽니다.')
    .optional(),
  fuel_type: z.string().max(20, '연료타입이 너무 깁니다.').optional(),
  transmission: z.string().max(20, '변속기 타입이 너무 깁니다.').optional(),
  color: z.string().max(30, '색상명이 너무 깁니다.').optional(),
  description: z.string().max(1000, '설명이 너무 깁니다.').optional(),
  expires_at: z.string().datetime('유효한 날짜 형식이 아닙니다.').optional()
}).refine(
  (data) => data.year_from <= data.year_to,
  {
    message: '시작 연도는 종료 연도보다 작거나 같아야 합니다.',
    path: ['year_to']
  }
).refine(
  (data) => data.budget_min <= data.budget_max,
  {
    message: '최소 예산은 최대 예산보다 작거나 같아야 합니다.',
    path: ['budget_max']
  }
)

// 입찰 생성 검증 스키마
export const bidSchema = z.object({
  request_id: z.string().uuid('유효한 요청 ID가 필요합니다.'),
  dealer_id: z.string().uuid('유효한 딜러 ID가 필요합니다.'),
  offer_price: z.number()
    .int('가격은 정수여야 합니다.')
    .min(10, '최소 가격은 10만원입니다.')
    .max(100000, '최대 가격은 10억원입니다.'),
  description: z.string().max(1000, '설명이 너무 깁니다.').optional(),
  vehicle_data: z.object({
    brand: z.string().min(1, '브랜드는 필수입니다.').max(50, '브랜드명이 너무 깁니다.'),
    model: z.string().min(1, '모델은 필수입니다.').max(100, '모델명이 너무 깁니다.'),
    year: z.number()
      .int('연도는 정수여야 합니다.')
      .min(1990, '1990년 이후 차량만 가능합니다.')
      .max(new Date().getFullYear() + 1, '미래 연도는 설정할 수 없습니다.'),
    mileage: z.number()
      .int('주행거리는 정수여야 합니다.')
      .min(0, '주행거리는 0 이상이어야 합니다.')
      .max(1000000, '주행거리가 너무 큽니다.'),
    fuel_type: z.string().max(20, '연료타입이 너무 깁니다.').optional(),
    transmission: z.string().max(20, '변속기 타입이 너무 깁니다.').optional(),
    color: z.string().max(30, '색상명이 너무 깁니다.').optional(),
    condition: z.string().max(20, '상태 설명이 너무 깁니다.').optional(),
    engine: z.string().max(100, '엔진 설명이 너무 깁니다.').optional(),
    displacement: z.string().max(20, '배기량이 너무 깁니다.').optional(),
    accident_history: z.string().max(500, '사고 이력이 너무 깁니다.').optional(),
    options: z.array(z.string().max(50, '옵션명이 너무 깁니다.')).optional(),
    images: z.array(z.string().url('유효한 이미지 URL이 아닙니다.')).optional(),
    inspection_date: z.string().datetime('유효한 날짜 형식이 아닙니다.').optional()
  })
})

// 입찰 상태 변경 검증 스키마
export const bidStatusUpdateSchema = z.object({
  bid_id: z.string().uuid('유효한 입찰 ID가 필요합니다.'),
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED'], {
    errorMap: () => ({ message: '유효한 상태가 아닙니다.' })
  }),
  user_id: z.string().uuid('유효한 사용자 ID가 필요합니다.'),
  user_role: z.enum(['BUYER', 'DEALER'], {
    errorMap: () => ({ message: '유효한 사용자 역할이 아닙니다.' })
  })
})

// 사용자 프로필 검증 스키마
export const userProfileSchema = z.object({
  name: z.string()
    .min(1, '이름은 필수입니다.')
    .max(50, '이름이 너무 깁니다.')
    .regex(/^[a-zA-Z가-힣\s]+$/, '이름에 특수문자를 사용할 수 없습니다.'),
  email: z.string()
    .email('유효한 이메일 주소가 아닙니다.')
    .max(255, '이메일이 너무 깁니다.'),
  phone: z.string()
    .regex(/^010-?\d{4}-?\d{4}$/, '유효한 휴대폰 번호가 아닙니다.')
    .optional(),
  role: z.enum(['BUYER', 'DEALER'], {
    errorMap: () => ({ message: '유효한 역할이 아닙니다.' })
  }).optional()
})

// 딜러 프로필 검증 스키마
export const dealerProfileSchema = z.object({
  user_id: z.string().uuid('유효한 사용자 ID가 필요합니다.'),
  business_name: z.string()
    .min(1, '사업자명은 필수입니다.')
    .max(255, '사업자명이 너무 깁니다.'),
  business_number: z.string()
    .regex(/^\d{3}-\d{2}-\d{5}$/, '유효한 사업자등록번호가 아닙니다. (000-00-00000 형식)'),
  address: z.string()
    .min(1, '주소는 필수입니다.')
    .max(500, '주소가 너무 깁니다.'),
  region: z.string()
    .min(1, '지역은 필수입니다.')
    .max(100, '지역명이 너무 깁니다.'),
  description: z.string().max(1000, '설명이 너무 깁니다.').optional()
})

// HTML/SQL 인젝션 방지 함수
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return ''
  
  return input
    .trim()
    .replace(/[<>]/g, '') // HTML 태그 제거
    .replace(/['"]/g, '') // SQL 인젝션 방지
    .replace(/javascript:/gi, '') // JavaScript URL 제거
    .replace(/on\w+=/gi, '') // 이벤트 핸들러 제거
    .substring(0, 2000) // 최대 길이 제한
}

// 안전한 숫자 파싱
export function safeParseInt(value: any, defaultValue: number = 0): number {
  if (typeof value === 'number') return Math.floor(value)
  if (typeof value === 'string') {
    const parsed = parseInt(value.replace(/[^\d-]/g, ''), 10)
    return isNaN(parsed) ? defaultValue : parsed
  }
  return defaultValue
}

// 안전한 배열 파싱
export function safeParseArray(value: any): string[] {
  if (Array.isArray(value)) {
    return value
      .filter(item => typeof item === 'string')
      .map(item => sanitizeInput(item))
      .filter(item => item.length > 0)
      .slice(0, 20) // 최대 20개 항목
  }
  return []
}

// 파일 확장자 검증
export function validateFileExtension(filename: string, allowedExtensions: string[]): boolean {
  if (!filename || typeof filename !== 'string') return false
  
  const extension = filename.toLowerCase().split('.').pop()
  return extension ? allowedExtensions.includes(extension) : false
}

// 파일 크기 검증 (바이트 단위)
export function validateFileSize(size: number, maxSizeInMB: number): boolean {
  return size <= maxSizeInMB * 1024 * 1024
}

// 이미지 URL 검증
export function validateImageUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url)
    const validDomains = ['supabase.co', 'amazonaws.com', 'cloudfront.net', 'localhost']
    const hasValidDomain = validDomains.some(domain => parsedUrl.hostname.includes(domain))
    const hasImageExtension = /\.(jpg|jpeg|png|gif|webp)$/i.test(parsedUrl.pathname)
    
    return hasValidDomain && hasImageExtension
  } catch {
    return false
  }
}

// 에러 메시지 한국어 변환
export function translateZodError(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  
  error.errors.forEach((err) => {
    const path = err.path.join('.')
    fieldErrors[path] = err.message
  })
  
  return fieldErrors
}

// 검증 결과 타입
export interface ValidationResult<T> {
  success: boolean
  data?: T
  errors?: Record<string, string>
}

// 통합 검증 함수
export function validateData<T>(
  schema: z.ZodSchema<T>, 
  data: unknown
): ValidationResult<T> {
  try {
    const validatedData = schema.parse(data)
    return { success: true, data: validatedData }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { 
        success: false, 
        errors: translateZodError(error) 
      }
    }
    return { 
      success: false, 
      errors: { general: '데이터 검증 중 오류가 발생했습니다.' } 
    }
  }
}