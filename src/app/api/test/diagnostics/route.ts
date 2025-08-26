import { NextResponse } from 'next/server'
import { createClient as createSbClient } from '@supabase/supabase-js'

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY

  const env = {
    hasUrl: !!url,
    hasAnon: !!anon,
    hasServiceRole: !!service,
  }

  const result: any = { env }

  try {
    if (!url || !anon || !service) {
      return NextResponse.json({ success: false, ...result, error: 'Missing Supabase env' }, { status: 500 })
    }

    const admin = createSbClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } })
    const basic = createSbClient(url, anon)

    // admin: list users
    try {
      const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 5 })
      result.adminListUsersOk = !!listed?.data
      result.adminUsersCount = listed?.data?.users?.length ?? 0
    } catch (e: any) {
      result.adminListUsersError = e?.message || String(e)
    }

    // profile table reachability
    try {
      const { data, error } = await admin.from('users').select('id,email,role').limit(5)
      result.profileQueryOk = !error
      if (error) result.profileQueryError = error.message
      result.sampleProfiles = data || []
    } catch (e: any) {
      result.profileQueryError = e?.message || String(e)
    }

    // specific profiles exist?
    try {
      const { data: buyerP } = await admin.from('users').select('id,email,role').eq('email', 'buyer@test.com').maybeSingle()
      const { data: dealerP } = await admin.from('users').select('id,email,role').eq('email', 'dealer@test.com').maybeSingle()
      result.buyerProfileExists = !!buyerP?.id
      result.buyerProfileId = buyerP?.id || null
      result.dealerProfileExists = !!dealerP?.id
      result.dealerProfileId = dealerP?.id || null
    } catch (e: any) {
      result.profileLookupError = e?.message || String(e)
    }

    // test logins
    try {
      const buyer = await basic.auth.signInWithPassword({ email: 'buyer@test.com', password: '123456' })
      result.buyerLoginOk = !!buyer.data?.user && !buyer.error
      if (buyer.error) result.buyerLoginError = buyer.error.message
    } catch (e: any) {
      result.buyerLoginError = e?.message || String(e)
    }

    try {
      const dealer = await basic.auth.signInWithPassword({ email: 'dealer@test.com', password: '123456' })
      result.dealerLoginOk = !!dealer.data?.user && !dealer.error
      if (dealer.error) result.dealerLoginError = dealer.error.message
    } catch (e: any) {
      result.dealerLoginError = e?.message || String(e)
    }

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    return NextResponse.json({ success: false, ...result, error: error?.message || 'Unknown error' }, { status: 500 })
  }
}


