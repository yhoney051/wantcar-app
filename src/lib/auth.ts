import { getServerSession } from 'next-auth'
import { NextRequest } from 'next/server'
import jwt from 'jsonwebtoken'

// 서버 컴포넌트에서 세션 가져오기
export async function getSession() {
  return await getServerSession()
}

// API 라우트에서 사용자 인증 확인
export async function getCurrentUser(request: NextRequest) {
  const session = await getServerSession()
  if (session?.user) {
    return session.user
  }

  // JWT 토큰으로 대체 인증 (쿠키에서)
  const token = request.cookies.get('auth-token')?.value
  if (!token) {
    return null
  }

  try {
    const decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET || 'fallback-secret') as any
    return {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role
    }
  } catch (error) {
    return null
  }
}

// 권한 확인 함수
export function hasRole(user: any, role: string | string[]) {
  if (!user || !user.role) return false
  
  if (Array.isArray(role)) {
    return role.includes(user.role)
  }
  
  return user.role === role
}

// 딜러 권한 확인
export function isDealer(user: any) {
  return hasRole(user, 'DEALER')
}

// 구매자 권한 확인
export function isBuyer(user: any) {
  return hasRole(user, 'BUYER')
}

// 관리자 권한 확인
export function isAdmin(user: any) {
  return hasRole(user, 'ADMIN')
}

// API 라우트 보호 미들웨어
export function withAuth(handler: Function, allowedRoles?: string[]) {
  return async (request: NextRequest, context: any) => {
    const user = await getCurrentUser(request)
    
    if (!user) {
      return Response.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (allowedRoles && !hasRole(user, allowedRoles)) {
      return Response.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      )
    }

    // 사용자 정보를 request에 추가
    ;(request as any).user = user
    
    return handler(request, context)
  }
}