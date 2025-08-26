// 모바일 UX 개선 유틸리티
'use client'

import { useEffect, useCallback, useState } from 'react'

// 터치 제스처 타입
export interface TouchGestureHandlers {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  onSwipeDown?: () => void
  onTap?: () => void
  onDoubleTap?: () => void
  onLongPress?: () => void
}

// 스와이프 방향
export type SwipeDirection = 'left' | 'right' | 'up' | 'down' | null

// 터치 제스처 훅
export function useTouchGestures(
  elementRef: React.RefObject<HTMLElement>,
  handlers: TouchGestureHandlers,
  options: {
    swipeThreshold?: number    // 스와이프 최소 거리
    timeThreshold?: number     // 롱프레스 시간
    doubleTapThreshold?: number // 더블탭 시간
  } = {}
) {
  const {
    swipeThreshold = 50,
    timeThreshold = 500,
    doubleTapThreshold = 300
  } = options

  const [touchStart, setTouchStart] = useState<{ x: number; y: number; time: number } | null>(null)
  const [lastTap, setLastTap] = useState<number>(0)
  const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null)

  const handleTouchStart = useCallback((e: TouchEvent) => {
    const touch = e.touches[0]
    const now = Date.now()
    
    setTouchStart({
      x: touch.clientX,
      y: touch.clientY,
      time: now
    })

    // 롱프레스 타이머 시작
    const timer = setTimeout(() => {
      handlers.onLongPress?.()
    }, timeThreshold)
    setLongPressTimer(timer)
    
  }, [handlers.onLongPress, timeThreshold])

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!touchStart) return

    // 롱프레스 타이머 클리어
    if (longPressTimer) {
      clearTimeout(longPressTimer)
      setLongPressTimer(null)
    }

    const touch = e.changedTouches[0]
    const deltaX = touch.clientX - touchStart.x
    const deltaY = touch.clientY - touchStart.y
    const deltaTime = Date.now() - touchStart.time
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)

    // 스와이프 감지
    if (distance > swipeThreshold && deltaTime < 1000) {
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // 좌우 스와이프
        if (deltaX > 0) {
          handlers.onSwipeRight?.()
        } else {
          handlers.onSwipeLeft?.()
        }
      } else {
        // 상하 스와이프
        if (deltaY > 0) {
          handlers.onSwipeDown?.()
        } else {
          handlers.onSwipeUp?.()
        }
      }
    } 
    // 탭 감지
    else if (distance < 10 && deltaTime < 500) {
      const now = Date.now()
      
      // 더블탭 감지
      if (now - lastTap < doubleTapThreshold) {
        handlers.onDoubleTap?.()
        setLastTap(0) // 더블탭 후 리셋
      } else {
        setLastTap(now)
        // 단일 탭은 딜레이 후 실행 (더블탭 대기)
        setTimeout(() => {
          if (Date.now() - lastTap >= doubleTapThreshold) {
            handlers.onTap?.()
          }
        }, doubleTapThreshold)
      }
    }

    setTouchStart(null)
  }, [touchStart, longPressTimer, swipeThreshold, doubleTapThreshold, lastTap, handlers])

  const handleTouchMove = useCallback((e: TouchEvent) => {
    // 롱프레스 중 움직이면 취소
    if (longPressTimer && touchStart) {
      const touch = e.touches[0]
      const deltaX = touch.clientX - touchStart.x
      const deltaY = touch.clientY - touchStart.y
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
      
      if (distance > 10) {
        clearTimeout(longPressTimer)
        setLongPressTimer(null)
      }
    }
  }, [longPressTimer, touchStart])

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    element.addEventListener('touchstart', handleTouchStart, { passive: true })
    element.addEventListener('touchend', handleTouchEnd, { passive: true })
    element.addEventListener('touchmove', handleTouchMove, { passive: true })

    return () => {
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchend', handleTouchEnd)
      element.removeEventListener('touchmove', handleTouchMove)
    }
  }, [handleTouchStart, handleTouchEnd, handleTouchMove, elementRef])
}

