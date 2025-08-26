import { NextRequest, NextResponse } from 'next/server'
import { createServerSideClient, createAdminClient } from '@/lib/supabase'
import { carRequestSchema, validateData, sanitizeInput, safeParseInt } from '@/lib/validation'
import { checkApiRateLimit } from '@/lib/rate-limit'

// GET /api/car-requests - 차량 요청 목록 조회
export async function GET(request: NextRequest) {
  // Rate limit 체크
  const rateLimitResponse = await checkApiRateLimit(request, 'default')
  if (rateLimitResponse) return rateLimitResponse

  try {
    const supabase = createAdminClient()
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = (page - 1) * limit

    let query = supabase
      .from('car_requests')
      .select(`
        id,
        user_id,
        brand,
        model,
        year_from,
        year_to,
        mileage_max,
        fuel_type,
        transmission,
        budget_min,
        budget_max,
        region,
        color,
        options,
        description,
        status,
        expires_at,
        created_at,
        updated_at,
        users (
          id,
          name,
          email,
          phone
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (userId) {
      query = query.eq('user_id', userId)
    }

    if (status) {
      const statusArray = status.split(',').map(s => s.trim().toUpperCase())
      query = query.in('status', statusArray)
    }

    const { data: requests, count: total, error } = await query

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: requests || [],
      pagination: {
        page,
        limit,
        total: total || 0,
        pages: Math.ceil((total || 0) / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching car requests:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/car-requests - 새 차량 요청 생성
export async function POST(request: NextRequest) {
  // Rate limit 체크 (차량 요청 등록은 더 제한적)
  const rateLimitResponse = await checkApiRateLimit(request, 'create_request')
  if (rateLimitResponse) return rateLimitResponse

  try {
    const supabase = createAdminClient() // RLS 우회를 위해 Admin Client 사용
    const rawBody = await request.json()
    
    console.log('📝 차량 요청 등록 시도:', rawBody)
    
    // 입력 데이터 정리 및 검증
    const sanitizedBody = {
      user_id: rawBody.user_id,
      brand: sanitizeInput(rawBody.brand),
      model: sanitizeInput(rawBody.model),
      year_from: safeParseInt(rawBody.year_from),
      year_to: safeParseInt(rawBody.year_to),
      mileage_max: rawBody.mileage_max ? safeParseInt(rawBody.mileage_max) : undefined,
      fuel_type: rawBody.fuel_type ? sanitizeInput(rawBody.fuel_type) : undefined,
      transmission: rawBody.transmission ? sanitizeInput(rawBody.transmission) : undefined,
      budget_min: safeParseInt(rawBody.budget_min),
      budget_max: safeParseInt(rawBody.budget_max),
      region: sanitizeInput(rawBody.region),
      color: rawBody.color ? sanitizeInput(rawBody.color) : undefined,
      options: Array.isArray(rawBody.options) ? rawBody.options.map(sanitizeInput) : undefined,
      description: rawBody.description ? sanitizeInput(rawBody.description) : undefined,
      expires_at: rawBody.expires_at
    }

    // Zod 스키마 검증
    const validationResult = validateData(carRequestSchema, sanitizedBody)
    
    if (!validationResult.success) {
      console.error('❌ 입력 검증 실패:', validationResult.errors)
      return NextResponse.json(
        { 
          success: false, 
          error: '입력 데이터가 유효하지 않습니다.',
          validation_errors: validationResult.errors
        },
        { status: 400 }
      )
    }

    const validData = validationResult.data!

    const { data: newRequest, error } = await supabase
      .from('car_requests')
      .insert({
        user_id: validData.user_id,
        brand: validData.brand,
        model: validData.model,
        year_from: validData.year_from,
        year_to: validData.year_to,
        mileage_max: validData.mileage_max,
        fuel_type: validData.fuel_type,
        transmission: validData.transmission,
        budget_min: validData.budget_min,
        budget_max: validData.budget_max,
        region: validData.region,
        color: validData.color,
        options: validData.options || [],
        description: validData.description,
        expires_at: validData.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      })
      .select(`
        id,
        user_id,
        brand,
        model,
        year_from,
        year_to,
        mileage_max,
        fuel_type,
        transmission,
        budget_min,
        budget_max,
        region,
        color,
        options,
        description,
        status,
        expires_at,
        created_at,
        updated_at
      `)
      .single()

    if (error) {
      console.error('❌ Supabase 삽입 오류:', error)
      throw error
    }

    console.log('✅ 차량 요청 등록 성공:', newRequest?.id)

    return NextResponse.json({
      success: true,
      data: newRequest
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating car request:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : '서버 내부 오류가 발생했습니다.'
      },
      { status: 500 }
    )
  }
}