import { NextRequest, NextResponse } from 'next/server'
import { createServerSideClient, createAdminClient } from '@/lib/supabase'

// GET /api/users - 사용자 목록 조회 (관리자용)
export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSideClient()
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = (page - 1) * limit

    let query = supabase
      .from('users')
      .select(`
        id,
        email,
        name,
        phone,
        role,
        created_at,
        dealer_profiles (
          business_name,
          rating,
          is_verified
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (role) {
      query = query.eq('role', role)
    }

    const { data: users, count: total, error } = await query

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: users,
      pagination: {
        page,
        limit,
        total: total || 0,
        pages: Math.ceil((total || 0) / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/users - 새 사용자 생성 (회원가입)
export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient() // 관리자 클라이언트 사용 (RLS 우회)
    const body = await request.json()
    const { email, password, name, phone, role = 'BUYER' } = body

    console.log('회원가입 시도:', { email, name, role })

    // 1. 먼저 이미 존재하는 사용자인지 확인
    const { data: existingUser } = await supabase
      .from('users')
      .select('email')
      .eq('email', email)
      .single()

    if (existingUser) {
      console.log('이미 존재하는 이메일:', email)
      return NextResponse.json(
        { success: false, error: '이미 등록된 이메일입니다.' },
        { status: 400 }
      )
    }

    // 2. Supabase Auth로 사용자 생성 (이메일 확인 건너뛰기)
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // 이메일을 바로 확인된 상태로 설정
      user_metadata: {
        name,
        phone,
        role
      }
    })

    if (authError) {
      console.error('Auth 사용자 생성 실패:', authError)
      if (authError.message.includes('already registered') || authError.message.includes('already been registered')) {
        return NextResponse.json(
          { success: false, error: '이미 등록된 이메일입니다.' },
          { status: 400 }
        )
      }
      throw authError
    }

    if (!authData.user) {
      throw new Error('사용자 생성에 실패했습니다.')
    }

    console.log('Auth 사용자 생성 성공:', authData.user.id)

    // 3. users 테이블에 프로필 정보 저장
    const { data: profileData, error: profileError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email,
        name,
        phone,
        role
      })
      .select()
      .single()

    if (profileError) {
      console.error('프로필 생성 실패:', profileError)
      // Auth 사용자는 생성되었지만 프로필 생성 실패 시 Auth 사용자도 삭제
      await supabase.auth.admin.deleteUser(authData.user.id)
      
      if (profileError.code === '23505') { // 중복 키 에러
        return NextResponse.json(
          { success: false, error: '이미 등록된 이메일입니다.' },
          { status: 400 }
        )
      }
      throw profileError
    }

    console.log('회원가입 성공:', profileData.id)

    // 딜러인 경우 딜러 프로필 생성 안내 (나중에 별도 과정에서 처리)
    return NextResponse.json({
      success: true,
      data: {
        id: profileData.id,
        email: profileData.email,
        name: profileData.name,
        role: profileData.role,
        needsDealerProfile: role === 'DEALER'
      }
    }, { status: 201 })

  } catch (error) {
    console.error('회원가입 에러:', error)
    
    if (error instanceof Error) {
      if (error.message.includes('already') || error.message.includes('duplicate')) {
        return NextResponse.json(
          { success: false, error: '이미 등록된 이메일입니다.' },
          { status: 400 }
        )
      }
      
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      )
    }
    
    return NextResponse.json(
      { success: false, error: '회원가입 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}