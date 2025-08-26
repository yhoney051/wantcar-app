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

  const { data: existing } = await admin
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle()

  if (existing?.id) {
    await admin.auth.admin.updateUserById(existing.id, { password })
    await admin.from('users').update({ name, phone, role }).eq('id', existing.id)
    return { email, id: existing.id, created: false }
  }

  const { data: auth, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, phone, role }
  })
  if (authErr || !auth?.user) throw new Error(`createUser failed for ${email}: ${authErr?.message}`)

  const { error: profileErr } = await admin
    .from('users')
    .insert({ id: auth.user.id, email, name, phone, role })
  if (profileErr) throw new Error(`profile insert failed for ${email}: ${profileErr.message}`)

  return { email, id: auth.user.id, created: true }
}

export async function POST(request: NextRequest) {
  try {
    const admin = createAdminClient()
    const password = '123456'

    const buyers = Array.from({ length: 5 }).map((_, i) => ({
      email: `buyer${i + 1}@test.com`,
      name: `테스트 구매자${i + 1}`,
      phone: `010-2000-000${i + 1}`,
      role: 'BUYER' as const,
    }))
    const dealers = Array.from({ length: 5 }).map((_, i) => ({
      email: `dealer${i + 1}@test.com`,
      name: `테스트 딜러${i + 1}`,
      phone: `010-3000-000${i + 1}`,
      role: 'DEALER' as const,
    }))

    const results: any[] = []
    for (const u of [...buyers, ...dealers]) {
      const r = await ensureUser(u.email, password, u.name, u.phone, u.role)
      results.push(r)
    }

    return NextResponse.json({ success: true, count: results.length, results })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}





