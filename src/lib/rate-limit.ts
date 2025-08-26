// Rate Limiting 미들웨어
import { NextRequest, NextResponse } from 'next/server'

// 메모리 기반 레이트 리미터 (프로덕션에서는 Redis 사용 권장)
interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

const store: RateLimitStore = {}

// 만료된 항목 정리
const cleanupExpiredEntries = () => {
  const now = Date.now()
  Object.keys(store).forEach(key => {
    if (store[key].resetTime < now) {
      delete store[key]
    }
  })
}

// 5분마다 정리
setInterval(cleanupExpiredEntries, 5 * 60 * 1000)

export interface RateLimitConfig {
  maxRequests: number     // 최대 요청 수
  windowMs: number        // 시간 윈도우 (밀리초)
  message?: string        // 제한 시 메시지
  skipSuccessfulRequests?: boolean  // 성공한 요청은 카운트에서 제외
  keyGenerator?: (req: NextRequest) => string  // 키 생성 함수
}

// 기본 설정
const defaultConfigs: Record<string, RateLimitConfig> = {
  // 일반 API 호출
  default: {
    maxRequests: 100,
    windowMs: 15 * 60 * 1000, // 15분
    message: '너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.'
  },
  
  // 로그인/회원가입
  auth: {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000, // 15분
    message: '로그인 시도가 너무 많습니다. 15분 후 다시 시도해주세요.'
  },
  
  // 차량 요청 등록
  create_request: {
    maxRequests: 10,
    windowMs: 60 * 60 * 1000, // 1시간
    message: '차량 요청 등록이 너무 많습니다. 1시간 후 다시 시도해주세요.'
  },
  
  // 입찰 등록
  create_bid: {
    maxRequests: 20,
    windowMs: 60 * 60 * 1000, // 1시간
    message: '입찰 등록이 너무 많습니다. 1시간 후 다시 시도해주세요.'
  },

  // 이미지 업로드
  upload: {
    maxRequests: 50,
    windowMs: 60 * 60 * 1000, // 1시간
    message: '파일 업로드가 너무 많습니다. 1시간 후 다시 시도해주세요.'
  }
}

// IP 주소 추출 함수
function getClientIP(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const real = req.headers.get('x-real-ip')
  const remoteAddress = req.ip
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (real) {
    return real.trim()
  }
  
  return remoteAddress || 'unknown'
}

// 기본 키 생성기
function defaultKeyGenerator(req: NextRequest): string {
  return getClientIP(req)
}

// 사용자 기반 키 생성기
export function userBasedKeyGenerator(req: NextRequest): string {
  const ip = getClientIP(req)
  const userAgent = req.headers.get('user-agent') || 'unknown'
  return `${ip}:${Buffer.from(userAgent).toString('base64').slice(0, 10)}`
}

// 경로 기반 키 생성기
export function pathBasedKeyGenerator(req: NextRequest): string {
  const ip = getClientIP(req)
  const path = new URL(req.url).pathname
  return `${ip}:${path}`
}

// Rate Limit 체크 함수
export function checkRateLimit(
  req: NextRequest,
  config: RateLimitConfig = defaultConfigs.default
): { 
  allowed: boolean
  remainingRequests: number
  resetTime: number
  totalRequests: number
} {
  const keyGenerator = config.keyGenerator || defaultKeyGenerator
  const key = keyGenerator(req)
  const now = Date.now()
  
  // 기존 데이터 조회 또는 새 데이터 생성
  const current = store[key]
  
  if (!current || current.resetTime < now) {
    // 새 윈도우 시작
    store[key] = {
      count: 1,
      resetTime: now + config.windowMs
    }
    
    return {
      allowed: true,
      remainingRequests: config.maxRequests - 1,
      resetTime: store[key].resetTime,
      totalRequests: 1
    }
  }
  
  // 기존 윈도우 내에서 요청 증가
  current.count++
  
  return {
    allowed: current.count <= config.maxRequests,
    remainingRequests: Math.max(0, config.maxRequests - current.count),
    resetTime: current.resetTime,
    totalRequests: current.count
  }
}

// Rate Limit 미들웨어 팩토리
export function createRateLimitMiddleware(
  configName: keyof typeof defaultConfigs | RateLimitConfig = 'default'
) {
  return function rateLimitMiddleware(req: NextRequest) {
    const config = typeof configName === 'string' 
      ? defaultConfigs[configName] 
      : configName

    const result = checkRateLimit(req, config)
    
    if (!result.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: config.message || '요청 한도를 초과했습니다.',
          rateLimitExceeded: true,
          resetTime: result.resetTime,
          totalRequests: result.totalRequests
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': config.maxRequests.toString(),
            'X-RateLimit-Remaining': result.remainingRequests.toString(),
            'X-RateLimit-Reset': result.resetTime.toString(),
            'Retry-After': Math.ceil((result.resetTime - Date.now()) / 1000).toString()
          }
        }
      )
    }

    // 성공한 경우 헤더 추가
    return NextResponse.next({
      headers: {
        'X-RateLimit-Limit': config.maxRequests.toString(),
        'X-RateLimit-Remaining': result.remainingRequests.toString(),
        'X-RateLimit-Reset': result.resetTime.toString()
      }
    })
  }
}

// API 핸들러에서 사용할 Rate Limit 체크 함수
export async function checkApiRateLimit(
  req: NextRequest,
  configName: keyof typeof defaultConfigs = 'default'
): Promise<NextResponse | null> {
  const config = defaultConfigs[configName]
  const result = checkRateLimit(req, config)
  
  if (!result.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: config.message || '요청 한도를 초과했습니다.',
        rateLimitExceeded: true,
        resetTime: result.resetTime
      },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': config.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': result.resetTime.toString(),
          'Retry-After': Math.ceil((result.resetTime - Date.now()) / 1000).toString()
        }
      }
    )
  }

  return null // 제한 없음
}

// 통계 조회 함수
export function getRateLimitStats(): {
  totalKeys: number
  activeWindows: number
  topIPs: Array<{ ip: string; requests: number; resetTime: number }>
} {
  const now = Date.now()
  const activeEntries = Object.entries(store)
    .filter(([_, data]) => data.resetTime > now)
    .map(([key, data]) => ({
      ip: key.split(':')[0],
      requests: data.count,
      resetTime: data.resetTime
    }))
    .sort((a, b) => b.requests - a.requests)

  return {
    totalKeys: Object.keys(store).length,
    activeWindows: activeEntries.length,
    topIPs: activeEntries.slice(0, 10)
  }
}

// 특정 IP 차단 해제
export function resetRateLimit(ip: string): boolean {
  const keys = Object.keys(store).filter(key => key.startsWith(ip))
  let removed = false
  
  keys.forEach(key => {
    delete store[key]
    removed = true
  })
  
  return removed
}

// 전체 레이트 리미트 데이터 초기화
export function clearAllRateLimits(): void {
  Object.keys(store).forEach(key => {
    delete store[key]
  })
}

// 레이트 리미트 설정 업데이트
export function updateRateLimitConfig(
  configName: keyof typeof defaultConfigs,
  newConfig: Partial<RateLimitConfig>
): void {
  defaultConfigs[configName] = {
    ...defaultConfigs[configName],
    ...newConfig
  }
}