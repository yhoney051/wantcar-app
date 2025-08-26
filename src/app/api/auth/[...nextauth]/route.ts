import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { createServerSideClient } from '@/lib/supabase'

const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        console.log('🔐 NextAuth authorize 호출됨:', { email: credentials?.email })
        
        if (!credentials?.email || !credentials?.password) {
          console.log('❌ 인증 정보가 누락됨')
          return null
        }

        try {
          const supabase = await createServerSideClient()
          
          // Supabase Auth로 로그인 시도
          const { data, error } = await supabase.auth.signInWithPassword({
            email: credentials.email,
            password: credentials.password,
          })

          if (error || !data.user) {
            console.log('❌ Supabase 인증 실패:', error?.message)
            return null
          }

          // 사용자 프로필 정보 가져오기
          const { data: profile, error: profileError } = await supabase
            .from('users')
            .select(`
              id,
              email,
              name,
              phone,
              role,
              dealer_profiles (
                id,
                business_name,
                business_number,
                address,
                region,
                description,
                rating,
                total_reviews,
                is_verified
              )
            `)
            .eq('id', data.user.id)
            .single()

          if (profileError) {
            console.log('❌ 프로필 조회 실패:', profileError.message)
            return null
          }

          console.log('✅ 인증 성공:', { id: profile.id, email: profile.email, role: profile.role })
          
          const dealerProfile = profile.dealer_profiles?.[0]
          
          return {
            id: profile.id,
            email: profile.email,
            name: profile.name,
            role: profile.role,
            dealerProfile: dealerProfile ? {
              id: dealerProfile.id,
              businessName: dealerProfile.business_name,
              rating: dealerProfile.rating,
              isVerified: dealerProfile.is_verified
            } : null
          }
        } catch (error) {
          console.error('🚨 Auth error:', error)
          return null
        }
      }
    })
  ],
  session: {
    strategy: 'jwt' as const,
    maxAge: 24 * 60 * 60, // 24 hours
    updateAge: 0, // 세션 업데이트 비활성화
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        console.log('🎫 JWT 토큰 생성:', { userId: user.id, role: user.role })
        token.role = user.role
        token.dealerProfile = user.dealerProfile
        token.iat = Math.floor(Date.now() / 1000)
      }
      return token
    },
    async session({ session, token }) {
      if (token && token.iat) {
        // 토큰이 유효한지 확인
        const now = Math.floor(Date.now() / 1000)
        if (now - token.iat > 24 * 60 * 60) {
          // 24시간이 지났으면 세션 무효화
          return null
        }
        
        session.user.id = token.sub as string
        session.user.role = token.role as string
        session.user.dealerProfile = token.dealerProfile
        console.log('👤 세션 생성됨:', { userId: session.user.id, role: session.user.role })
      }
      return session
    }
  },
  pages: {
    signIn: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
}

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }