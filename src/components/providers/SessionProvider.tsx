'use client'

import { SessionProvider } from 'next-auth/react'
import { ReactNode } from 'react'

interface AuthProviderProps {
  children: ReactNode
}

export default function AuthProvider({ children }: AuthProviderProps) {
  return (
    <SessionProvider 
      refetchInterval={0} // 자동 세션 갱신 비활성화
      refetchOnWindowFocus={false} // 윈도우 포커스시 자동 갱신 비활성화
      refetchWhenOffline={false} // 오프라인시 갱신 비활성화
    >
      {children}
    </SessionProvider>
  )
}