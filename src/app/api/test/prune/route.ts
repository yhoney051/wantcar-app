import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

const KEEP_EMAILS = new Set(['buyer@test.com', 'dealer@test.com'])

export async function POST() {
  const admin = createAdminClient()

  try {
    // 1) Auth 유저 삭제 (테스트 계정 제외)
    let page = 1
    const perPage = 100
    let deletedAuthCount = 0
    for (let i = 0; i < 20; i++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
      if (error) throw error
      const users = data?.users || []
      if (users.length === 0) break

      for (const u of users) {
        const email = (u.email || '').toLowerCase()
        if (!KEEP_EMAILS.has(email)) {
          await admin.auth.admin.deleteUser(u.id)
          deletedAuthCount += 1
        }
      }

      if (users.length < perPage) break
      page += 1
    }

    // 2) 프로필 삭제 (테스트 계정 제외)
    const { data: others, error: selErr } = await admin
      .from('users')
      .select('id,email')
      .neq('email', 'buyer@test.com')
      .neq('email', 'dealer@test.com')
    if (selErr) throw selErr

    let deletedProfiles = 0
    if (others && others.length > 0) {
      const ids = others.map((r: any) => r.id)
      const { error: delErr } = await admin.from('users').delete().in('id', ids)
      if (delErr) throw delErr
      deletedProfiles = ids.length
    }

    return NextResponse.json({
      success: true,
      deleted: {
        authUsers: deletedAuthCount,
        profiles: deletedProfiles,
      },
      kept: Array.from(KEEP_EMAILS),
    })
  } catch (error: any) {
    console.error('Prune users error:', error)
    return NextResponse.json({ success: false, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}





