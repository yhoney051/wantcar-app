import { NextRequest, NextResponse } from 'next/server'
import { createServerSideClient, createAdminClient } from '@/lib/supabase'
import { bidSchema, validateData, sanitizeInput, safeParseInt } from '@/lib/validation'
import { checkApiRateLimit } from '@/lib/rate-limit'

// GET /api/bids - 입찰 목록 조회
export async function GET(request: NextRequest) {
  // Rate limit 체크
  const rateLimitResponse = await checkApiRateLimit(request, 'default')
  if (rateLimitResponse) return rateLimitResponse

  try {
    const supabase = createAdminClient() // RLS 우회를 위해 Admin Client 사용
    const { searchParams } = new URL(request.url)
    const requestId = searchParams.get('requestId')
    const dealerId = searchParams.get('dealerId')
    const status = searchParams.get('status')

    let query = supabase
      .from('bids')
      .select(`
        id,
        request_id,
        dealer_id,
        vehicle_id,
        offer_price,
        description,
        status,
        created_at,
        updated_at,
        vehicles (
          id,
          brand,
          model,
          year,
          mileage,
          fuel_type,
          transmission,
          color,
          engine,
          displacement,
          options,
          accident_history,
          images,
          price,
          condition,
          inspection_date
        ),
        car_requests (
          id,
          brand,
          model,
          budget_min,
          budget_max,
          region
        ),
        users!bids_dealer_id_fkey (
          id,
          name,
          email,
          phone,
          dealer_profiles (
            business_name,
            rating,
            is_verified
          )
        )
      `)
      .order('created_at', { ascending: false })

    if (requestId) {
      query = query.eq('request_id', requestId)
    }

    if (dealerId) {
      query = query.eq('dealer_id', dealerId)
    }

    if (status) {
      const statusArray = status.split(',').map(s => s.trim().toUpperCase())
      query = query.in('status', statusArray)
    }

    const { data: bids, error } = await query

    if (error) {
      throw error
    }

    return NextResponse.json({
      success: true,
      data: bids
    })
  } catch (error) {
    console.error('Error fetching bids:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/bids - 새 입찰 생성
export async function POST(request: NextRequest) {
  // Rate limit 체크 (입찰 생성은 더 제한적)
  const rateLimitResponse = await checkApiRateLimit(request, 'create_bid')
  if (rateLimitResponse) return rateLimitResponse

  try {
    const supabase = createAdminClient() // RLS 우회를 위해 Admin Client 사용
    const rawBody = await request.json()
    
    // 입력 데이터 정리 및 검증
    const sanitizedBody = {
      request_id: rawBody.request_id,
      dealer_id: rawBody.dealer_id,
      offer_price: safeParseInt(rawBody.offer_price),
      description: rawBody.description ? sanitizeInput(rawBody.description) : undefined,
      vehicle_data: rawBody.vehicle_data ? {
        brand: sanitizeInput(rawBody.vehicle_data.brand || ''),
        model: sanitizeInput(rawBody.vehicle_data.model || ''),
        year: safeParseInt(rawBody.vehicle_data.year),
        mileage: safeParseInt(rawBody.vehicle_data.mileage),
        fuel_type: rawBody.vehicle_data.fuel_type ? sanitizeInput(rawBody.vehicle_data.fuel_type) : undefined,
        transmission: rawBody.vehicle_data.transmission ? sanitizeInput(rawBody.vehicle_data.transmission) : undefined,
        color: rawBody.vehicle_data.color ? sanitizeInput(rawBody.vehicle_data.color) : undefined,
        condition: rawBody.vehicle_data.condition ? sanitizeInput(rawBody.vehicle_data.condition) : undefined,
        engine: rawBody.vehicle_data.engine ? sanitizeInput(rawBody.vehicle_data.engine) : undefined,
        displacement: rawBody.vehicle_data.displacement ? sanitizeInput(rawBody.vehicle_data.displacement) : undefined,
        accident_history: rawBody.vehicle_data.accident_history ? sanitizeInput(rawBody.vehicle_data.accident_history) : undefined,
        options: Array.isArray(rawBody.vehicle_data.options) ? rawBody.vehicle_data.options.map(sanitizeInput) : undefined,
        images: Array.isArray(rawBody.vehicle_data.images) ? rawBody.vehicle_data.images.map(sanitizeInput) : undefined,
        inspection_date: rawBody.vehicle_data.inspection_date
      } : undefined
    }

    // Zod 스키마 검증
    const validationResult = validateData(bidSchema, sanitizedBody)
    
    if (!validationResult.success) {
      console.error('❌ 입찰 입력 검증 실패:', validationResult.errors)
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

    // 중복 입찰 방지: 동일 dealer_id + request_id 조합은 1개만 허용
    const { data: existBid, error: existErr } = await supabase
      .from('bids')
      .select('id')
      .eq('dealer_id', validData.dealer_id)
      .eq('request_id', validData.request_id)
      .maybeSingle()
    if (!existErr && existBid?.id) {
      return NextResponse.json({ success: false, error: '이미 이 요청에 대한 입찰이 존재합니다.' }, { status: 409 })
    }

    // 트랜잭션으로 차량과 입찰을 동시에 생성
    const { data, error } = await supabase.rpc('create_bid_with_vehicle', {
      p_request_id: validData.request_id,
      p_dealer_id: validData.dealer_id,
      p_vehicle_data: validData.vehicle_data,
      p_offer_price: validData.offer_price,
      p_description: validData.description
    })

    if (error) {
      // RPC가 없다면 개별 작업으로 수행
      console.warn('RPC not found, using individual operations')
      
      // 1. 차량 정보 먼저 생성
      const { data: vehicleData, error: vehicleError } = await supabase
        .from('vehicles')
        .insert({
          brand: validData.vehicle_data.brand,
          model: validData.vehicle_data.model,
          year: validData.vehicle_data.year,
          mileage: validData.vehicle_data.mileage,
          fuel_type: validData.vehicle_data.fuel_type,
          transmission: validData.vehicle_data.transmission,
          color: validData.vehicle_data.color,
          engine: validData.vehicle_data.engine,
          displacement: validData.vehicle_data.displacement,
          options: validData.vehicle_data.options || [],
          accident_history: validData.vehicle_data.accident_history,
          images: validData.vehicle_data.images || [],
          price: validData.offer_price,
          condition: validData.vehicle_data.condition || '양호',
          inspection_date: validData.vehicle_data.inspection_date
        })
        .select('id')
        .single()

      if (vehicleError) {
        throw vehicleError
      }

      // 2. 입찰 정보 생성
      const { data: bidData, error: bidError } = await supabase
        .from('bids')
        .insert({
          request_id: validData.request_id,
          dealer_id: validData.dealer_id,
          vehicle_id: vehicleData.id,
          offer_price: validData.offer_price,
          description: validData.description
        })
        .select(`
          id,
          request_id,
          dealer_id,
          vehicle_id,
          offer_price,
          description,
          status,
          created_at,
          updated_at
        `)
        .single()

      if (bidError) {
        // 차량 정보 롤백
        await supabase.from('vehicles').delete().eq('id', vehicleData.id)
        throw bidError
      }

      return NextResponse.json({
        success: true,
        data: bidData
      }, { status: 201 })
    }

    return NextResponse.json({
      success: true,
      data
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating bid:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : '서버 내부 오류가 발생했습니다.'
      },
      { status: 500 }
    )
  }
}