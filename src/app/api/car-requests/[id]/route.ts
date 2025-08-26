import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'

// GET /api/car-requests/[id] - 특정 차량 요청 조회
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createAdminClient()

    const { data: carRequest, error } = await supabase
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
      `)
      .eq('id', id)
      .single()

    if (error || !carRequest) {
      return NextResponse.json(
        { success: false, error: 'Car request not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: carRequest
    })
  } catch (error) {
    console.error('Error fetching car request:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/car-requests/[id] - 차량 요청 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const supabase = createAdminClient()

    console.log('🔄 차량 요청 수정 시도:', { id, ...body })

    const { data: updatedRequest, error } = await supabase
      .from('car_requests')
      .update({
        brand: body.brand,
        model: body.model,
        year_from: body.year_from,
        year_to: body.year_to,
        mileage_max: body.mileage_max,
        fuel_type: body.fuel_type,
        transmission: body.transmission,
        budget_min: body.budget_min,
        budget_max: body.budget_max,
        region: body.region,
        color: body.color,
        options: body.options || [],
        description: body.description,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('❌ Supabase 수정 오류:', error)
      throw error
    }

    console.log('✅ 차량 요청 수정 성공:', updatedRequest?.id)

    return NextResponse.json({
      success: true,
      data: updatedRequest
    })
  } catch (error) {
    console.error('Error updating car request:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/car-requests/[id] - 차량 요청 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createAdminClient()

    console.log('🗑️ 차량 요청 삭제 시도:', id)

    const { error } = await supabase
      .from('car_requests')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('❌ Supabase 삭제 오류:', error)
      throw error
    }

    console.log('✅ 차량 요청 삭제 성공:', id)

    return NextResponse.json({
      success: true,
      message: 'Car request deleted successfully'
    })
  } catch (error) {
    console.error('Error deleting car request:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}