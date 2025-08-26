// rate-limit.ts 테스트
import { NextRequest } from 'next/server'
import { 
  checkRateLimit,
  createRateLimitMiddleware,
  getRateLimitStats,
  resetRateLimit,
  clearAllRateLimits
} from '../rate-limit'

// 테스트용 MockRequest 생성
function createMockRequest(ip: string = '127.0.0.1'): NextRequest {
  const url = 'https://localhost:3000/api/test'
  const request = new NextRequest(url)
  
  // Mock the IP address
  Object.defineProperty(request, 'ip', {
    get: () => ip
  })
  
  return request
}

describe('Rate Limiting', () => {
  beforeEach(() => {
    clearAllRateLimits()
  })

  describe('checkRateLimit', () => {
    it('should allow first request', () => {
      const req = createMockRequest()
      const config = {
        maxRequests: 5,
        windowMs: 60000 // 1 minute
      }
      
      const result = checkRateLimit(req, config)
      
      expect(result.allowed).toBe(true)
      expect(result.remainingRequests).toBe(4)
      expect(result.totalRequests).toBe(1)
    })

    it('should track multiple requests from same IP', () => {
      const req = createMockRequest('192.168.1.1')
      const config = {
        maxRequests: 3,
        windowMs: 60000
      }
      
      // First request
      let result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      expect(result.totalRequests).toBe(1)
      
      // Second request
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      expect(result.totalRequests).toBe(2)
      
      // Third request
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      expect(result.totalRequests).toBe(3)
      
      // Fourth request should be blocked
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(false)
      expect(result.totalRequests).toBe(4)
    })

    it('should distinguish between different IPs', () => {
      const req1 = createMockRequest('192.168.1.1')
      const req2 = createMockRequest('192.168.1.2')
      const config = {
        maxRequests: 2,
        windowMs: 60000
      }
      
      // IP1 makes 2 requests (at limit)
      checkRateLimit(req1, config)
      let result = checkRateLimit(req1, config)
      expect(result.allowed).toBe(true)
      expect(result.remainingRequests).toBe(0)
      
      // IP2 should still be allowed
      result = checkRateLimit(req2, config)
      expect(result.allowed).toBe(true)
      expect(result.remainingRequests).toBe(1)
    })

    it('should reset window after time expires', async () => {
      const req = createMockRequest()
      const config = {
        maxRequests: 2,
        windowMs: 100 // 100ms for testing
      }
      
      // Exhaust the limit
      checkRateLimit(req, config)
      let result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      expect(result.remainingRequests).toBe(0)
      
      // Next request should be blocked
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(false)
      
      // Wait for window to expire
      await new Promise(resolve => setTimeout(resolve, 150))
      
      // Should be allowed again
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      expect(result.totalRequests).toBe(1)
    })
  })

  describe('Utility Functions', () => {
    it('should get rate limit stats', () => {
      const req1 = createMockRequest('192.168.1.1')
      const req2 = createMockRequest('192.168.1.2')
      const config = { maxRequests: 5, windowMs: 60000 }
      
      // Generate some activity
      checkRateLimit(req1, config)
      checkRateLimit(req1, config)
      checkRateLimit(req2, config)
      
      const stats = getRateLimitStats()
      expect(stats.totalKeys).toBe(2)
      expect(stats.activeWindows).toBe(2)
      expect(stats.topIPs.length).toBe(2)
      expect(stats.topIPs[0].requests).toBe(2) // IP1 has more requests
    })

    it('should reset rate limit for specific IP', () => {
      const req = createMockRequest('192.168.1.1')
      const config = { maxRequests: 1, windowMs: 60000 }
      
      // Exhaust limit
      let result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
      
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(false)
      
      // Reset the IP
      const wasReset = resetRateLimit('192.168.1.1')
      expect(wasReset).toBe(true)
      
      // Should be allowed again
      result = checkRateLimit(req, config)
      expect(result.allowed).toBe(true)
    })

    it('should clear all rate limits', () => {
      const req1 = createMockRequest('192.168.1.1')
      const req2 = createMockRequest('192.168.1.2')
      const config = { maxRequests: 5, windowMs: 60000 }
      
      // Generate some activity
      checkRateLimit(req1, config)
      checkRateLimit(req2, config)
      
      let stats = getRateLimitStats()
      expect(stats.totalKeys).toBeGreaterThan(0)
      
      // Clear all
      clearAllRateLimits()
      
      stats = getRateLimitStats()
      expect(stats.totalKeys).toBe(0)
    })
  })
})

describe('Rate Limit Middleware', () => {
  beforeEach(() => {
    clearAllRateLimits()
  })

  it('should create working middleware', async () => {
    const middleware = createRateLimitMiddleware({
      maxRequests: 2,
      windowMs: 60000,
      message: 'Test limit exceeded'
    })
    
    const req = createMockRequest()
    
    // First two requests should pass
    let response = middleware(req)
    expect(response.status).not.toBe(429)
    
    response = middleware(req)
    expect(response.status).not.toBe(429)
    
    // Third request should be blocked
    response = middleware(req)
    expect(response.status).toBe(429)
    
    const body = await response.json()
    expect(body.error).toBe('Test limit exceeded')
    expect(body.rateLimitExceeded).toBe(true)
  })
})