// 풀 리프레시 훅
export function usePullToRefresh(
  onRefresh: () => Promise<void>,
  options: {
    threshold?: number
    maxDistance?: number
  } = {}
) {
  const { threshold = 80, maxDistance = 150 } = options
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [pullDistance, setPullDistance] = useState(0)

  useEffect(() => {
    let startY = 0
    let currentY = 0
    let scrollTop = 0

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY
      scrollTop = window.pageYOffset || document.documentElement.scrollTop
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (scrollTop > 0 || isRefreshing) return

      currentY = e.touches[0].clientY
      const pullDistance = Math.min(Math.max(currentY - startY, 0), maxDistance)
      
      setPullDistance(pullDistance)

      if (pullDistance > 0) {
        e.preventDefault()
      }
    }

    const handleTouchEnd = async () => {
      if (pullDistance >= threshold && !isRefreshing) {
        setIsRefreshing(true)
        try {
          await onRefresh()
        } finally {
          setIsRefreshing(false)
        }
      }
      setPullDistance(0)
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: true })
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)

    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [onRefresh, threshold, maxDistance, isRefreshing, pullDistance])

  return { isRefreshing, pullDistance }
}

// 무한 스크롤 훅
export function useInfiniteScroll(
  fetchMore: () => Promise<boolean>, // true: 더 많은 데이터 있음, false: 끝
  options: {
    threshold?: number // 바닥에서 얼마나 떨어진 지점에서 로드할지
    enabled?: boolean
  } = {}
) {
  const { threshold = 200, enabled = true } = options
  const [isFetching, setIsFetching] = useState(false)
  const [hasMore, setHasMore] = useState(true)

  useEffect(() => {
    if (!enabled || !hasMore) return

    const handleScroll = async () => {
      if (isFetching) return

      const scrollTop = window.pageYOffset || document.documentElement.scrollTop
      const scrollHeight = document.documentElement.scrollHeight
      const clientHeight = document.documentElement.clientHeight

      if (scrollTop + clientHeight >= scrollHeight - threshold) {
        setIsFetching(true)
        try {
          const hasMoreData = await fetchMore()
          setHasMore(hasMoreData)
        } catch (error) {
          console.error('Error fetching more data:', error)
        } finally {
          setIsFetching(false)
        }
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [fetchMore, threshold, enabled, hasMore, isFetching])

  return { isFetching, hasMore }
}

// 햅틱 피드백 (iOS Safari 지원)
export function triggerHapticFeedback(type: 'light' | 'medium' | 'heavy' = 'medium') {
  if ('vibrate' in navigator) {
    const patterns = {
      light: [10],
      medium: [20],
      heavy: [50]
    }
    navigator.vibrate(patterns[type])
  }
}

// 모바일 환경 감지
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkIsMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase()
      const mobileKeywords = ['mobile', 'android', 'iphone', 'ipad', 'tablet']
      const isMobileUserAgent = mobileKeywords.some(keyword => userAgent.includes(keyword))
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0
      const isSmallScreen = window.innerWidth < 768

      setIsMobile(isMobileUserAgent || (isTouchDevice && isSmallScreen))
    }

    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

  return isMobile
}

// 안전 영역 감지 (노치가 있는 기기)
export function useSafeArea() {
  const [safeArea, setSafeArea] = useState({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0
  })

  useEffect(() => {
    const updateSafeArea = () => {
      const style = getComputedStyle(document.documentElement)
      setSafeArea({
        top: parseInt(style.getPropertyValue('--safe-area-inset-top') || '0'),
        right: parseInt(style.getPropertyValue('--safe-area-inset-right') || '0'),
        bottom: parseInt(style.getPropertyValue('--safe-area-inset-bottom') || '0'),
        left: parseInt(style.getPropertyValue('--safe-area-inset-left') || '0')
      })
    }

    updateSafeArea()
    window.addEventListener('orientationchange', updateSafeArea)
    
    return () => window.removeEventListener('orientationchange', updateSafeArea)
  }, [])

  return safeArea
}

// 버튼 터치 개선을 위한 CSS 클래스 생성기
export function getMobileFriendlyClasses(baseClasses: string): string {
  return `${baseClasses} select-none touch-manipulation active:scale-95 transition-transform duration-75`
}

// 모바일 최적화된 인풋 props 생성기
export function getMobileInputProps(type: string = 'text') {
  const inputModeMap: Record<string, string> = {
    email: 'email',
    tel: 'tel',
    number: 'numeric',
    search: 'search',
    url: 'url',
    text: 'text'
  }

  return {
    inputMode: inputModeMap[type] as any,
    autoComplete: type === 'email' ? 'email' : type === 'tel' ? 'tel' : 'off',
    autoCapitalize: type === 'email' || type === 'url' ? 'off' : 'on',
    spellCheck: type === 'email' || type === 'tel' || type === 'number' ? false : true,
  }
}