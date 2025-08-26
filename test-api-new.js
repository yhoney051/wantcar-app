// API 테스트 스크립트
const BASE_URL = 'http://localhost:3001'

async function testAPI() {
  console.log('🚀 API 테스트 시작...')
  
  try {
    // 1. 차량 요청 목록 조회 테스트
    console.log('1. 차량 요청 목록 조회 테스트')
    const response = await fetch(`${BASE_URL}/api/car-requests`)
    const data = await response.json()
    console.log('Status:', response.status)
    console.log('Response:', JSON.stringify(data, null, 2))
    console.log('---')
    
    // 2. 사용자 목록 조회 테스트
    console.log('2. 사용자 목록 조회 테스트')
    const usersResponse = await fetch(`${BASE_URL}/api/users?page=1&limit=5`)
    const usersData = await usersResponse.json()
    console.log('Status:', usersResponse.status)
    console.log('Response:', JSON.stringify(usersData, null, 2))
    console.log('---')
    
    // 3. 입찰 목록 조회 테스트
    console.log('3. 입찰 목록 조회 테스트')
    const bidsResponse = await fetch(`${BASE_URL}/api/bids`)
    const bidsData = await bidsResponse.json()
    console.log('Status:', bidsResponse.status)
    console.log('Response:', JSON.stringify(bidsData, null, 2))
    
    console.log('✅ API 테스트 완료!')
    
  } catch (error) {
    console.error('❌ API 테스트 실패:', error.message)
  }
}

testAPI()
