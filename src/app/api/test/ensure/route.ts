import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

async function ensureUser(
  email: string,
  password: string,
  name: string,
  phone: string,
  role: 'BUYER' | 'DEALER'
) {
  const admin = createAdminClient()

  // 1) 프로필 테이블에서 사용자 존재 여부 확인
  const { data: existingProfile } = await admin
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existingProfile?.id) {
    // 2) 비밀번호 재설정 (Auth)
    await admin.auth.admin.updateUserById(existingProfile.id, { password })
    // 3) 프로필 보강
    await admin
      .from('users')
      .update({ name, phone, role })
      .eq('id', existingProfile.id)
    return { email, ensured: true, created: false, id: existingProfile.id }
  }

  // 4) 신규 생성 (Auth)
  const { data: auth, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, phone, role }
  })
  if (authErr || !auth?.user) {
    throw new Error(`Failed to create auth user for ${email}: ${authErr?.message || 'unknown error'}`)
  }

  // 5) 프로필 생성
  const { error: profileErr } = await admin
    .from('users')
    .insert({ id: auth.user.id, email, name, phone, role })
  if (profileErr) {
    throw new Error(`Failed to create profile for ${email}: ${profileErr.message}`)
  }

  return { email, ensured: true, created: true, id: auth.user.id }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const buyerEmail = searchParams.get('buyer') || 'buyer@test.com'
    const dealerEmail = searchParams.get('dealer') || 'dealer@test.com'
    const password = searchParams.get('password') || '123456'

    const buyer = await ensureUser(buyerEmail, password, '테스트 구매자', '010-0000-0001', 'BUYER')
    const dealer = await ensureUser(dealerEmail, password, '테스트 딜러', '010-0000-0002', 'DEALER')

    return NextResponse.json({ success: true, buyer, dealer })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}





