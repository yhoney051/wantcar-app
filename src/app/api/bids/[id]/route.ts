import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

// GET /api/bids/[id] - 특정 입찰 단건 조회 (차량/요청 포함)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createAdminClient()

    const { data, error } = await supabase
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
          id, brand, model, year, mileage, fuel_type, transmission, color, price, condition
        ),
        car_requests (
          id, user_id, brand, model, year_from, year_to, budget_min, budget_max, region, mileage_max, description
        ),
        users!bids_dealer_id_fkey (
          id, name, email, phone
        )
      `)
      .eq('id', id)
      .single()

    if (error || !data) {
      return NextResponse.json({ success: false, error: 'Bid not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error fetching bid:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/bids/[id] - 입찰 수정 또는 상태 변경
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = createAdminClient()

    const { dealer_id, offer_price, description, vehicle_data, vehicle, status } = body

    // 기존 입찰 확인
    const { data: bid, error: bidErr } = await supabase
      .from('bids')
      .select('id, dealer_id, vehicle_id, status')
      .eq('id', id)
      .single()
    if (bidErr || !bid) {
      return NextResponse.json({ success: false, error: 'Bid not found' }, { status: 404 })
    }

    // 상태 변경 요청 처리 (구매자 측 수락/거절)
    if (status !== undefined) {
      const normalized = String(status).toUpperCase()
      if (!['ACCEPTED', 'REJECTED'].includes(normalized)) {
        return NextResponse.json({ success: false, error: 'Invalid status' }, { status: 400 })
      }
      const { error: sErr } = await supabase
        .from('bids')
        .update({ status: normalized, updated_at: new Date().toISOString() })
        .eq('id', id)
      if (sErr) throw sErr
    } else {
      // 편집 요청 처리 (딜러 본인만, 대기중일 때만)
      if (dealer_id && bid.dealer_id !== dealer_id) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
      }
      if (bid.status && bid.status.toString().toUpperCase() !== 'PENDING') {
        return NextResponse.json({ success: false, error: 'Only pending bids can be edited' }, { status: 400 })
      }

      // 차량 정보 업데이트 (새로운 vehicle 구조 지원)
      const vehicleData = vehicle || vehicle_data
      if (vehicleData && bid.vehicle_id) {
        const vehicleUpdate: any = {}
        const map: Record<string, string> = {
          brand: 'brand', model: 'model', year: 'year', mileage: 'mileage',
          fuel_type: 'fuel_type', transmission: 'transmission', color: 'color',
          engine: 'engine', displacement: 'displacement', accident_history: 'accident_history',
          inspection_date: 'inspection_date', condition: 'condition'
        }
        Object.keys(map).forEach(k => {
          if (vehicleData[k] !== undefined) vehicleUpdate[map[k]] = vehicleData[k]
        })
        if (offer_price !== undefined) vehicleUpdate.price = offer_price

        if (Object.keys(vehicleUpdate).length > 0) {
          const { error: vErr } = await supabase
            .from('vehicles')
            .update(vehicleUpdate)
            .eq('id', bid.vehicle_id)
          if (vErr) throw vErr
        }
      }

      // 입찰 정보 업데이트
      const bidUpdate: any = {}
      if (offer_price !== undefined) bidUpdate.offer_price = offer_price
      if (description !== undefined) bidUpdate.description = description
      if (Object.keys(bidUpdate).length > 0) {
        bidUpdate.updated_at = new Date().toISOString()
        const { error: bErr } = await supabase
          .from('bids')
          .update(bidUpdate)
          .eq('id', id)
        if (bErr) throw bErr
      }
    }

    // 최신 데이터 반환
    const { data: updated, error: selErr } = await supabase
      .from('bids')
      .select(`
        id, request_id, dealer_id, vehicle_id, offer_price, description, status, created_at, updated_at,
        vehicles (id, brand, model, year, mileage, fuel_type, transmission, color, price, condition),
        car_requests (id, brand, model, year_from, year_to, budget_min, budget_max, region, mileage_max, description)
      `)
      .eq('id', id)
      .single()
    if (selErr) throw selErr

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating bid:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/bids/[id] - 입찰 삭제 (딜러 본인 + PENDING 상태만)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createAdminClient()
    const body = await request.json().catch(() => ({}))
    const dealer_id = body?.dealer_id

    // 기존 입찰 조회
    const { data: bid, error: bidErr } = await supabase
      .from('bids')
      .select('id, dealer_id, vehicle_id, status')
      .eq('id', id)
      .single()
    if (bidErr || !bid) {
      return NextResponse.json({ success: false, error: 'Bid not found' }, { status: 404 })
    }

    if (dealer_id && bid.dealer_id !== dealer_id) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }
    if (bid.status && String(bid.status).toUpperCase() !== 'PENDING') {
      return NextResponse.json({ success: false, error: 'Only pending bids can be deleted' }, { status: 400 })
    }

    // 삭제: 연관 차량 먼저 제거 후 입찰 제거
    if (bid.vehicle_id) {
      const { error: vErr } = await supabase.from('vehicles').delete().eq('id', bid.vehicle_id)
      if (vErr) throw vErr
    }
    const { error: bErr } = await supabase.from('bids').delete().eq('id', id)
    if (bErr) throw bErr

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting bid:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}