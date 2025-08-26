import { NextRequest, NextResponse } from 'next/server'

// 기본 테스트 API
export async function GET(request: NextRequest) {
  console.log('🧪 Test API called')
  
  try {
    return NextResponse.json({
      success: true,
      message: 'Test API working',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Test API error:', error)
    return NextResponse.json(
      { success: false, error: 'Test API failed' },
      { status: 500 }
    )
  }
}