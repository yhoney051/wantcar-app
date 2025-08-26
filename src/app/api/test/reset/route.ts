import { NextResponse } from 'next/server'
import { createAdminClient, createBasicClient } from '@/lib/supabase'

export async function POST() {
  const supabase = createAdminClient()

  try {
    // 1) Auth 유저 전체 조회 후 삭제 (페이지네이션 단순 처리)
    const deletedAuthIds: string[] = []
    let page = 1
    const perPage = 100
    // 최대 몇 페이지까지만(안전장치)
    for (let i = 0; i < 10; i++) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
      if (error) throw error
      if (!data || data.users.length === 0) break

      for (const u of data.users) {
        await supabase.auth.admin.deleteUser(u.id)
        deletedAuthIds.push(u.id)
      }
      if (data.users.length < perPage) break
      page += 1
    }

    // 2) 프로필 테이블 비우기
    await supabase.from('users').delete().neq('id', '')

    // 3) 테스트 계정 생성: 구매자 1, 딜러 1
    const buyerEmail = 'buyer@test.com'
    const dealerEmail = 'dealer@test.com'
    const defaultPassword = '123456'

    const { data: buyerAuth, error: buyerAuthError } = await supabase.auth.admin.createUser({
      email: buyerEmail,
      password: defaultPassword,
      email_confirm: true,
      user_metadata: {
        name: '테스트 구매자',
        phone: '010-0000-0001',
        role: 'BUYER'
      }
    })
    if (buyerAuthError || !buyerAuth.user) throw buyerAuthError || new Error('구매자 생성 실패')

    const { error: buyerProfileError } = await supabase.from('users').insert({
      id: buyerAuth.user.id,
      email: buyerEmail,
      name: '테스트 구매자',
      phone: '010-0000-0001',
      role: 'BUYER'
    })
    if (buyerProfileError) throw buyerProfileError

    const { data: dealerAuth, error: dealerAuthError } = await supabase.auth.admin.createUser({
      email: dealerEmail,
      password: defaultPassword,
      email_confirm: true,
      user_metadata: {
        name: '테스트 딜러',
        phone: '010-0000-0002',
        role: 'DEALER'
      }
    })
    if (dealerAuthError || !dealerAuth.user) throw dealerAuthError || new Error('딜러 생성 실패')

    const { error: dealerProfileError } = await supabase.from('users').insert({
      id: dealerAuth.user.id,
      email: dealerEmail,
      name: '테스트 딜러',
      phone: '010-0000-0002',
      role: 'DEALER'
    })
    if (dealerProfileError) throw dealerProfileError

    // 4) 생성된 계정으로 실제 로그인 가능 여부 점검
    const basic = createBasicClient()
    const [buyerLogin, dealerLogin] = await Promise.all([
      basic.auth.signInWithPassword({ email: buyerEmail, password: defaultPassword }),
      basic.auth.signInWithPassword({ email: dealerEmail, password: defaultPassword })
    ])

    return NextResponse.json({
      success: true,
      summary: {
        deletedAuthUsers: deletedAuthIds.length,
        created: [buyerEmail, dealerEmail],
        buyerLoginOk: !!buyerLogin.data?.user && !buyerLogin.error,
        dealerLoginOk: !!dealerLogin.data?.user && !dealerLogin.error
      }
    })
  } catch (error: any) {
    console.error('Reset/Seed error:', error)
    return NextResponse.json({ success: false, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}


